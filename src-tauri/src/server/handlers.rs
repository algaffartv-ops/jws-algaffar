//! Async Axum HTTP request handlers for the JWS remote server

use crate::config;
use crate::error::{ServerError, ServerResult};
use crate::security::SecurityLogger;
use axum::body::Body;
use axum::extract::{FromRequest, Multipart, Request, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use futures_util::StreamExt;
use std::path::Component;
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager};

use super::middleware::{extract_client_ip, validate_auth};
use super::ServerState;

/// HTML content for the remote dashboard
const REMOTE_HTML: &str = include_str!("remote_html.html");

/// Icon for PWA
const REMOTE_ICON: &[u8] = include_bytes!("../../../public/alGaffar.png");

/// Manifest for PWA
const REMOTE_MANIFEST: &str = r##"{
    "name": "JWS Remote Control",
    "short_name": "JWS Remote",
    "description": "Premium Control Center for JWS Al-Gaffar",
    "start_url": "/",
    "scope": "/",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#0a0a0c",
    "theme_color": "#0a0a0c",
    "icons": [
        {
            "src": "alGaffar.png",
            "sizes": "192x192",
            "type": "image/png",
            "purpose": "any maskable"
        },
        {
            "src": "alGaffar.png",
            "sizes": "512x512",
            "type": "image/png",
            "purpose": "any maskable"
        }
    ]
}"##;

/// Service Worker for PWA
const REMOTE_SW: &str = r#"
const CACHE_NAME = 'jws-remote-v3';
const ASSETS_TO_CACHE = ['/', '/remote', '/manifest.json', '/alGaffar.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS_TO_CACHE))));
self.addEventListener('fetch', (e) => {
    if (e.request.url.includes('/api/')) return;
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
"#;

/// Authenticate request or log failure with peer IP and return 401 response
fn require_auth(headers: &HeaderMap, state: &ServerState, client_ip: &str) -> Result<(), Response> {
    if !validate_auth(headers, &state.auth_token) {
        state
            .logger
            .log_auth_failure(client_ip, "Invalid or missing token");
        return Err(error_response(StatusCode::UNAUTHORIZED, "Unauthorized"));
    }
    Ok(())
}

/// Handle index route (`/`, `/remote`, `/remote/`)
pub async fn handle_index() -> Response {
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "text/html; charset=UTF-8"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        REMOTE_HTML,
    )
        .into_response()
}

/// Handle `/manifest.json`
pub async fn handle_manifest() -> Response {
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/json"),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        REMOTE_MANIFEST,
    )
        .into_response()
}

/// Handle service worker (`/sw.js`)
pub async fn handle_sw() -> Response {
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/javascript"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        REMOTE_SW,
    )
        .into_response()
}

/// Handle icon (`/alGaffar.png`, `/app-icon.png`)
pub async fn handle_icon() -> Response {
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "image/png"),
            (header::CACHE_CONTROL, "public, max-age=86400"),
        ],
        REMOTE_ICON,
    )
        .into_response()
}

/// Handle API command route (`POST /api/command`)
pub async fn handle_api_command(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    state.logger.log_auth_success(&client_ip);

    let content = match read_request_body(request.into_body(), &state.logger, &client_ip).await {
        Ok(c) => c,
        Err(resp) => return resp,
    };

    let json = match parse_json_command(&content, &state.logger, &client_ip) {
        Ok(j) => j,
        Err(e) => return error_response(StatusCode::BAD_REQUEST, &e.to_string()),
    };

    if let Err(e) = process_command(json, &state.logger, &state.app_handle, &client_ip) {
        state
            .logger
            .log_system("Failed to process command", &format!("{}", e));
        return error_response(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string());
    }

    json_ok_response("{\"status\":\"ok\"}".to_string())
}

/// Handle status check route (`GET /api/status`)
pub async fn handle_api_status(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let mut status_val = if let Ok(status) = super::get_status_storage().read() {
        status.clone()
    } else {
        serde_json::json!({"error": "Failed to read status"})
    };

    if let Some(obj) = status_val.as_object_mut() {
        let mut sys_info = get_system_info();
        if let Some(sys_obj) = sys_info.as_object_mut() {
            if let Some(storage_snap) = crate::storage::get_cached_storage_health() {
                sys_obj.insert(
                    "storage".to_string(),
                    crate::storage::snapshot_to_remote_json(&storage_snap),
                );
            }
        }
        obj.insert("system".to_string(), sys_info);
    }

    json_ok_response(status_val.to_string())
}

