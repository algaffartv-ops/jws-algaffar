# 🔒 Security Analysis & Recommendations - JWS React TV

## 📊 Executive Summary

Aplikasi JWS React TV memiliki **beberapa masalah keamanan KRITIS** yang harus segera diperbaiki sebelum production deployment.

### Risk Level: 🔴 **HIGH RISK**

| Kategori | Status | Risk Level |
|----------|--------|------------|
| **Authentication** | ⚠️ Partial | 🔴 HIGH |
| **Input Validation** | ✅ Good | 🟢 LOW |
| **Error Handling** | ⚠️ Poor | 🟠 MEDIUM |
| **Network Security** | ❌ Missing | 🔴 CRITICAL |
| **Data Protection** | ⚠️ Partial | 🟠 MEDIUM |
| **Access Control** | ⚠️ Partial | 🟠 MEDIUM |

---

## 🔴 CRITICAL ISSUES (Harus Diperbaiki Sekarang!)

### 1. **Hardcoded Authentication Token** 🔴 CRITICAL

**Lokasi:** `src-tauri/src/server.rs:7`

```rust
const DEFAULT_AUTH_TOKEN: &str = "jws-remote-2024-secure-token";
```

**Masalah:**
- Token hardcoded di source code
- Token sama untuk semua instalasi
- Siapapun bisa lihat token di GitHub
- Orang iseng bisa kontrol TV dari jarak jauh

**Dampak:**
- ⚠️ **SIAPAPUN** di jaringan lokal bisa kontrol TV
- ⚠️ Bisa ganti nama masjid, running text, dll
- ⚠️ Bisa trigger adzan terus-menerus (gangguan!)
- ⚠️ Bisa crash aplikasi dengan command malicious

**Solusi:**

```rust
// ✅ BENAR - Generate random token saat pertama kali run
use rand::Rng;
use hex::encode;

fn generate_secure_token() -> String {
    let bytes: Vec<u8> = (0..32).map(|_| rand::thread_rng().gen()).collect();
    encode(bytes) // Hasil: 64 karakter hex random
}

// Simpan ke file config atau environment
// Token berbeda untuk setiap instalasi!
```

**Atau gunakan environment variable:**

```bash
# .env file (JANGAN commit ke Git!)
JWS_REMOTE_TOKEN=a7f3b9c2d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1
```

```rust
// src-tauri/src/server.rs
let token = std::env::var("JWS_REMOTE_TOKEN")
    .unwrap_or_else(|_| generate_secure_token());
```

---

### 2. **Tidak Ada HTTPS/TLS** 🔴 CRITICAL

**Lokasi:** `src-tauri/src/server.rs:234`

```rust
let server = match Server::http("0.0.0.0:1421") {
```

**Masalah:**
- Server HTTP plain text (tidak terenkripsi)
- Token dikirim dalam clear text
- Bisa di-sniff di jaringan WiFi

**Dampak:**
- ⚠️ Token bisa dicuri dengan packet sniffer
- ⚠️ Man-in-the-middle attack mudah
- ⚠️ Data sensitif (nama masjid, alamat) bisa dibaca

**Solusi:**

**Opsi 1: Gunakan HTTPS (Recommended untuk Production)**
```rust
// Butuh certificate SSL
let server = match Server::https("0.0.0.0:1421", ssl_config) {
    // ...
}
```

**Opsi 2: Batasi akses ke localhost saja**
```rust
// Hanya bisa diakses dari TV itu sendiri
let server = match Server::http("127.0.0.1:1421") {
    // ...
}
```

**Opsi 3: Gunakan VPN untuk remote access**
- Setup VPN untuk jaringan masjid
- Remote control hanya bisa akses via VPN

---

### 3. **CORS Terlalu Permisif** 🟠 MEDIUM

**Lokasi:** `src-tauri/src/server.rs:252`

```rust
let cors_header = match Header::from_bytes(
    &b"Access-Control-Allow-Origin"[..], 
    &b"*"[..]  // ❌ SALAH - Mengizinkan semua origin!
)
```

