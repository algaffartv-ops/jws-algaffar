//! Error types for the JWS React TV server
//! 
//! This module provides standardized error types for better error handling.

use std::fmt;

/// Result type alias for server operations
pub type ServerResult<T> = Result<T, ServerError>;

/// Server error types
#[derive(Debug)]
#[allow(dead_code)]
pub enum ServerError {
    /// HTTP server failed to start
    ServerStart(String),

    /// Authentication failed
    Unauthorized(String),

    /// Rate limit exceeded
    RateLimited,

    /// Invalid request format
    BadRequest(String),

    /// Request too large
    PayloadTooLarge,

    /// Invalid JSON
    InvalidJson(String),

    /// Resource not found
    NotFound,

    /// Internal server error
    Internal(String),

    /// IO error
    Io(std::io::Error),
}

impl fmt::Display for ServerError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ServerError::ServerStart(msg) => write!(f, "Server start failed: {}", msg),
            ServerError::Unauthorized(msg) => write!(f, "Unauthorized: {}", msg),
            ServerError::RateLimited => write!(f, "Rate limit exceeded"),
            ServerError::BadRequest(msg) => write!(f, "Bad request: {}", msg),
            ServerError::PayloadTooLarge => write!(f, "Payload too large"),
            ServerError::InvalidJson(msg) => write!(f, "Invalid JSON: {}", msg),
            ServerError::NotFound => write!(f, "Not found"),
            ServerError::Internal(msg) => write!(f, "Internal error: {}", msg),
            ServerError::Io(err) => write!(f, "IO error: {}", err),
        }
    }
}

impl std::error::Error for ServerError {}

impl From<std::io::Error> for ServerError {
    fn from(err: std::io::Error) -> Self {
        ServerError::Io(err)
    }
}

impl From<serde_json::Error> for ServerError {
    fn from(err: serde_json::Error) -> Self {
        ServerError::InvalidJson(err.to_string())
    }
}

/// HTTP status codes
#[allow(dead_code)]
pub mod status {
    /// 200 OK
    pub const OK: u16 = 200;

    /// 400 Bad Request
    pub const BAD_REQUEST: u16 = 400;

    /// 401 Unauthorized
    pub const UNAUTHORIZED: u16 = 401;

    /// 404 Not Found
    pub const NOT_FOUND: u16 = 404;

    /// 413 Payload Too Large
    pub const PAYLOAD_TOO_LARGE: u16 = 413;

    /// 429 Too Many Requests
    pub const TOO_MANY_REQUESTS: u16 = 429;

    /// 500 Internal Server Error
    pub const INTERNAL_ERROR: u16 = 500;
}