/// Get system information (CPU, RAM, Uptime) from `/proc` with 2-second caching
fn get_system_info() -> serde_json::Value {
    use std::sync::{Mutex, OnceLock};
    use std::time::{Duration, Instant};

    static SYS_INFO_CACHE: OnceLock<Mutex<Option<(Instant, serde_json::Value)>>> = OnceLock::new();
    let cache = SYS_INFO_CACHE.get_or_init(|| Mutex::new(None));

    {
        let guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        if let Some((last_time, ref cached_val)) = *guard {
            if last_time.elapsed() < Duration::from_secs(2) {
                return cached_val.clone();
            }
        }
    }

    let mut cpu_usage = 0.0;
    let mut ram_usage = 0.0;
    let mut uptime_str = "unknown".to_string();

    if let Ok(meminfo) = std::fs::read_to_string("/proc/meminfo") {
        let mut mem_total = 0.0;
        let mut mem_avail = 0.0;
        for line in meminfo.lines() {
            if line.starts_with("MemTotal:") {
                mem_total = line
                    .split_whitespace()
                    .nth(1)
                    .and_then(|s| s.parse::<f64>().ok())
                    .unwrap_or(0.0);
            }
            if line.starts_with("MemAvailable:") {
                mem_avail = line
                    .split_whitespace()
                    .nth(1)
                    .and_then(|s| s.parse::<f64>().ok())
                    .unwrap_or(0.0);
            }
        }
        if mem_total > 0.0 {
            ram_usage = ((mem_total - mem_avail) / mem_total) * 100.0;
        }
    }

    if let Ok(loadavg) = std::fs::read_to_string("/proc/loadavg") {
        cpu_usage = loadavg
            .split_whitespace()
            .next()
            .and_then(|s| s.parse::<f64>().ok())
            .unwrap_or(0.0)
            * 10.0;
        if cpu_usage > 100.0 {
            cpu_usage = 99.9;
        }
    }

    if let Ok(uptime_data) = std::fs::read_to_string("/proc/uptime") {
        if let Some(seconds_str) = uptime_data.split_whitespace().next() {
            if let Ok(seconds) = seconds_str.parse::<f64>() {
                let d = (seconds / 86400.0) as i64;
                let h = ((seconds % 86400.0) / 3600.0) as i64;
                let m = ((seconds % 3600.0) / 60.0) as i64;
                uptime_str = if d > 0 {
                    format!("{}d {}h {}m", d, h, m)
                } else if h > 0 {
                    format!("{}h {}m", h, m)
                } else {
                    format!("{}m", m)
                };
            }
        }
    }

    let result = serde_json::json!({
        "cpu": (cpu_usage * 10.0).round() / 10.0,
        "ram": (ram_usage * 10.0).round() / 10.0,
        "uptime": uptime_str
    });

    {
        let mut guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        *guard = Some((Instant::now(), result.clone()));
    }

    result
}

/// Returns true if the Origin header refers to localhost or a private/LAN host.
pub fn is_trusted_origin(origin: &str) -> bool {
    let rest = origin
        .strip_prefix("http://")
        .or_else(|| origin.strip_prefix("https://"));
    let Some(rest) = rest else { return false };
    let host = rest.split('/').next().unwrap_or("");
    let host = if host.starts_with('[') {
        host.trim_start_matches('[').split(']').next().unwrap_or("")
    } else {
        host.rsplit_once(':').map(|(h, _)| h).unwrap_or(host)
    };
    if host == "localhost" {
        return true;
    }
    match host.parse::<std::net::IpAddr>() {
        Ok(std::net::IpAddr::V4(a)) => a.is_private() || a.is_loopback() || a.is_link_local(),
        Ok(std::net::IpAddr::V6(a)) => a.is_loopback() || a.is_unique_local(),
        Err(_) => false,
    }
}