**Masalah:**
- `Access-Control-Allow-Origin: *` = semua website bisa akses API
- Website malicious bisa kirim request ke TV

**Dampak:**
- ⚠️ Website iseng bisa kontrol TV tanpa permission
- ⚠️ CSRF (Cross-Site Request Forgery) attack

**Solusi:**

```rust
// ✅ BENAR - Batasi hanya dari origin yang sama
let cors_header = match Header::from_bytes(
    &b"Access-Control-Allow-Origin"[..],
    &b"http://localhost:1420"[..]  // Hanya dari frontend sendiri
)
```

Atau lebih baik lagi:

```rust
// Tidak perlu CORS jika hanya untuk local network
// Hapus CORS header sama sekali
```

---

### 4. **Tidak Ada Rate Limiting** 🟠 MEDIUM

**Lokasi:** `src-tauri/src/server.rs` - Tidak ada

**Masalah:**
- Tidak ada batasan jumlah request
- Bisa di-spam sampai crash
- Brute force token mudah

**Dampak:**
- ⚠️ Denial of Service (DoS) attack
- ⚠️ Brute force token (coba semua kemungkinan token)

**Solusi:**

```rust
use std::collections::HashMap;
use std::time::{Instant, Duration};

struct RateLimiter {
    requests: HashMap<String, Vec<Instant>>,
}

impl RateLimiter {
    fn is_allowed(&mut self, ip: &str) -> bool {
        let now = Instant::now();
        let one_minute_ago = now - Duration::from_secs(60);
        
        let requests = self.requests.entry(ip.to_string()).or_insert_with(Vec::new);
        
        // Hapus request lama (> 1 menit)
        requests.retain(|&time| time > one_minute_ago);
        
        // Cek apakah sudah lebih dari 10 request per menit
        if requests.len() >= 10 {
            return false;
        }
        
        requests.push(now);
        true
    }
}
```

---

## 🟠 MEDIUM ISSUES (Perlu Diperbaiki Segera)

### 5. **Banyak unwrap() di Rust** 🟠 MEDIUM

**Lokasi:** Multiple files

```rust
// ❌ SALAH - Bisa panic!
let server = Server::http("0.0.0.0:1421").unwrap();

// ❌ SALAH - Crash jika gagal
.unwrap_or_else(|_| {
    tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"text/plain"[..]).unwrap()
})
```

**Masalah:**
- `unwrap()` akan panic jika error
- Aplikasi crash tiba-tiba
- Tidak ada graceful error handling

**Dampak:**
- ⚠️ Aplikasi tidak stabil
- ⚠️ Sulit debug masalah
- ⚠️ User experience buruk

**Solusi:**

```rust
// ✅ BENAR - Handle error dengan baik
match Server::http("0.0.0.0:1421") {
    Ok(server) => {
        println!("Server started successfully");
        // Lanjutkan...
    },
    Err(e) => {
        eprintln!("Failed to start server: {}", e);
        // Log error, notify user, graceful shutdown
        return;
    }
}
```

Atau gunakan `?` operator:

```rust
fn start_server() -> Result<(), ServerError> {
    let server = Server::http("0.0.0.0:1421")?;  // Propagate error
    // ...
    Ok(())
}
```

---

### 6. **File System Permissions Terlalu Luas** 🟠 MEDIUM

**Lokasi:** `src-tauri/capabilities/default.json`

```json
{
  "identifier": "fs:scope",
  "allow": [
    "$APP_DATA/**",
    "$HOME/**",        // ❌ Terlalu luas!
    "$AUDIO/**",
    "$DOWNLOAD/**"    // ❌ Berpotensi berbahaya!
  ]
}
```

**Masalah:**
- Aplikasi bisa akses seluruh home directory
- Bisa baca file sensitif user
- Bisa tulis file sembarangan

**Dampak:**
- ⚠️ Bisa baca dokumen pribadi
- ⚠️ Bisa tulis malware ke Downloads
- ⚠️ Privasi user terancam

**Solusi:**

```json
{
  "identifier": "fs:scope",
  "allow": [
    "$APP_DATA/jws-assets/**"  // Hanya folder aplikasi sendiri!
  ]
}
```

