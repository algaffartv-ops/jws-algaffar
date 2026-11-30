//! HTTP middleware for authentication and authorization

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

/// Validate authentication token from request
pub fn validate_auth(request: &tiny_http::Request, expected_token: &str) -> bool {
    for header in request.headers() {
        // Check for Authorization header (case-insensitive check)
        if header.field.equiv("Authorization") {
            let value = header.value.as_str();
            if let Some(token) = value.strip_prefix("Bearer ") {
                return is_valid_bearer_token(token.trim(), expected_token);
            }
        }
    }
    false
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
    }
}
