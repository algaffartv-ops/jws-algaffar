//! HTTP Server module for JWS Al-Gaffar Desktop remote control
//! 
//! This module handles the HTTP server for remote control functionality.
//! 
//! # Features
//! - Token-based authentication
//! - Rate limiting
//! - Security logging
//! - Input validation and sanitization
//! 
//! # Structure
//! - `handlers` - HTTP request handlers
//! - `middleware` - Authentication and rate limiting
//! - `config` - Server configuration

pub mod handlers;
pub mod middleware;

use crate::config;
use crate::security::{generate_secure_token, RateLimiter, SecurityLogger};
use handlers::{handle_index, handle_api_command, handle_not_found, error_response};
use middleware::validate_auth;
use std::env;
use std::thread;
use tauri::AppHandle;
use std::sync::OnceLock;

/// Global storage for the remote authentication token
static REMOTE_TOKEN: OnceLock<String> = OnceLock::new();

/// Global storage for application status (synced to remote)
static REMOTE_STATUS: OnceLock<std::sync::Arc<std::sync::RwLock<serde_json::Value>>> = OnceLock::new();

/// Get or initialize the remote authentication token
pub fn get_remote_token() -> String {
    REMOTE_TOKEN.get_or_init(|| {
        env::var(config::env_vars::REMOTE_TOKEN)
            .unwrap_or_else(|_| generate_secure_token())
    }).clone()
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
                let _ = std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600));
            }
        }
        token
    });
}

/// Get the remote status storage
pub fn get_status_storage() -> std::sync::Arc<std::sync::RwLock<serde_json::Value>> {
    REMOTE_STATUS.get_or_init(|| {
        std::sync::Arc::new(std::sync::RwLock::new(serde_json::json!({
            "state": "standby",
            "audio": false,
            "customAudio": false,
            "theme": "",
            "layout": ""
        })))
    }).clone()
}

pub fn update_status(new_status: serde_json::Value) {
    if let Ok(mut status) = get_status_storage().write() {
        *status = new_status;
    }
}

/// Server configuration
pub struct ServerConfig {
    pub auth_token: String,
    pub rate_limiter: RateLimiter,
    pub logger: SecurityLogger,
}

impl ServerConfig {
    /// Create new server configuration
    pub fn new() -> Self {
        let token = get_remote_token();

        let rate_limiter = RateLimiter::new(
            config::RATE_LIMIT_MAX_REQUESTS,
            config::RATE_LIMIT_WINDOW_SECONDS,
        );

        let mut logger = SecurityLogger::new(None::<String>, true);
        logger.log_system("Server config loaded", &format!(
            "Rate limit: {}/{}s",
            config::RATE_LIMIT_MAX_REQUESTS,
            config::RATE_LIMIT_WINDOW_SECONDS
        ));

        Self {
            auth_token: token,
            rate_limiter,
            logger,
        }
    }
}

impl Default for ServerConfig {
    fn default() -> Self {
        Self::new()
    }
}

/// Start the HTTP server
pub fn start(app_handle: AppHandle) {
    thread::spawn(move || {
        let mut config = ServerConfig::new();

        let bind_addr = format!(
            "{}:{}",
            config::DEFAULT_BIND_ADDRESS,
            config::DEFAULT_PORT
        );

        let server = match Server::http(&bind_addr) {
            Ok(s) => {
                let local_ip = local_ip_address::local_ip()
                    .map(|ip| ip.to_string())
                    .unwrap_or_else(|_| "127.0.0.1".to_string());

                config.logger.log_system(
                    "Server started",
                    &format!("Listening on http://{}:{} (Network: http://{}:{})", 
                        config::DEFAULT_BIND_ADDRESS, 
                        config::DEFAULT_PORT,
                        local_ip,
                        config::DEFAULT_PORT
                    )
                );
                
                // Print to console clearly as well
                println!("\n🚀 REMOTE CONTROL READY!");
                println!("🔗 Network: http://{}:{}/remote", local_ip, config::DEFAULT_PORT);
                println!("🔑 Token: lihat Pengaturan > Jaringan/Remote (tidak dicetak demi keamanan)\n");
                
                s
            },
            Err(e) => {
                config.logger.log_system(
                    "Server failed to start",
                    &format!("Error: {}", e)
                );
                eprintln!("❌ Failed to start server on {}: {}", bind_addr, e);
                return;
            }
        };

        config.logger.log_system("Server ready", "Accepting connections");

        for request in server.incoming_requests() {
            handle_request(request, &mut config, &app_handle);
        }
    });
}

/// Handle incoming HTTP request
fn handle_request(
    request: tiny_http::Request,
    config: &mut ServerConfig,
    app_handle: &AppHandle,
) {
    let url = request.url().to_string();
    let client_ip = get_client_ip(&request);

    // Check rate limit
    if !config.rate_limiter.is_allowed(&client_ip) {
        config.logger.log_rate_limit(&client_ip, &url);
        let response = error_response(
            status::TOO_MANY_REQUESTS,
            "Rate limit exceeded. Try again later."
        );
        let _ = request.respond(response);
        return;
    }

    // Strip query string for path matching while preserving full URL for handlers
    let path = url.split('?').next().unwrap_or(&url);

    // Handle CORS preflight OPTIONS
    if request.method() == &tiny_http::Method::Options {
        handlers::handle_cors_preflight(request);
        return;
    }

    // Route request
    match path {
        "/" | "/remote" | "/remote/" => handle_index(request, &mut config.logger),
        "/manifest.json" => handlers::handle_manifest(request),
        "/sw.js" => handlers::handle_sw(request),
        "/alGaffar.png" | "/app-icon.png" => handlers::handle_icon(request),
        "/api/status" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_status(request);
        }
        "/api/backup" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_backup(request);
        }
        "/api/sync_time" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_sync_time(request, &mut config.logger, app_handle);
        }
        "/api/upload" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_upload(request, &mut config.logger, app_handle);
        }
        "/api/media/list" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_media_list(request, app_handle);
        }
        "/api/media/delete" => {
            if !validate_auth(&request, &config.auth_token) {
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }
            handlers::handle_api_media_delete(request, &mut config.logger, app_handle);
        }
        "/api/command" => {
            if !validate_auth(&request, &config.auth_token) {
                config.logger.log_auth_failure(&client_ip, "Invalid or missing token");
                let response = error_response(status::UNAUTHORIZED, "Unauthorized");
                let _ = request.respond(response);
                return;
            }

            config.logger.log_auth_success(&client_ip);
            handle_api_command(request, &mut config.logger, app_handle);
        }
        _ => handle_not_found(request),
    }
}

/// Get client IP from request
fn get_client_ip(request: &tiny_http::Request) -> String {
    // Check X-Forwarded-For header
    for header in request.headers() {
        if header.field.as_str() == "X-Forwarded-For" {
            return header.value.as_str().split(',').next().unwrap_or("").trim().to_string();
        }
    }
    
    // Fall back to remote address (extract IP only, excluding ephemeral port)
    request.remote_addr()
        .map(|addr| addr.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string())
}

// Re-export commonly used items
pub use tiny_http::Server;
use crate::error::status;