/// Handle `GET /api/backup` — export current settings snapshot JSON
pub async fn handle_api_backup(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let status_val = if let Ok(status) = super::get_status_storage().read() {
        status.clone()
    } else {
        serde_json::json!({"error": "Failed to read settings snapshot"})
    };
    let pretty =
        serde_json::to_string_pretty(&status_val).unwrap_or_else(|_| status_val.to_string());

    let mut response = json_ok_response(pretty);
    response.headers_mut().insert(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_static("attachment; filename=\"jws-algaffar-desktop-backup.json\""),
    );
    response
}

/// Handle `POST /api/sync_time` — accept phone `epochMs` and notify frontend
pub async fn handle_api_sync_time(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let content = match read_request_body(request.into_body(), &state.logger, &client_ip).await {
        Ok(c) => c,
        Err(resp) => return resp,
    };

    let parsed: serde_json::Value = match serde_json::from_str(&content) {
        Ok(v) => v,
        Err(_) => return error_response(StatusCode::BAD_REQUEST, "Invalid JSON payload"),
    };
    let epoch_ms = parsed.get("epochMs").and_then(|v| v.as_i64()).unwrap_or(0);
    if epoch_ms < 1_704_067_200_000 {
        return error_response(StatusCode::BAD_REQUEST, "Invalid epochMs timestamp");
    }

    let _ = state
        .app_handle
        .emit("remote-sync-time", serde_json::json!({ "epochMs": epoch_ms }));
    json_ok_response(
        serde_json::json!({
            "status": "ok",
            "message": "Waktu perangkat berhasil disinkronkan"
        })
        .to_string(),
    )
}

/// Percent-decode simple query value safely
fn percent_decode_query(input: &str) -> String {
    let replaced = input.replace('+', " ");
    let bytes = replaced.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push(((h << 4) | l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).replace("..", "")
}

/// Extract simple query parameter from URI query string
fn extract_query_param(query: Option<&str>, key: &str) -> Option<String> {
    let query = query?;
    for pair in query.split('&') {
        let mut parts = pair.splitn(2, '=');
        if parts.next()? == key {
            let raw = parts.next().unwrap_or("");
            return Some(percent_decode_query(raw));
        }
    }
    None
}

/// Sanitize a single path segment (no slashes or path traversal)
fn sanitize_segment(raw: &str, fallback: &str) -> String {
    let cleaned: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | ' '))
        .take(100)
        .collect();
    let trimmed = cleaned.trim().trim_matches('.');
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}

