//! Security utilities for JWS React TV
//!
//! This module provides:
//! - Secure token generation
//! - Rate limiting
//! - Security logging/audit trail with bounded file rotation

use chrono::Utc;
use hex::encode;
use rand::Rng;
use std::collections::HashMap;
use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// Maximum size of `security_audit.log` before simple 1-file rotation (5 MB)
pub const MAX_AUDIT_LOG_BYTES: u64 = 5 * 1024 * 1024;

/// Generate a cryptographically secure random token
/// Returns a 64-character hexadecimal string
pub fn generate_secure_token() -> String {
    let mut rng = rand::thread_rng();
    let bytes: Vec<u8> = (0..32).map(|_| rng.gen()).collect();
    encode(bytes)
}

/// Rate limiter to prevent DoS attacks
/// Limits requests per IP address
#[derive(Clone)]
pub struct RateLimiter {
    requests: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
    max_requests: usize,
    window_duration: Duration,
}

impl RateLimiter {
    /// Create a new rate limiter
    ///
    /// # Arguments
    /// * `max_requests` - Maximum number of requests allowed in the time window
    /// * `window_seconds` - Time window in seconds
    pub fn new(max_requests: usize, window_seconds: u64) -> Self {
        Self {
            requests: Arc::new(Mutex::new(HashMap::new())),
            max_requests,
            window_duration: Duration::from_secs(window_seconds),
        }
    }

    /// Check if a request from this IP is allowed
    /// Returns true if allowed, false if rate limited
    pub fn is_allowed(&self, ip: &str) -> bool {
        let mut requests = self.requests.lock().unwrap_or_else(|e| e.into_inner());
        let now = Instant::now();
        let window_start = now.checked_sub(self.window_duration);

        // Periodically prune expired IP buckets to prevent unbounded HashMap growth over 24/7 uptime
        if requests.len() > 64 {
            requests.retain(|_, times| {
                if let Some(ws) = window_start {
                    times.retain(|&time| time > ws);
                }
                !times.is_empty()
            });
        }

        let ip_requests = requests.entry(ip.to_string()).or_default();

        // Remove old requests outside the time window
        if let Some(ws) = window_start {
            ip_requests.retain(|&time| time > ws);
        }

        // Check if rate limit exceeded
        if ip_requests.len() >= self.max_requests {
            return false;
        }

        // Record this request
        ip_requests.push(now);
        true
    }

    /// Get the number of remaining requests for an IP
    #[allow(dead_code)]
    pub fn remaining_requests(&self, ip: &str) -> usize {
        let requests = self.requests.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(ip_requests) = requests.get(ip) {
            self.max_requests.saturating_sub(ip_requests.len())
        } else {
            self.max_requests
        }
    }

    /// Reset rate limit for a specific IP
    #[allow(dead_code)]
    pub fn reset_ip(&self, ip: &str) {
        let mut requests = self.requests.lock().unwrap_or_else(|e| e.into_inner());
        requests.remove(ip);
    }

    /// Clear all rate limit data
    #[allow(dead_code)]
    pub fn clear(&self) {
        let mut requests = self.requests.lock().unwrap_or_else(|e| e.into_inner());
        requests.clear();
    }
}

impl Default for RateLimiter {
    fn default() -> Self {
        // Default: 10 requests per minute
        Self::new(10, 60)
    }
}

/// Security event types for audit logging
#[derive(Debug, Clone)]
pub enum SecurityEvent {
    Access {
        ip: String,
        action: String,
        success: bool,
        details: String,
    },
    Authentication {
        ip: String,
        success: bool,
        reason: String,
    },
    RateLimit {
        ip: String,
        action: String,
    },
    ValidationError {
        ip: String,
        field: String,
        reason: String,
    },
    System {
        event: String,
        details: String,
    },
}

struct LoggerFileState {
    log_path: Option<PathBuf>,
    log_file: Option<File>,
    current_size: u64,
    max_bytes: u64,
}

