//! Security utilities for JWS React TV
//! 
//! This module provides:
//! - Secure token generation
//! - Rate limiting
//! - Security logging/audit trail

use chrono::Utc;
use hex::encode;
use rand::Rng;
use std::collections::HashMap;
use std::fs::{File, OpenOptions};
use std::io::Write;
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// Generate a cryptographically secure random token
/// Returns a 64-character hexadecimal string
pub fn generate_secure_token() -> String {
    let mut rng = rand::thread_rng();
    let bytes: Vec<u8> = (0..32).map(|_| rng.gen()).collect();
    encode(bytes)
}

/// Rate limiter to prevent DoS attacks
/// Limits requests per IP address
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
        let mut requests = self.requests.lock().unwrap();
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

        let ip_requests = requests.entry(ip.to_string()).or_insert_with(Vec::new);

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
        let requests = self.requests.lock().unwrap();
        if let Some(ip_requests) = requests.get(ip) {
            self.max_requests.saturating_sub(ip_requests.len())
        } else {
            self.max_requests
        }
    }

    /// Reset rate limit for a specific IP
    #[allow(dead_code)]
    pub fn reset_ip(&self, ip: &str) {
        let mut requests = self.requests.lock().unwrap();
        requests.remove(ip);
    }

    /// Clear all rate limit data
    #[allow(dead_code)]
    pub fn clear(&self) {
        let mut requests = self.requests.lock().unwrap();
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

/// Security logger for audit trail
pub struct SecurityLogger {
    log_file: Option<File>,
    console_output: bool,
}

impl SecurityLogger {
    /// Create a new security logger
    /// 
    /// # Arguments
    /// * `log_path` - Path to the log file (optional)
    /// * `console_output` - Whether to also output to console
    pub fn new<P: AsRef<Path>>(log_path: Option<P>, console_output: bool) -> Self {
        let log_file = log_path.and_then(|path| {
            OpenOptions::new()
                .create(true)
                .append(true)
                .open(path)
                .ok()
        });

        Self {
            log_file,
            console_output,
        }
    }

    /// Log a security event
    pub fn log(&mut self, event: SecurityEvent) {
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

        // Write to file if available
        if let Some(ref mut file) = self.log_file {
            let _ = file.write_all(log_line.as_bytes());
            let _ = file.flush();
        }

        // Write to console if enabled
        if self.console_output {
            if self.log_file.is_some() {
                print!("{}", log_line);
            } else {
                eprintln!("{}", log_line);
            }
        }
    }

    /// Convenience method for logging access
    pub fn log_access(&mut self, ip: &str, action: &str, success: bool, details: &str) {
        self.log(SecurityEvent::Access {
            ip: ip.to_string(),
            action: action.to_string(),
            success,
            details: details.to_string(),
        });
    }

    /// Convenience method for logging auth failures
    pub fn log_auth_failure(&mut self, ip: &str, reason: &str) {
        self.log(SecurityEvent::Authentication {
            ip: ip.to_string(),
            success: false,
            reason: reason.to_string(),
        });
    }

    /// Convenience method for logging auth success
    pub fn log_auth_success(&mut self, ip: &str) {
        self.log(SecurityEvent::Authentication {
            ip: ip.to_string(),
            success: true,
            reason: "Valid token".to_string(),
        });
    }

    /// Convenience method for logging rate limit
    pub fn log_rate_limit(&mut self, ip: &str, action: &str) {
        self.log(SecurityEvent::RateLimit {
            ip: ip.to_string(),
            action: action.to_string(),
        });
    }

    /// Convenience method for logging validation errors
    pub fn log_validation_error(&mut self, ip: &str, field: &str, reason: &str) {
        self.log(SecurityEvent::ValidationError {
            ip: ip.to_string(),
            field: field.to_string(),
            reason: reason.to_string(),
        });
    }

    /// Convenience method for logging system events
    pub fn log_system(&mut self, event: &str, details: &str) {
        self.log(SecurityEvent::System {
            event: event.to_string(),
            details: details.to_string(),
        });
    }
}

impl Default for SecurityLogger {
    fn default() -> Self {
        // Default: log to console only
        Self::new(None::<String>, true)
    }
}

/// Validate IPv4 address
/// Returns Ok(IpAddr) if valid, Err(String) if invalid
#[allow(dead_code)]
pub fn validate_ip(ip: &str) -> Result<std::net::IpAddr, String> {
    ip.parse::<std::net::IpAddr>()
        .map_err(|_| format!("Invalid IP address format: {}", ip))
}

/// Check if IP is a local/private address (allowed for WiFi relay)
#[allow(dead_code)]
pub fn is_local_ip(ip: &std::net::IpAddr) -> bool {
    match ip {
        std::net::IpAddr::V4(addr) => {
            addr.is_private() || addr.is_loopback() || addr.is_link_local()
        }
        std::net::IpAddr::V6(addr) => {
            addr.is_loopback() || addr.is_unique_local()
        }
    }
}

/// Validate IP for WiFi relay (must be local/private)
#[allow(dead_code)]
pub fn validate_wifi_relay_ip(ip: &str) -> Result<std::net::IpAddr, String> {
    let parsed_ip = validate_ip(ip)?;

    if !is_local_ip(&parsed_ip) {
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

        // Token should be 64 characters (32 bytes hex encoded)
        assert_eq!(token1.len(), 64);
        assert_eq!(token2.len(), 64);

        // Tokens should be unique
        assert_ne!(token1, token2);

        // Should be valid hex
        assert!(hex::decode(&token1).is_ok());
    }

    #[test]
    fn test_rate_limiter() {
        let limiter = RateLimiter::new(3, 60); // 3 requests per minute
        
        let ip = "192.168.1.100";
        
        // First 3 requests should be allowed
        assert!(limiter.is_allowed(ip));
        assert!(limiter.is_allowed(ip));
        assert!(limiter.is_allowed(ip));
        
        // 4th request should be denied
        assert!(!limiter.is_allowed(ip));
        
        // Different IP should still be allowed
        assert!(limiter.is_allowed("192.168.1.101"));
    }

    #[test]
    fn test_ip_validation() {
        // Valid IPs
        assert!(validate_ip("192.168.1.1").is_ok());
        assert!(validate_ip("127.0.0.1").is_ok());
        assert!(validate_ip("10.0.0.1").is_ok());
        
        // Invalid IPs
        assert!(validate_ip("999.999.999.999").is_err());
        assert!(validate_ip("not-an-ip").is_err());
    }

    #[test]
    fn test_wifi_relay_ip_validation() {
        // Local IPs should be allowed
        assert!(validate_wifi_relay_ip("192.168.1.1").is_ok());
        assert!(validate_wifi_relay_ip("127.0.0.1").is_ok());
        assert!(validate_wifi_relay_ip("10.0.0.1").is_ok());
        
        // Public IPs should be denied
        assert!(validate_wifi_relay_ip("8.8.8.8").is_err());
        assert!(validate_wifi_relay_ip("1.1.1.1").is_err());
    }

    #[test]
    fn test_sanitize_string_preserves_indonesian_punctuation_and_urls() {
        let input = "Sholat Jum'at di Jl. A. Yani RT 01/02 (+62) https://youtube.com/watch?v=abc&t=1";
        let sanitized = sanitize_string(input, 500);
        assert_eq!(sanitized, input);

        // Angle brackets / script tags should be stripped
        let xss = "<script>alert('xss')</script>";
        assert_eq!(sanitize_string(xss, 500), "scriptalert('xss')/script");
    }
}