/// Handle `POST /api/upload?category=...&slot=...&filename=...`
/// Supports both raw binary streaming and `multipart/form-data` with a 25 MB limit.
pub async fn handle_api_upload(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    const MAX_UPLOAD_BYTES: usize = 25 * 1024 * 1024; // 25 MB
    const ALLOWED_UPLOAD_EXT: &[&str] = &[
        "jpg", "jpeg", "png", "webp", "gif", "mp3", "m4a", "aac", "wav", "ogg", "flac", "mp4",
        "webm",
    ];

    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let query = request.uri().query().map(|q| q.to_string());
    let mut category_raw = extract_query_param(query.as_deref(), "category").unwrap_or_default();
    let mut slot_raw = extract_query_param(query.as_deref(), "slot").unwrap_or_default();
    let mut filename_raw = extract_query_param(query.as_deref(), "filename").unwrap_or_default();

    let is_multipart = request
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|ct| ct.to_ascii_lowercase().starts_with("multipart/form-data"));

    let mut bytes = Vec::new();

    if is_multipart {
        let mut multipart = match Multipart::from_request(request, &state).await {
            Ok(m) => m,
            Err(_) => {
                return error_response(StatusCode::BAD_REQUEST, "Invalid multipart upload stream");
            }
        };

        while let Ok(Some(mut field)) = multipart.next_field().await {
            let field_name = field.name().unwrap_or("").to_string();
            if field_name == "category" {
                if let Ok(txt) = field.text().await {
                    category_raw = txt;
                }
            } else if field_name == "slot" {
                if let Ok(txt) = field.text().await {
                    slot_raw = txt;
                }
            } else if field_name == "filename" {
                if let Ok(txt) = field.text().await {
                    filename_raw = txt;
                }
            } else {
                if filename_raw.is_empty() {
                    if let Some(fname) = field.file_name() {
                        filename_raw = fname.to_string();
                    }
                }
                while let Some(chunk_res) = field.chunk().await.transpose() {
                    let chunk = match chunk_res {
                        Ok(c) => c,
                        Err(_) => {
                            return error_response(
                                StatusCode::BAD_REQUEST,
                                "Failed to read upload stream",
                            );
                        }
                    };
                    if bytes.len().saturating_add(chunk.len()) > MAX_UPLOAD_BYTES {
                        return error_response(
                            StatusCode::PAYLOAD_TOO_LARGE,
                            "Ukuran file tidak valid (maks 25 MB)",
                        );
                    }
                    bytes.extend_from_slice(&chunk);
                }
            }
        }
    } else {
        if let Some(cl) = request
            .headers()
            .get(header::CONTENT_LENGTH)
            .and_then(|v| v.to_str().ok())
            .and_then(|s| s.parse::<usize>().ok())
        {
            if cl == 0 || cl > MAX_UPLOAD_BYTES {
                return error_response(
                    StatusCode::PAYLOAD_TOO_LARGE,
                    "Ukuran file tidak valid (maks 25 MB)",
                );
            }
        }

        let mut stream = request.into_body().into_data_stream();
        while let Some(chunk_res) = stream.next().await {
            let chunk = match chunk_res {
                Ok(c) => c,
                Err(_) => {
                    return error_response(
                        StatusCode::BAD_REQUEST,
                        "Failed to read upload stream",
                    );
                }
            };
            if bytes.len().saturating_add(chunk.len()) > MAX_UPLOAD_BYTES {
                return error_response(
                    StatusCode::PAYLOAD_TOO_LARGE,
                    "Ukuran file tidak valid (maks 25 MB)",
                );
            }
            bytes.extend_from_slice(&chunk);
        }
    }

    if bytes.is_empty() {
        return error_response(
            StatusCode::PAYLOAD_TOO_LARGE,
            "Ukuran file tidak valid (maks 25 MB)",
        );
    }

    let category = sanitize_segment(&category_raw, "misc").to_lowercase();
    let slot = sanitize_segment(&slot_raw, "").to_lowercase();
    let filename = sanitize_segment(
        if filename_raw.is_empty() {
            "upload.bin"
        } else {
            &filename_raw
        },
        "upload.bin",
    );

    let ext = filename
        .rsplit_once('.')
        .map(|(_, e)| e.to_lowercase())
        .unwrap_or_default();
    if !ALLOWED_UPLOAD_EXT.contains(&ext.as_str()) {
        return error_response(
            StatusCode::BAD_REQUEST,
            "Tipe file tidak diizinkan (hanya gambar/audio/video)",
        );
    }

    let app_dir = match state.app_handle.path().app_data_dir() {
        Ok(d) => d,
        Err(e) => {
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                &format!("AppData error: {}", e),
            );
        }
    };

    let mut target_dir = app_dir.join("jws-assets").join(&category);
    if !slot.is_empty() {
        target_dir = target_dir.join(&slot);
    }

    let dest_path = target_dir.join(&filename);
    let size_written = bytes.len();
    let write_res = tokio::task::spawn_blocking(move || -> Result<(), std::io::Error> {
        crate::storage::atomic_write_with_sync(&dest_path, &bytes)
            .map_err(std::io::Error::other)
    })
    .await;

    match write_res {
        Ok(Ok(())) => {}
        Ok(Err(e)) => {
            state.logger.log_system("Upload write failed", &format!("{}", e));
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                &format!("Write error: {}", e),
            );
        }
        Err(e) => {
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                &format!("Task error: {}", e),
            );
        }
    }

    let rel_path = if slot.is_empty() {
        format!("jws-assets/{}/{}", category, filename)
    } else {
        format!("jws-assets/{}/{}/{}", category, slot, filename)
    };
    let _ = state
        .app_handle
        .emit("remote-media-updated", serde_json::json!({ "path": rel_path }));
    state
        .logger
        .log_access(&client_ip, "upload", true, &rel_path);

    let resp = serde_json::json!({
        "status": "ok",
        "path": rel_path,
        "size": size_written
    });
    json_ok_response(resp.to_string())
}