impl LoggerFileState {
    fn open_append(path: &Path) -> Option<(File, u64)> {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                let _ = fs::create_dir_all(parent);
            }
        }
        let file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(path)
            .ok()?;
        let size = file.metadata().map(|m| m.len()).unwrap_or(0);
        Some((file, size))
    }

    fn write_line(&mut self, line: &[u8]) -> bool {
        if let Some(ref path) = self.log_path.clone() {
            // Rotate if appending this line would exceed max_bytes
            if self.current_size > 0 && self.current_size.saturating_add(line.len() as u64) > self.max_bytes {
                // Close handle BEFORE renaming (mandatory on Windows)
                if let Some(mut f) = self.log_file.take() {
                    let _ = f.flush();
                }
                let backup_path = {
                    let mut s = path.as_os_str().to_os_string();
                    s.push(".1");
                    PathBuf::from(s)
                };
                let _ = fs::remove_file(&backup_path);
                let _ = fs::rename(path, &backup_path);
                if let Some((new_file, new_size)) = Self::open_append(path) {
                    self.log_file = Some(new_file);
                    self.current_size = new_size;
                } else {
                    self.current_size = 0;
                }
            } else if self.log_file.is_none() {
                if let Some((new_file, new_size)) = Self::open_append(path) {
                    self.log_file = Some(new_file);
                    self.current_size = new_size;
                }
            }
        }

        if let Some(ref mut file) = self.log_file {
            if file.write_all(line).is_ok() {
                let _ = file.flush();
                self.current_size = self.current_size.saturating_add(line.len() as u64);
            }
            true
        } else {
            false
        }
    }
}

/// Thread-safe security logger for 24/7 audit trail
#[derive(Clone)]
pub struct SecurityLogger {
    inner: Arc<Mutex<LoggerFileState>>,
    console_output: bool,
}

impl SecurityLogger {
    /// Create a new security logger
    ///
    /// # Arguments
    /// * `log_path` - Path to the log file (optional)
    /// * `console_output` - Whether to also output to console
    pub fn new<P: AsRef<Path>>(log_path: Option<P>, console_output: bool) -> Self {
        Self::new_with_max_bytes(log_path, console_output, MAX_AUDIT_LOG_BYTES)
    }

    pub fn new_with_max_bytes<P: AsRef<Path>>(
        log_path: Option<P>,
        console_output: bool,
        max_bytes: u64,
    ) -> Self {
        let resolved_path = log_path.map(|p| p.as_ref().to_path_buf());
        let (log_file, current_size) = resolved_path
            .as_deref()
            .and_then(LoggerFileState::open_append)
            .map(|(f, sz)| (Some(f), sz))
            .unwrap_or((None, 0));

        Self {
            inner: Arc::new(Mutex::new(LoggerFileState {
                log_path: resolved_path,
                log_file,
                current_size,
                max_bytes: max_bytes.max(1024),
            })),
            console_output,
        }
    }

    /// Log a security event
    pub fn log(&self, event: SecurityEvent) {
        let timestamp = Utc::now().format("%Y-%m-%d %H:%M:%S%.3f");

        let log_line = match event {
            SecurityEvent::Access { ip, action, success, details } => {
                let status = if success { "SUCCESS" } else { "FAILED" };
                format!(
                    "[{}] ACCESS - IP={} ACTION={} STATUS={} DETAILS={}\n",
                    timestamp, ip, action, status, details
                )
            }
            SecurityEvent::Authentication { ip, success, reason } => {
                let status = if success { "SUCCESS" } else { "FAILED" };
                format!(
                    "[{}] AUTH - IP={} STATUS={} REASON={}\n",
                    timestamp, ip, status, reason
                )
            }
            SecurityEvent::RateLimit { ip, action } => {
                format!(
                    "[{}] RATE_LIMIT - IP={} ACTION={}\n",
                    timestamp, ip, action
                )
            }
            SecurityEvent::ValidationError { ip, field, reason } => {
                format!(
                    "[{}] VALIDATION_ERROR - IP={} FIELD={} REASON={}\n",
                    timestamp, ip, field, reason
                )
            }
            SecurityEvent::System { event, details } => {
                format!(
                    "[{}] SYSTEM - EVENT={} DETAILS={}\n",
                    timestamp, event, details
                )
            }
        };

        let wrote_file = {
            let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
            guard.write_line(log_line.as_bytes())
        };

        if self.console_output {
            if wrote_file {
                print!("{}", log_line);
            } else {
                eprintln!("{}", log_line);
            }
        }
    }