---

### 7. **Tidak Ada Logging/Audit Trail** 🟠 MEDIUM

**Lokasi:** `src-tauri/src/server.rs`

**Masalah:**
- Tidak ada log siapa yang akses remote control
- Tidak ada log command yang dijalankan
- Sulit troubleshoot masalah
- Sulit detect attack

**Solusi:**

```rust
use chrono::Utc;

fn log_request(ip: &str, action: &str, success: bool) {
    let timestamp = Utc::now().format("%Y-%m-%d %H:%M:%S");
    let status = if success { "SUCCESS" } else { "FAILED" };
    
    eprintln!("[{}] {} - {} - {}", timestamp, ip, action, status);
    
    // Bisa juga simpan ke file log
    // fs::append_to_string("logs/access.log", ...)
}
```

---

## 🟢 LOW ISSUES (Nice to Have)

### 8. **Token Disimpan di localStorage** 🟢 LOW

**Lokasi:** `server.rs:177-179` (embedded JavaScript)

```javascript
const AUTH_TOKEN = localStorage.getItem('jws_auth_token') || prompt('Masukkan token akses:') || '';
if (AUTH_TOKEN) {
    localStorage.setItem('jws_auth_token', AUTH_TOKEN);
}
```

**Masalah:**
- localStorage tidak aman (bisa dibaca JavaScript manapun)
- XSS attack bisa curi token

**Dampak:**
- ⚠️ Token bisa dicuri jika ada XSS vulnerability
- ⚠️ Session hijacking

**Solusi:**

**Opsi 1: Gunakan sessionStorage (lebih aman)**
```javascript
// Token hilang saat browser ditutup
sessionStorage.setItem('jws_auth_token', AUTH_TOKEN);
```

**Opsi 2: Gunakan HttpOnly cookie (paling aman)**
- Token tidak bisa diakses JavaScript
- Tapi butuh backend support

---

### 9. **Tidak Ada Input Validation untuk IP Address** 🟢 LOW

**Lokasi:** `src-tauri/src/lib.rs:36-51`

```rust
async fn send_wifi_relay(ip: String, pin: u8, status: bool) -> Result<(), String> {
    let url = format!("http://{}/relay/{}/{}", ip, pin, if status { "on" } else { "off" });
    // ❌ Tidak validasi IP address!
}
```

**Masalah:**
- Bisa inject URL malicious
- SSRF (Server-Side Request Forgery) attack

**Dampak:**
- ⚠️ Bisa akses service internal yang tidak seharusnya
- ⚠️ Port scanning dari server

**Solusi:**

```rust
use std::net::IpAddr;

fn validate_ip(ip: &str) -> Result<IpAddr, String> {
    ip.parse::<IpAddr>()
        .map_err(|_| format!("Invalid IP address: {}", ip))
}

async fn send_wifi_relay(ip: String, pin: u8, status: bool) -> Result<(), String> {
    let valid_ip = validate_ip(&ip)?;
    
    // Pastikan hanya IP lokal
    match valid_ip {
        IpAddr::V4(addr) => {
            if !addr.is_private() && !addr.is_loopback() {
                return Err("Only local IP addresses allowed".to_string());
            }
        },
        _ => return Err("IPv4 only".to_string())
    }
    
    let url = format!("http://{}/relay/{}/{}", valid_ip, pin, if status { "on" } else { "off" });
    // ...
}
```

---

## ✅ Security Checklist

### Immediate (Lakukan SEKARANG!)

- [ ] **Ganti hardcoded token** dengan random token
- [ ] **Setup environment variable** untuk token
- [ ] **Batasi CORS** (jangan gunakan `*`)
- [ ] **Tambahkan rate limiting** (max 10 request/menit)
- [ ] **Hapus semua unwrap()** di production code

### Short Term (1-2 Minggu)

- [ ] **Setup logging** untuk semua request
- [ ] **Validasi IP address** untuk WiFi relay
- [ ] **Batasi filesystem permissions**
- [ ] **Tambahkan timeout** untuk semua request
- [ ] **Setup HTTPS** (jika memungkinkan)