/// Handle `GET /api/media/list` — list all media files inside `jws-assets/`
pub async fn handle_api_media_list(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let app_dir_opt = state.app_handle.path().app_data_dir().ok();
    let payload = tokio::task::spawn_blocking(move || {
        let mut files = Vec::new();
        let mut total_bytes: u64 = 0;

        if let Some(app_dir) = app_dir_opt {
            let assets_root = app_dir.join("jws-assets");
            if assets_root.exists() {
                for entry in walkdir::WalkDir::new(&assets_root)
                    .into_iter()
                    .filter_map(|e| e.ok())
                {
                    let path = entry.path();
                    if path.is_file() {
                        if let Ok(rel) = path.strip_prefix(&app_dir) {
                            let rel_str = rel.to_string_lossy().replace('\\', "/");
                            let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                            total_bytes += size;
                            let name = path
                                .file_name()
                                .map(|n| n.to_string_lossy().to_string())
                                .unwrap_or_default();
                            files.push(serde_json::json!({
                                "path": rel_str,
                                "name": name,
                                "size": size
                            }));
                        }
                    }
                }
            }
        }

        serde_json::json!({
            "status": "ok",
            "totalBytes": total_bytes,
            "count": files.len(),
            "files": files
        })
    })
    .await
    .unwrap_or_else(|_| serde_json::json!({"status": "error", "files": []}));

    json_ok_response(payload.to_string())
}

/// Handle `POST /api/media/delete` — delete a file inside `jws-assets/` safely
pub async fn handle_api_media_delete(
    State(state): State<Arc<ServerState>>,
    request: Request,
) -> Response {
    let client_ip = extract_client_ip(request.extensions());
    if let Err(resp) = require_auth(request.headers(), &state, &client_ip) {
        return resp;
    }

    let content = match read_request_body(request.into_body(), &state.logger, &client_ip).await {
        Ok(c) => c,
        Err(resp) => return resp,
    };

    let parsed: serde_json::Value = match serde_json::from_str(&content) {
        Ok(v) => v,
        Err(_) => return error_response(StatusCode::BAD_REQUEST, "Invalid JSON payload"),
    };

    let rel_path = parsed
        .get("path")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .replace('\\', "/");

    let has_parent_dir = std::path::Path::new(&rel_path)
        .components()
        .any(|c| matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_)));

    if !rel_path.starts_with("jws-assets/") || rel_path.contains("..") || has_parent_dir {
        state
            .logger
            .log_validation_error(&client_ip, "path", "Invalid media delete path");
        return error_response(StatusCode::BAD_REQUEST, "Path media tidak valid");
    }

    let app_dir = match state.app_handle.path().app_data_dir() {
        Ok(d) => d,
        Err(_) => return error_response(StatusCode::INTERNAL_SERVER_ERROR, "AppData unavailable"),
    };

    let target = app_dir.join(&rel_path);
    if target.is_file() {
        if let Err(e) = std::fs::remove_file(&target) {
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                &format!("Delete failed: {}", e),
            );
        }
        let _ = state
            .app_handle
            .emit("remote-media-updated", serde_json::json!({ "deleted": rel_path }));
        state
            .logger
            .log_access(&client_ip, "media_delete", true, &rel_path);
    }

    json_ok_response("{\"status\":\"ok\"}".to_string())
}

/// Handle fallback 404 route
pub async fn handle_not_found() -> Response {
    (StatusCode::NOT_FOUND, "Not Found").into_response()
}

/// Read request body with streaming size validation (logs real `client_ip`)
async fn read_request_body(
    body: Body,
    logger: &SecurityLogger,
    client_ip: &str,
) -> Result<String, Response> {
    let mut bytes = Vec::new();
    let mut stream = body.into_data_stream();

    while let Some(chunk_res) = stream.next().await {
        let chunk = match chunk_res {
            Ok(c) => c,
            Err(_) => {
                logger.log_validation_error(client_ip, "request_body", "Failed to read request body");
                return Err(error_response(
                    StatusCode::BAD_REQUEST,
                    "Failed to read request body",
                ));
            }
        };

        if bytes.len().saturating_add(chunk.len()) > config::MAX_CONTENT_LENGTH {
            let attempted = bytes.len().saturating_add(chunk.len());
            logger.log_validation_error(
                client_ip,
                "content_length",
                &format!("Request too large: {} bytes", attempted),
            );
            return Err(error_response(
                StatusCode::PAYLOAD_TOO_LARGE,
                "Request too large",
            ));
        }

        bytes.extend_from_slice(&chunk);
    }

    String::from_utf8(bytes).map_err(|_| {
        logger.log_validation_error(client_ip, "request_body", "Invalid UTF-8 in request body");
        error_response(StatusCode::BAD_REQUEST, "Failed to read request body")
    })
}