    /// Convenience method for logging access
    pub fn log_access(&self, ip: &str, action: &str, success: bool, details: &str) {
        self.log(SecurityEvent::Access {
            ip: ip.to_string(),
            action: action.to_string(),
            success,
            details: details.to_string(),
        });
    }

    /// Convenience method for logging auth failures
    pub fn log_auth_failure(&self, ip: &str, reason: &str) {
        self.log(SecurityEvent::Authentication {
            ip: ip.to_string(),
            success: false,
            reason: reason.to_string(),
        });
    }

    /// Convenience method for logging auth success
    pub fn log_auth_success(&self, ip: &str) {
        self.log(SecurityEvent::Authentication {
            ip: ip.to_string(),
            success: true,
            reason: "Valid token".to_string(),
        });
    }

    /// Convenience method for logging rate limit
    pub fn log_rate_limit(&self, ip: &str, action: &str) {
        self.log(SecurityEvent::RateLimit {
            ip: ip.to_string(),
            action: action.to_string(),
        });
    }

    /// Convenience method for logging validation errors
    pub fn log_validation_error(&self, ip: &str, field: &str, reason: &str) {
        self.log(SecurityEvent::ValidationError {
            ip: ip.to_string(),
            field: field.to_string(),
            reason: reason.to_string(),
        });
    }

    /// Convenience method for logging system events
    pub fn log_system(&self, event: &str, details: &str) {
        self.log(SecurityEvent::System {
            event: event.to_string(),
            details: details.to_string(),
        });
    }
}

impl Default for SecurityLogger {
    fn default() -> Self {
        Self::new(None::<PathBuf>, true)
    }
}

/// Validate IP address
#[allow(dead_code)]
pub fn validate_ip(ip: &str) -> Result<std::net::IpAddr, String> {
    ip.parse::<std::net::IpAddr>()
        .map_err(|_| format!("Invalid IP address format: {}", ip))
}

/// Check if IP is a local/private address (allowed for WiFi relay)
pub fn is_local_ip(ip: &std::net::IpAddr) -> bool {
    match ip {
        std::net::IpAddr::V4(addr) => {
            addr.is_private()
                || addr.is_loopback()
                || addr.is_link_local()
                || addr.is_unspecified()
                || addr.is_broadcast()
        }
        std::net::IpAddr::V6(addr) => {
            addr.is_loopback()
                || addr.is_unique_local()
                || addr.is_unspecified()
                || addr.is_unicast_link_local()
        }
    }
}

/// Validate IP for WiFi relay (must be local/private, excluding unspecified/broadcast)
#[allow(dead_code)]
pub fn validate_wifi_relay_ip(ip: &str) -> Result<std::net::IpAddr, String> {
    let parsed_ip = validate_ip(ip)?;

    let allowed = match parsed_ip {
        std::net::IpAddr::V4(addr) => {
            addr.is_private() || addr.is_loopback() || addr.is_link_local()
        }
        std::net::IpAddr::V6(addr) => addr.is_loopback() || addr.is_unique_local(),
    };

    if !allowed {
        return Err(format!(
            "Only local/private IP addresses are allowed for security. Got: {}",
            parsed_ip
        ));
    }

    Ok(parsed_ip)
}

