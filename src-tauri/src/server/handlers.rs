//! HTTP request handlers for the JWS remote server

use crate::config;
use crate::error::{status, ServerError, ServerResult};
use crate::security::SecurityLogger;
use tauri::{AppHandle, Emitter};
use tiny_http::{Header, Response, StatusCode};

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

/// Handle index route (/)
pub fn handle_index(request: tiny_http::Request, logger: &mut SecurityLogger) {
    let content_type = match Header::from_bytes(
        b"Content-Type".as_slice(),
        b"text/html; charset=UTF-8".as_slice(),
    ) {
        Ok(h) => h,
        Err(e) => {
            logger.log_system("Failed to create content-type header", &format!("{:?}", e));
            let _ = request.respond(Response::empty(500));
            return;
        }
    };

    let response = Response::from_string(REMOTE_HTML).with_header(content_type);
    if let Err(e) = request.respond(response) {
        logger.log_system("Failed to respond to index request", &format!("{}", e));
    }
}

/// Handle manifest.json
pub fn handle_manifest(request: tiny_http::Request) {
    let header = match Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]) {
        Ok(h) => h,
        Err(_) => return, // Silent fail for static headers
    };
    let response = Response::from_string(REMOTE_MANIFEST).with_header(header);
    let _ = request.respond(response);
}

/// Handle service worker (sw.js)
pub fn handle_sw(request: tiny_http::Request) {
    let header = match Header::from_bytes(&b"Content-Type"[..], &b"application/javascript"[..]) {
        Ok(h) => h,
        Err(_) => return,
    };
    let response = Response::from_string(REMOTE_SW).with_header(header);
    let _ = request.respond(response);
}

/// Handle icon (alGaffar.png)
pub fn handle_icon(request: tiny_http::Request) {
    let header = match Header::from_bytes(&b"Content-Type"[..], &b"image/png"[..]) {
        Ok(h) => h,
        Err(_) => return,
    };
    let response = Response::from_data(REMOTE_ICON).with_header(header);
    let _ = request.respond(response);
}

/// Handle API command route (/api/command)
pub fn handle_api_command(
    request: tiny_http::Request,
    logger: &mut SecurityLogger,
    app_handle: &AppHandle,
) {
    // Read and process request body
    let (request, content) = match read_request_body(request, logger) {
        Ok(r) => r,
        Err(_) => return,
    };

    // Parse and validate JSON
    let json = match parse_json_command(&content, logger) {
        Ok(j) => j,
        Err(e) => {
            let response = error_response(status::BAD_REQUEST, &e.to_string());
            let _ = request.respond(response);
            return;
        }
    };

    // Sanitize and emit event
    if let Err(e) = process_command(json, logger, app_handle) {
        logger.log_system("Failed to process command", &format!("{}", e));
        let response = error_response(status::INTERNAL_ERROR, &e.to_string());
        let _ = request.respond(response);
        return;
    }

    let response = Response::from_string("{\"status\":\"ok\"}")
        .with_status_code(StatusCode(status::OK))
        .with_header(json_header());

    if let Err(e) = request.respond(response) {
        logger.log_system("Failed to respond to request", &format!("{}", e));
    }
}

/// Handle status check route (/api/status)
pub fn handle_api_status(request: tiny_http::Request) {
    let mut status_val = if let Ok(status) = super::get_status_storage().read() {
        status.clone()
    } else {
        serde_json::json!({"error":"Failed to read status"})
    };

    // Add system information for monitoring
    if let Some(obj) = status_val.as_object_mut() {
        obj.insert("system".to_string(), get_system_info());
    }

    let response = Response::from_string(status_val.to_string())
        .with_status_code(StatusCode(status::OK))
        .with_header(json_header());

    let _ = request.respond(response);
}