/// Parse JSON command (logs real `client_ip`)
fn parse_json_command(
    content: &str,
    logger: &SecurityLogger,
    client_ip: &str,
) -> ServerResult<serde_json::Value> {
    serde_json::from_str(content).map_err(|e| {
        logger.log_validation_error(
            client_ip,
            "json",
            &format!("Failed to parse JSON: {}", e),
        );
        ServerError::InvalidJson(e.to_string())
    })
}

/// Process and sanitize command (logs real `client_ip`)
fn process_command(
    mut json: serde_json::Value,
    logger: &SecurityLogger,
    app_handle: &AppHandle,
    client_ip: &str,
) -> ServerResult<()> {
    if let Some(obj) = json.as_object_mut() {
        for (key, value) in obj.iter_mut() {
            if let Some(str_val) = value.as_str() {
                let max_len = if matches!(
                    key.as_str(),
                    "text"
                        | "content"
                        | "link"
                        | "url"
                        | "reportUrl"
                        | "makkahId"
                        | "madinahId"
                        | "makkahVideoId"
                        | "madinahVideoId"
                        | "customVideoId"
                        | "videoId"
                        | "adzanMessage"
                        | "sholatMessage"
                        | "khutbahMessage"
                        | "ceramahMessage"
                ) {
                    config::MAX_TEXT_LENGTH
                } else {
                    config::MAX_STRING_LENGTH
                };
                *value =
                    serde_json::Value::String(crate::security::sanitize_string(str_val, max_len));
            }
        }
    }

    app_handle.emit("remote-command", &json).map_err(|e| {
        logger.log_system("Failed to emit remote-command event", &format!("{}", e));
        ServerError::Internal(e.to_string())
    })?;

    if let Some(action) = json.get("action").and_then(|v| v.as_str()) {
        if action != "mouse_move" {
            logger.log_access(
                client_ip,
                &format!("command:{}", action),
                true,
                "Command executed successfully",
            );
        }
    }

    Ok(())
}

/// Create 200 OK JSON response
fn json_ok_response(body: String) -> Response {
    (
        StatusCode::OK,
        [(header::CONTENT_TYPE, "application/json")],
        body,
    )
        .into_response()
}

/// Create properly JSON-escaped error response
pub fn error_response(status: StatusCode, message: &str) -> Response {
    let body = serde_json::json!({ "error": message }).to_string();
    (status, [(header::CONTENT_TYPE, "application/json")], body).into_response()
}

#[cfg(test)]
mod tests {
    use super::{error_response, is_trusted_origin};
    use axum::body::to_bytes;
    use axum::http::StatusCode;

    #[test]
    fn trusted_origin_only_local_or_private() {
        assert!(is_trusted_origin("http://localhost:5173"));
        assert!(is_trusted_origin("http://192.168.1.20:1421"));
        assert!(is_trusted_origin("http://10.0.0.5"));
        assert!(is_trusted_origin("http://[::1]:1421"));
        assert!(!is_trusted_origin("https://evil.example.com"));
        assert!(!is_trusted_origin("http://8.8.8.8:1421"));
        assert!(!is_trusted_origin("null"));
    }

    #[tokio::test]
    async fn error_response_escapes_quotes_and_backslashes_validly() {
        let msg = r#"Invalid field "name" at C:\path\file"#;
        let resp = error_response(StatusCode::BAD_REQUEST, msg);
        assert_eq!(resp.status(), StatusCode::BAD_REQUEST);
        let bytes = to_bytes(resp.into_body(), 4096).await.unwrap();
        let parsed: serde_json::Value = serde_json::from_slice(&bytes).expect("must be valid JSON");
        assert_eq!(parsed["error"].as_str(), Some(msg));
    }
}
