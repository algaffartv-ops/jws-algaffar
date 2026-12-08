//! Async Axum HTTP Server module for JWS Al-Gaffar Desktop remote control
//!
//! This module serves the Remote Control PWA and REST API on `0.0.0.0:1421` using `axum` + `tokio`.
//!
//! # Features
//! - Async concurrent HTTP handling with bounded active request guard (max 32 concurrent requests)
//! - Constant-time Bearer token authentication
//! - Peer-SocketAddr IP rate limiting (never trusts spoofable `X-Forwarded-For`)
//! - Persistent 24/7 security audit logging (`<app_data_dir>/security_audit.log` with 5 MB rotation)
//! - Input validation, streaming upload caps, and LAN-only CORS policy

pub mod handlers;
pub mod middleware;

use crate::config;
use crate::security::{generate_secure_token, RateLimiter, SecurityLogger};
use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post};
use axum::Router;
use std::env;
use std::net::SocketAddr;
use std::sync::atomic::AtomicUsize;
use std::sync::{Arc, OnceLock, RwLock};
use tauri::{AppHandle, Manager};

/// Maximum concurrent in-flight HTTP requests before returning 503 Service Unavailable
pub const MAX_CONCURRENT_REQUESTS: usize = 32;

/// Global storage for the remote authentication token
static REMOTE_TOKEN: OnceLock<String> = OnceLock::new();

/// Global storage for application status (synced to remote)
static REMOTE_STATUS: OnceLock<Arc<RwLock<serde_json::Value>>> = OnceLock::new();

/// Get or initialize the remote authentication token
pub fn get_remote_token() -> String {
    REMOTE_TOKEN
        .get_or_init(|| {
            env::var(config::env_vars::REMOTE_TOKEN).unwrap_or_else(|_| generate_secure_token())
        })
        .clone()
}

/// Initialize the remote token once at startup with persistence.
/// Priority: env `JWS_REMOTE_TOKEN` > `<app_data_dir>/remote_token` > newly generated (and saved).
pub fn init_remote_token(app_data_dir: &std::path::Path) {
    REMOTE_TOKEN.get_or_init(|| {
        if let Ok(t) = env::var(config::env_vars::REMOTE_TOKEN) {
            if !t.trim().is_empty() {
                return t.trim().to_string();
            }
        }
        let file = app_data_dir.join("remote_token");
        if let Ok(existing) = std::fs::read_to_string(&file) {
            let existing = existing.trim().to_string();
            if existing.len() >= 32 {
                return existing;
            }
        }
        let token = generate_secure_token();
        let _ = std::fs::create_dir_all(app_data_dir);
        if std::fs::write(&file, &token).is_ok() {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ =
                    std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600));
            }
        }
        token
    });
}

/// Get the remote status storage
pub fn get_status_storage() -> Arc<RwLock<serde_json::Value>> {
    REMOTE_STATUS
        .get_or_init(|| {
            Arc::new(RwLock::new(serde_json::json!({
                "state": "standby",
                "audio": false,
                "customAudio": false,
                "theme": "",
                "layout": ""
            })))
        })
        .clone()
}

pub fn update_status(new_status: serde_json::Value) {
    if let Ok(mut status) = get_status_storage().write() {
        *status = new_status;
    }
}

/// Shared Axum server state
pub struct ServerState {
    pub auth_token: String,
    pub rate_limiter: RateLimiter,
    pub logger: SecurityLogger,
    pub app_handle: AppHandle,
    pub active_connections: Arc<AtomicUsize>,
}

impl ServerState {
    pub fn new(app_handle: AppHandle) -> Self {
        let token = get_remote_token();
        let rate_limiter = RateLimiter::new(
            config::RATE_LIMIT_MAX_REQUESTS,
            config::RATE_LIMIT_WINDOW_SECONDS,
        );

        let audit_log_path = app_handle
            .path()
            .app_data_dir()
            .ok()
            .map(|d| d.join("security_audit.log"));
        let logger = SecurityLogger::new(audit_log_path, true);
        logger.log_system(
            "Server config loaded",
            &format!(
                "Rate limit: {}/{}s, max concurrent: {}",
                config::RATE_LIMIT_MAX_REQUESTS,
                config::RATE_LIMIT_WINDOW_SECONDS,
                MAX_CONCURRENT_REQUESTS
            ),
        );

        Self {
            auth_token: token,
            rate_limiter,
            logger,
            app_handle,
            active_connections: Arc::new(AtomicUsize::new(0)),
        }
    }
}

/// Build the Axum router with all public PWA routes, authenticated REST API routes, and middleware
pub fn build_router(state: Arc<ServerState>) -> Router {
    Router::new()
        .route("/", get(handlers::handle_index))
        .route("/remote", get(handlers::handle_index))
        .route("/remote/", get(handlers::handle_index))
        .route("/manifest.json", get(handlers::handle_manifest))
        .route("/sw.js", get(handlers::handle_sw))
        .route("/alGaffar.png", get(handlers::handle_icon))
        .route("/app-icon.png", get(handlers::handle_icon))
        .route("/api/status", get(handlers::handle_api_status))
        .route("/api/backup", get(handlers::handle_api_backup))
        .route("/api/sync_time", post(handlers::handle_api_sync_time))
        .route("/api/upload", post(handlers::handle_api_upload))
        .route("/api/media/list", get(handlers::handle_api_media_list))
        .route("/api/media/delete", post(handlers::handle_api_media_delete))
        .route("/api/command", post(handlers::handle_api_command))
        .fallback(handlers::handle_not_found)
        .layer(DefaultBodyLimit::max(26 * 1024 * 1024))
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            middleware::security_and_cors_middleware,
        ))
        .with_state(state)
}

/// Start the async Axum HTTP server on `0.0.0.0:1421`
pub fn start(app_handle: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let state = Arc::new(ServerState::new(app_handle));
        let bind_addr = format!("{}:{}", config::DEFAULT_BIND_ADDRESS, config::DEFAULT_PORT);

        let listener = match tokio::net::TcpListener::bind(&bind_addr).await {
            Ok(l) => {
                let local_ip = local_ip_address::local_ip()
                    .map(|ip| ip.to_string())
                    .unwrap_or_else(|_| "127.0.0.1".to_string());

                state.logger.log_system(
                    "Server started",
                    &format!(
                        "Listening on http://{} (Network: http://{}:{})",
                        bind_addr,
                        local_ip,
                        config::DEFAULT_PORT
                    ),
                );

                println!("\n🚀 REMOTE CONTROL READY (Axum Async)!");
                println!(
                    "🔗 Network: http://{}:{}/remote",
                    local_ip,
                    config::DEFAULT_PORT
                );
                println!(
                    "🔑 Token: lihat Pengaturan > Jaringan/Remote (tidak dicetak demi keamanan)\n"
                );
                l
            }
            Err(e) => {
                state
                    .logger
                    .log_system("Server failed to start", &format!("Error: {}", e));
                eprintln!("❌ Failed to start Axum server on {}: {}", bind_addr, e);
                return;
            }
        };

        state
            .logger
            .log_system("Server ready", "Accepting concurrent connections");

        let router = build_router(state.clone());
        if let Err(e) = axum::serve(
            listener,
            router.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await
        {
            state
                .logger
                .log_system("Server terminated with error", &format!("{}", e));
            eprintln!("❌ Axum server error: {}", e);
        }
    });
}