/// Sanitize string by removing potentially dangerous characters
pub fn sanitize_string(input: &str, max_len: usize) -> String {
    input
        .chars()
        .take(max_len)
        .filter(|c| {
            (!c.is_control() || *c == '\n' || *c == '\t')
                && (c.is_alphanumeric()
                    || c.is_whitespace()
                    || matches!(
                        c,
                        '-' | '_'
                            | '.'
                            | ','
                            | ':'
                            | ';'
                            | '?'
                            | '!'
                            | '('
                            | ')'
                            | '['
                            | ']'
                            | '{'
                            | '}'
                            | '/'
                            | '\''
                            | '"'
                            | '@'
                            | '+'
                            | '&'
                            | '='
                            | '%'
                            | '#'
                            | '*'
                    ))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_token_generation() {
        let token1 = generate_secure_token();
        let token2 = generate_secure_token();

        assert_eq!(token1.len(), 64);
        assert_eq!(token2.len(), 64);
        assert_ne!(token1, token2);
        assert!(hex::decode(&token1).is_ok());
    }

    #[test]
    fn test_rate_limiter() {
        let limiter = RateLimiter::new(3, 60);
        let ip = "192.168.1.100";

        assert!(limiter.is_allowed(ip));
        assert!(limiter.is_allowed(ip));
        assert!(limiter.is_allowed(ip));
        assert!(!limiter.is_allowed(ip));
        assert!(limiter.is_allowed("192.168.1.101"));
    }

    #[test]
    fn test_rate_limiter_recovers_from_poisoned_mutex() {
        let limiter = RateLimiter::new(2, 60);
        let limiter_clone = limiter.clone();
        let _ = std::thread::spawn(move || {
            let _guard = limiter_clone.requests.lock().unwrap();
            panic!("simulate poisoned mutex");
        })
        .join();

        // Must NOT panic even after mutex was poisoned
        assert!(limiter.is_allowed("192.168.1.50"));
        assert_eq!(limiter.remaining_requests("192.168.1.50"), 1);
        limiter.reset_ip("192.168.1.50");
        limiter.clear();
    }

    #[test]
    fn test_security_logger_creates_parent_and_rotates() {
        let unique_dir = std::env::temp_dir().join(format!("jws_audit_test_{}", generate_secure_token()));
        let log_file = unique_dir.join("nested").join("security_audit.log");
        let rotated_file = unique_dir.join("nested").join("security_audit.log.1");

        let logger = SecurityLogger::new_with_max_bytes(Some(&log_file), false, 1024);
        for i in 0..30 {
            logger.log_access("192.168.1.10", &format!("command:test_{}", i), true, "ok_payload_padding_data");
        }

        assert!(log_file.exists(), "primary audit log must exist");
        assert!(rotated_file.exists(), "rotated .1 audit log must exist after exceeding threshold");
        let size = fs::metadata(&log_file).unwrap().len();
        assert!(size <= 1024, "active audit log size {} should be bounded <= 1024", size);

        let _ = fs::remove_dir_all(&unique_dir);
    }

    #[test]
    fn test_ip_validation() {
        assert!(validate_ip("192.168.1.1").is_ok());
        assert!(validate_ip("127.0.0.1").is_ok());
        assert!(validate_ip("10.0.0.1").is_ok());
        assert!(validate_ip("999.999.999.999").is_err());
        assert!(validate_ip("not-an-ip").is_err());
    }

    #[test]
    fn test_wifi_relay_ip_validation() {
        assert!(validate_wifi_relay_ip("192.168.1.1").is_ok());
        assert!(validate_wifi_relay_ip("127.0.0.1").is_ok());
        assert!(validate_wifi_relay_ip("10.0.0.1").is_ok());
        assert!(validate_wifi_relay_ip("8.8.8.8").is_err());
        assert!(validate_wifi_relay_ip("1.1.1.1").is_err());
    }

    #[test]
    fn test_sanitize_string_preserves_indonesian_punctuation_and_urls() {
        let input = "Sholat Jum'at di Jl. A. Yani RT 01/02 (+62) https://youtube.com/watch?v=abc&t=1";
        let sanitized = sanitize_string(input, 500);
        assert_eq!(sanitized, input);

        let xss = "<script>alert('xss')</script>";
        assert_eq!(sanitize_string(xss, 500), "scriptalert('xss')/script");
    }
}
