//! HTTP middleware for authentication, rate limiting, concurrency bounding, and CORS

use axum::extract::ConnectInfo;
use axum::http::{header, Extensions, HeaderMap, HeaderValue, Method, Request, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use std::net::SocketAddr;
use std::sync::atomic::Ordering;
use std::sync::Arc;

use super::handlers::{error_response, is_trusted_origin};
use super::{ServerState, MAX_CONCURRENT_REQUESTS};

/// Validate bearer token string against expected token
pub fn is_valid_bearer_token(token: &str, expected_token: &str) -> bool {
    if expected_token.is_empty() {
        return false;
    }
    constant_time_eq(token.as_bytes(), expected_token.as_bytes())
}

/// Constant-time byte comparison (avoids timing side channels on token checks)
fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    a.iter().zip(b.iter()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

/// Validate authentication token from Axum HeaderMap
pub fn validate_auth(headers: &HeaderMap, expected_token: &str) -> bool {
    if let Some(value) = headers.get(header::AUTHORIZATION).and_then(|v| v.to_str().ok()) {
        if let Some(token) = value.strip_prefix("Bearer ") {
            return is_valid_bearer_token(token.trim(), expected_token);
        }
    }
    false
}

/// Extract client IP purely from TCP peer SocketAddr (ConnectInfo).
/// NEVER trusts `X-Forwarded-For` because the server listens directly on LAN (`0.0.0.0:1421`).
pub fn extract_client_ip(extensions: &Extensions) -> String {
    extensions
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ci| ci.0.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string())
}

/// RAII guard ensuring active connection count is always decremented even on cancelled futures
struct ActiveConnectionGuard(Arc<std::sync::atomic::AtomicUsize>);

impl Drop for ActiveConnectionGuard {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::AcqRel);
    }
}

/// Attach standard security and trusted-LAN CORS headers to a response
fn attach_common_headers(response: &mut Response, origin: Option<&str>) {
    let headers = response.headers_mut();
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );

    if let Some(orig) = origin.filter(|o| is_trusted_origin(o)) {
        if let Ok(origin_val) = HeaderValue::from_str(orig) {
            headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin_val);
            headers.insert(header::VARY, HeaderValue::from_static("Origin"));
            headers.insert(
                header::ACCESS_CONTROL_ALLOW_METHODS,
                HeaderValue::from_static("GET, POST, OPTIONS"),
            );
            headers.insert(
                header::ACCESS_CONTROL_ALLOW_HEADERS,
                HeaderValue::from_static("Authorization, Content-Type"),
            );
        }
    }
}

/// Global Axum middleware: bounded concurrency, IP rate limiting, security headers & CORS
pub async fn security_and_cors_middleware(
    axum::extract::State(state): axum::extract::State<Arc<ServerState>>,
    request: Request<axum::body::Body>,
    next: Next,
) -> Response {
    let origin = request
        .headers()
        .get(header::ORIGIN)
        .and_then(|h| h.to_str().ok())
        .map(|s| s.to_string());

    // 1. Bounded active worker/connection guard (prevents slow uploads from exhausting server)
    let prev_active = state.active_connections.fetch_add(1, Ordering::AcqRel);
    let _conn_guard = ActiveConnectionGuard(state.active_connections.clone());
    if prev_active >= MAX_CONCURRENT_REQUESTS {
        let mut resp = error_response(
            StatusCode::SERVICE_UNAVAILABLE,
            "Server sedang sibuk, silakan coba sesaat lagi.",
        );
        attach_common_headers(&mut resp, origin.as_deref());
        return resp;
    }

    // 2. Rate limiting per peer IP (ignores spoofed X-Forwarded-For)
    let client_ip = extract_client_ip(request.extensions());
    let path = request.uri().path().to_string();
    if !state.rate_limiter.is_allowed(&client_ip) {
        state.logger.log_rate_limit(&client_ip, &path);
        let mut resp = error_response(
            StatusCode::TOO_MANY_REQUESTS,
            "Rate limit exceeded. Try again later.",
        );
        attach_common_headers(&mut resp, origin.as_deref());
        return resp;
    }

    // 3. Handle CORS preflight OPTIONS immediately
    if request.method() == Method::OPTIONS {
        let mut resp = StatusCode::NO_CONTENT.into_response();
        attach_common_headers(&mut resp, origin.as_deref());
        return resp;
    }

    let mut response = next.run(request).await;
    attach_common_headers(&mut response, origin.as_deref());
    response
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_auth_with_valid_token() {
        let expected = "a1b2c3d4e5f6";
        assert!(is_valid_bearer_token("a1b2c3d4e5f6", expected));
        assert!(!is_valid_bearer_token("732911", expected));
        assert!(!is_valid_bearer_token("a1b2c3d4e5f", expected));
    }

    #[test]
    fn test_validate_auth_with_invalid_token() {
        let expected = "a1b2c3d4e5f6";
        assert!(!is_valid_bearer_token("admin", expected));
        assert!(!is_valid_bearer_token("superadmin", expected));
        assert!(!is_valid_bearer_token("wrong-token", expected));
    }

    #[test]
    fn test_validate_auth_without_header() {
        assert!(!is_valid_bearer_token("", "a1b2c3d4e5f6"));
        assert!(!is_valid_bearer_token("a1b2c3d4e5f6", ""));

        let headers = HeaderMap::new();
        assert!(!validate_auth(&headers, "a1b2c3d4e5f6"));
    }

    #[test]
    fn test_extract_client_ip_uses_connect_info_only() {
        let mut ext = Extensions::new();
        assert_eq!(extract_client_ip(&ext), "unknown");

        let addr: SocketAddr = "192.168.1.42:54321".parse().unwrap();
        ext.insert(ConnectInfo(addr));
        assert_eq!(extract_client_ip(&ext), "192.168.1.42");
    }
}