### Long Term (1-2 Bulan)

- [ ] **Audit trail** untuk semua command
- [ ] **User authentication** (username + password)
- [ ] **IP whitelist** untuk remote access
- [ ] **Security headers** (HSTS, X-Frame-Options, dll)
- [ ] **Regular security audit**

---

## 🛡️ Security Best Practices

### 1. **Token Generation**

```rust
use rand::{Rng, crypto::CryptoRng};

fn generate_secure_token() -> String {
    let mut rng = CryptoRng::new().unwrap();
    let bytes: [u8; 32] = rng.gen();
    hex::encode(bytes)  // 64 karakter hex
}

// Contoh output: a7f3b9c2d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1
```

### 2. **Environment Variables**

```bash
# .env (JANGAN commit ke Git!)
JWS_REMOTE_TOKEN=a7f3b9c2d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1
JWS_ALLOWED_IPS=192.168.1.100,192.168.1.101
JWS_RATE_LIMIT=10
```

```rust
// Load dari .env file
use dotenv::dotenv;

fn load_config() -> Config {
    dotenv().ok();
    
    Config {
        token: std::env::var("JWS_REMOTE_TOKEN")
            .expect("JWS_REMOTE_TOKEN must be set"),
        allowed_ips: std::env::var("JWS_ALLOWED_IPS")
            .unwrap_or_default(),
        rate_limit: std::env::var("JWS_RATE_LIMIT")
            .unwrap_or("10".to_string())
            .parse()
            .unwrap_or(10),
    }
}
```

### 3. **Logging**

```rust
use log::{info, warn, error};
use chrono::Utc;

struct SecurityLogger {
    log_file: File,
}

impl SecurityLogger {
    fn log_access(&mut self, ip: &str, action: &str, success: bool, details: &str) {
        let timestamp = Utc::now().format("%Y-%m-%d %H:%M:%S");
        let status = if success { "SUCCESS" } else { "FAILED" };
        
        let log_entry = format!(
            "[{}] ACCESS - {} - {} - {} - {}\n",
            timestamp, ip, action, status, details
        );
        
        let _ = self.log_file.write_all(log_entry.as_bytes());
        
        if !success {
            warn!("Security event: {}", log_entry);
        }
    }
    
    fn log_auth_failure(&mut self, ip: &str) {
        self.log_access(ip, "AUTH", false, "Invalid token");
    }
    
    fn log_rate_limit(&mut self, ip: &str) {
        self.log_access(ip, "RATE_LIMIT", false, "Too many requests");
    }
}
```

---

## 📊 Risk Assessment Matrix

| Vulnerability | Likelihood | Impact | Risk Level | Priority |
|---------------|------------|--------|------------|----------|
| Hardcoded Token | Certain | High | 🔴 CRITICAL | P0 |
| No HTTPS | Likely | High | 🔴 CRITICAL | P0 |
| No Rate Limiting | Likely | Medium | 🟠 HIGH | P1 |
| CORS Permisif | Possible | Medium | 🟠 MEDIUM | P2 |
| unwrap() Usage | Possible | Medium | 🟠 MEDIUM | P2 |
| Wide FS Permissions | Unlikely | Medium | 🟡 LOW | P3 |
| No Logging | Certain | Low | 🟡 LOW | P3 |

---

## 🎯 Kesimpulan

### Status Keamanan Saat Ini: 🔴 **HIGH RISK**

**Jangan deploy ke production sebelum memperbaiki:**
1. ✅ Hardcoded token
2. ✅ Rate limiting
3. ✅ CORS
4. ✅ Error handling (unwrap())

### Setelah Perbaikan: 🟢 **PRODUCTION READY**

Dengan perbaikan di atas, aplikasi akan aman untuk deployment di masjid-masjid.

---

## 📚 Referensi

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Tauri Security](https://tauri.app/v1/guides/security/)
- [Rust Secure Coding Guidelines](https://doc.rust-lang.org/std/security.html)

---

*Dibuat: 28 Februari 2026*
*Status: 🔴 CRITICAL - Perlu perbaikan segera*