/// Get system information (CPU, RAM, Uptime) from /proc with 2-second caching
fn get_system_info() -> serde_json::Value {
    use std::sync::{Mutex, OnceLock};
    use std::time::{Duration, Instant};

    static SYS_INFO_CACHE: OnceLock<Mutex<Option<(Instant, serde_json::Value)>>> = OnceLock::new();
    let cache = SYS_INFO_CACHE.get_or_init(|| Mutex::new(None));

    if let Ok(guard) = cache.lock() {
        if let Some((last_time, ref cached_val)) = *guard {
            if last_time.elapsed() < Duration::from_secs(2) {
                return cached_val.clone();
            }
        }
    }

    let mut cpu_usage = 0.0;
    let mut ram_usage = 0.0;
    let mut uptime_str = "unknown".to_string();

    // 1. Get RAM Usage from /proc/meminfo
    if let Ok(meminfo) = std::fs::read_to_string("/proc/meminfo") {
        let mut mem_total = 0.0;
        let mut mem_avail = 0.0;
        for line in meminfo.lines() {
            if line.starts_with("MemTotal:") {
                mem_total = line.split_whitespace().nth(1).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
            }
            if line.starts_with("MemAvailable:") {
                mem_avail = line.split_whitespace().nth(1).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
            }
        }
        if mem_total > 0.0 {
            ram_usage = ((mem_total - mem_avail) / mem_total) * 100.0;
        }
    }

    // 2. Get CPU Load from /proc/loadavg (use 1-minute average)
    if let Ok(loadavg) = std::fs::read_to_string("/proc/loadavg") {
        cpu_usage = loadavg.split_whitespace().next().and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0) * 10.0; // Scaled for visualization
        if cpu_usage > 100.0 { cpu_usage = 99.9; }
    }

    // 3. Get Uptime from /proc/uptime
    if let Ok(uptime_data) = std::fs::read_to_string("/proc/uptime") {
        if let Some(seconds_str) = uptime_data.split_whitespace().next() {
            if let Ok(seconds) = seconds_str.parse::<f64>() {
                let d = (seconds / 86400.0) as i64;
                let h = ((seconds % 86400.0) / 3600.0) as i64;
                let m = ((seconds % 3600.0) / 60.0) as i64;
                if d > 0 {
                    uptime_str = format!("{}d {}h {}m", d, h, m);
                } else if h > 0 {
                    uptime_str = format!("{}h {}m", h, m);
                } else {
                    uptime_str = format!("{}m", m);
                }
            }
        }
    }

    let result = serde_json::json!({
        "cpu": (cpu_usage * 10.0).round() / 10.0,
        "ram": (ram_usage * 10.0).round() / 10.0,
        "uptime": uptime_str
    });

    if let Ok(mut guard) = cache.lock() {
        *guard = Some((Instant::now(), result.clone()));
    }

    result
}

/// Handle not found route
pub fn handle_not_found(request: tiny_http::Request) {
    let response = Response::from_string("Not Found").with_status_code(StatusCode(404));
    let _ = request.respond(response);
}

/// Read request body with size validation
fn read_request_body(
    mut request: tiny_http::Request,
    logger: &mut SecurityLogger,
) -> Result<(tiny_http::Request, String), ()> {
    let mut content = String::new();

    if request.as_reader().read_to_string(&mut content).is_err() {
        logger.log_validation_error("unknown", "request_body", "Failed to read request body");
        let response = error_response(status::BAD_REQUEST, "Failed to read request body");
        let _ = request.respond(response);
        return Err(());
    }

    if content.len() > config::MAX_CONTENT_LENGTH {
        logger.log_validation_error(
            "unknown",
            "content_length",
            &format!("Request too large: {} bytes", content.len()),
        );

        let response = Response::from_string("{\"error\":\"Request too large\"}")
            .with_status_code(StatusCode(status::PAYLOAD_TOO_LARGE))
            .with_header(json_header());
        let _ = request.respond(response);
        return Err(());
    }

    Ok((request, content))
}

/// Parse JSON command
fn parse_json_command(
    content: &str,
    logger: &mut SecurityLogger,
) -> ServerResult<serde_json::Value> {
    serde_json::from_str(content).map_err(|e| {
        logger.log_validation_error("unknown", "json", &format!("Failed to parse JSON: {}", e));
        ServerError::InvalidJson(e.to_string())
    })
}

/// Process and sanitize command
fn process_command(
    mut json: serde_json::Value,
    logger: &mut SecurityLogger,
    app_handle: &tauri::AppHandle,
) -> ServerResult<()> {
    // Sanitize string fields
    if let Some(obj) = json.as_object_mut() {
        for (key, value) in obj.iter_mut() {
            if let Some(str_val) = value.as_str() {
                let max_len = if key == "text" || key == "content" || key == "link" || key == "url" || key == "reportUrl" || key == "makkahId" || key == "madinahId" || key == "videoId" {
                    config::MAX_TEXT_LENGTH
                } else {
                    config::MAX_STRING_LENGTH
                };
                *value =
                    serde_json::Value::String(crate::security::sanitize_string(str_val, max_len));
            }
        }
    }

    // Emit event to frontend
    app_handle.emit("remote-command", &json).map_err(|e| {
        logger.log_system("Failed to emit remote-command event", &format!("{}", e));
        ServerError::Internal(e.to_string())
    })?;

    // Log success (skip mouse_move to prevent log flood)
    if let Some(action) = json.get("action").and_then(|v| v.as_str()) {
        if action != "mouse_move" {
            logger.log_access(
                "unknown",
                &format!("command:{}", action),
                true,
                "Command executed successfully",
            );
        }
    }

    Ok(())
}

/// Create JSON response header
fn json_header() -> Header {
    Header::from_bytes(b"Content-Type".as_slice(), b"application/json".as_slice()).unwrap_or_else(
        |_| {
            Header::from_bytes(b"Content-Type".as_slice(), b"text/plain".as_slice())
                .unwrap_or_else(|_| {
                    // This is truly a fallback of last resort, should never happen with static text/plain
                    Header {
                        field: "Content-Type".parse().unwrap(), // Internal tiny_http type, parse is safe for static
                        value: "text/plain".parse().unwrap(),
                    }
                })
        },
    )
}

/// Create error response
pub fn error_response(status: u16, message: &str) -> Response<std::io::Cursor<Vec<u8>>> {
    Response::from_string(format!("{{\"error\":\"{}\"}}", message))
        .with_status_code(StatusCode(status))
        .with_header(json_header())
}
