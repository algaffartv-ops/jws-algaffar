//! Server configuration constants
//! 
//! This module contains all configuration constants for the HTTP server.

/// Maximum size of request body in bytes (10KB)
pub const MAX_CONTENT_LENGTH: usize = 10_000;

/// Maximum length for text fields (running text, info content, long QR links)
pub const MAX_TEXT_LENGTH: usize = 4_000;

/// Maximum length for other string fields (name, title, etc)
pub const MAX_STRING_LENGTH: usize = 200;

/// Default server bind address
pub const DEFAULT_BIND_ADDRESS: &str = "0.0.0.0";

/// Default server port
pub const DEFAULT_PORT: u16 = 1421;

/// Maximum requests per minute per IP (rate limiting: 3600/min allows smooth touchpad streaming)
pub const RATE_LIMIT_MAX_REQUESTS: usize = 3600;

/// Rate limit time window in seconds
pub const RATE_LIMIT_WINDOW_SECONDS: u64 = 60;

/// Default CORS allowed origin
#[allow(dead_code)]
pub const DEFAULT_ALLOWED_ORIGIN: &str = "http://localhost:1420";

/// Environment variable names
#[allow(dead_code)]
pub mod env_vars {
    /// Remote control authentication token
    pub const REMOTE_TOKEN: &str = "JWS_REMOTE_TOKEN";

    /// Allowed origin for CORS
    pub const ALLOWED_ORIGIN: &str = "JWS_ALLOWED_ORIGIN";

    /// Server bind address
    pub const BIND_ADDRESS: &str = "JWS_BIND_ADDRESS";

    /// Server port
    pub const PORT: &str = "JWS_PORT";

    /// Log file path
    pub const LOG_FILE: &str = "JWS_LOG_FILE";

    /// Rate limit override
    pub const RATE_LIMIT: &str = "JWS_RATE_LIMIT";
}
