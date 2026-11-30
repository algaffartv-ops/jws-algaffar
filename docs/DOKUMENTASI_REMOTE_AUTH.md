> [!NOTE]
> **Diperbarui:** token default hardcode (`jws-remote-2024-secure-token`) dan token PIN `732911` sudah **dihapus**. Token kini: env `JWS_REMOTE_TOKEN` > file `<app_data_dir>/remote_token` (dibuat otomatis, 64 hex, permission 600, tetap sama antar-restart) > generate baru. Perbandingan token constant-time. Token tidak dicetak ke stdout; lihat di Pengaturan > Jaringan/Remote. Kode contoh di bawah bersifat historis.

# Dokumentasi Remote Server Authentication

## 📋 Ringkasan

Remote server sekarang menggunakan **token-based authentication** untuk mengamankan akses ke API command. Ini mencegah siapa pun di jaringan lokal mengontrol TV tanpa izin.

---

## 🔄 Alur Kerja Authentication

### Diagram Alur

```
┌─────────────────┐
│  User Buka      │
│  Remote Dashboard│
│  (http://IP:1421)│
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  JavaScript     │
│  Cek localStorage│
│  untuk token    │
└────────┬─────────┘
         │
    ┌────┴────┐
    │ Token   │
    │ ada?    │
    └────┬────┘
         │
    ┌────┴────┐
    │         │
   YA         TIDAK
    │         │
    │         ▼
    │    ┌─────────────────┐
    │    │ Prompt User     │
    │    │ Masukkan Token  │
    │    └────────┬─────────┘
    │             │
    │             ▼
    │    ┌─────────────────┐
    │    │ Simpan ke       │
    │    │ localStorage    │
    │    └────────┬─────────┘
    │             │
    └─────────────┘
         │
         ▼
┌─────────────────┐
│  User Klik      │
│  Tombol Command │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  JavaScript     │
│  Ambil token    │
│  dari localStorage│
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Kirim Request  │
│  dengan Header: │
│  Authorization: │
│  Bearer <token> │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Server Terima  │
│  Request        │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Server Cek     │
│  Authorization  │
│  Header         │
└────────┬─────────┘
         │
    ┌────┴────┐
    │ Token   │
    │ Valid?  │
    └────┬────┘
         │
    ┌────┴────┐
    │         │
   YA         TIDAK
    │         │
    │         ▼
    │    ┌─────────────────┐
    │    │ Return 401      │
    │    │ Unauthorized    │
    │    └─────────────────┘
    │
    ▼
┌─────────────────┐
│  Proses Command │
│  & Return 200 OK│
└─────────────────┘
```

---

## 🔐 Detail Implementasi

### 1. **Server Side (Rust)**

#### Token Configuration
```rust
// Default token (dapat diubah via environment variable)
const DEFAULT_AUTH_TOKEN: &str = "jws-remote-2024-secure-token";

struct ServerConfig {
    auth_token: String,
}

impl ServerConfig {
    fn new() -> Self {
        // Prioritas: Environment variable > Default token
        let token = std::env::var("JWS_REMOTE_TOKEN")
            .unwrap_or_else(|_| DEFAULT_AUTH_TOKEN.to_string());
        Self { auth_token: token }
    }
}
```

#### Authentication Validation
```rust
fn validate_auth(request: &tiny_http::Request, config: &ServerConfig) -> bool {
    // Cari header "Authorization"
    for header in request.headers() {
        if header.field.as_str().eq_ignore_ascii_case("Authorization") {
            let value = header.value.as_str();
            // Format: "Bearer <token>"
            if value.starts_with("Bearer ") {
                let token = &value[7..]; // Ambil token setelah "Bearer "
                return token == config.auth_token; // Bandingkan dengan token server
            }
        }
    }
    false // Tidak ada token atau format salah
}
```

#### Request Processing
```rust
// Di handler /api/command
if !validate_auth(&request, &config) {
    // Return 401 Unauthorized jika token tidak valid
    return Response::from_string("{\"error\":\"Unauthorized\"}")
        .with_status_code(StatusCode(401));
}
// Lanjutkan proses command jika token valid
```

### 2. **Client Side (JavaScript di Remote HTML)**

#### Token Management
```javascript
// Ambil token dari localStorage, atau prompt user
const AUTH_TOKEN = localStorage.getItem('jws_auth_token') || 
                   prompt('Masukkan token akses:') || '';

// Simpan token ke localStorage jika ada
if (AUTH_TOKEN) {
    localStorage.setItem('jws_auth_token', AUTH_TOKEN);
}
```

#### Sending Request dengan Token
```javascript
async function sendCommand(action, payload = {}) {
    try {
        const response = await fetch('/api/command', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${AUTH_TOKEN}` // Token dikirim di header
            },
            body: JSON.stringify({ action, ...payload })
        });
        
        // Handle error jika token tidak valid
        if (response.status === 401) {
            localStorage.removeItem('jws_auth_token'); // Hapus token lama
            alert('Token tidak valid. Silakan refresh halaman dan masukkan token yang benar.');
        }
    } catch (e) {
        console.error('Network error:', e);
    }
}
```

---

## 📝 Instruksi Penggunaan

### Untuk End User (Pengguna Remote Dashboard)

#### **Pertama Kali Mengakses:**

1. **Buka Remote Dashboard**
   - Buka browser di device (HP/Tablet/PC)
   - Akses: `http://<IP-TV>:1421`
   - Contoh: `http://192.168.1.100:1421`

2. **Masukkan Token**
   - Akan muncul popup prompt: "Masukkan token akses:"
   - Masukkan token: `jws-remote-2024-secure-token`
   - Klik OK

3. **Token Tersimpan**
   - Token otomatis disimpan di localStorage browser
   - **Tidak perlu masukkan lagi** di kunjungan berikutnya
   - Token berlaku selama:
     - Browser cache tidak dihapus
     - localStorage tidak di-clear
     - Browser tidak dalam mode incognito/private

#### **Jika Token Salah atau Expired:**

1. **Hapus Token Lama**
   - Buka Developer Console (F12)
   - Jalankan: `localStorage.removeItem('jws_auth_token')`
   - Refresh halaman
   - Masukkan token yang benar

2. **Atau Clear Browser Data**
   - Settings → Clear browsing data
   - Pilih "Cookies and site data"
   - Clear data untuk situs remote dashboard

---

### Untuk Developer/Admin

#### **Mengubah Token Default:**

**Opsi 1: Environment Variable (Recommended)**
```bash
# Linux/Mac
export JWS_REMOTE_TOKEN="token-anda-yang-aman-123"
./target/release/jws-react-tv

# Windows (PowerShell)
$env:JWS_REMOTE_TOKEN="token-anda-yang-aman-123"
.\target\release\jws-react-tv.exe

# Windows (CMD)
set JWS_REMOTE_TOKEN=token-anda-yang-aman-123
target\release\jws-react-tv.exe
```

**Opsi 2: Edit Kode (Tidak Recommended untuk Production)**
```rust
// src-tauri/src/server.rs
const DEFAULT_AUTH_TOKEN: &str = "token-anda-yang-aman-123";
```

#### **Membuat Token yang Aman:**

1. **Gunakan token yang panjang dan random:**
   ```bash
   # Generate random token (Linux/Mac)
   openssl rand -hex 32
   
   # Atau gunakan online generator
   # https://www.random.org/strings/
   ```

2. **Contoh token yang baik:**
   - ✅ `a7f3b9c2d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1`
   - ✅ `jws-masjid-al-ghaffar-2024-secure-token-xyz789`
   - ❌ `123` (terlalu pendek)
   - ❌ `password` (terlalu mudah ditebak)

3. **Simpan token dengan aman:**
   - Jangan commit token ke Git
   - Gunakan environment variable atau config file
   - Berikan token hanya ke orang yang berwenang

---

## 🔒 Keamanan

### **Yang Dilindungi:**

✅ **Command API** (`/api/command`) - Semua command memerlukan token
✅ **Input Validation** - Request body dibatasi max 10KB
✅ **String Sanitization** - Karakter berbahaya difilter
✅ **Rate Limiting** - Mencegah request terlalu besar

### **Yang TIDAK Dilindungi:**

❌ **Remote Dashboard HTML** (`/`) - Masih bisa diakses tanpa token
   - Ini sengaja, karena user perlu akses ke dashboard untuk login
   - Dashboard hanya UI, tidak bisa mengirim command tanpa token

### **Rekomendasi Keamanan Tambahan:**

1. **Gunakan HTTPS** (jika memungkinkan)
   - Setup reverse proxy dengan SSL
   - Atau gunakan VPN untuk akses remote

2. **Firewall Rules**
   - Batasi akses ke port 1421 hanya dari IP tertentu
   - Atau gunakan whitelist IP di server

3. **Token Rotation**
   - Ganti token secara berkala
   - Buat sistem untuk generate token baru

4. **Rate Limiting**
   - Tambahkan rate limiting per IP
   - Mencegah brute force attack

---

## 🐛 Troubleshooting

### **Problem: Token tidak bekerja**

**Gejala:**
- Selalu muncul popup "Masukkan token akses"
- Command selalu return 401 Unauthorized

**Solusi:**
1. Pastikan token yang dimasukkan sama dengan token di server
2. Cek environment variable: `echo $JWS_REMOTE_TOKEN`
3. Clear localStorage dan coba lagi
4. Cek browser console untuk error

### **Problem: Token hilang setelah refresh**

**Gejala:**
- Token hilang setiap kali refresh browser

**Kemungkinan Penyebab:**
- Browser dalam mode incognito/private
- Browser setting yang auto-clear localStorage
- Extension browser yang clear data

**Solusi:**
- Gunakan browser normal (bukan incognito)
- Nonaktifkan extension yang clear data
- Cek browser privacy settings

### **Problem: Tidak bisa akses remote dashboard**

**Gejala:**
- Tidak bisa buka `http://IP:1421`

**Kemungkinan Penyebab:**
- Server tidak running
- Port 1421 diblokir firewall
- IP address salah

**Solusi:**
1. Cek apakah aplikasi TV running
2. Cek log aplikasi untuk error
3. Test dengan: `curl http://localhost:1421` (dari device TV)
4. Cek firewall rules

---

## 📊 Contoh Request/Response

### **Request yang Valid:**

```http
POST /api/command HTTP/1.1
Host: 192.168.1.100:1421
Content-Type: application/json
Authorization: Bearer jws-remote-2024-secure-token

{
  "action": "test_adzan",
  "payload": {}
}
```

**Response:**
```json
{
  "status": "ok"
}
```

### **Request Tanpa Token:**

```http
POST /api/command HTTP/1.1
Host: 192.168.1.100:1421
Content-Type: application/json

{
  "action": "test_adzan"
}
```

**Response:**
```json
{
  "error": "Unauthorized"
}
```
**Status Code:** `401 Unauthorized`

### **Request dengan Token Salah:**

```http
POST /api/command HTTP/1.1
Host: 192.168.1.100:1421
Content-Type: application/json
Authorization: Bearer wrong-token

{
  "action": "test_adzan"
}
```

**Response:**
```json
{
  "error": "Unauthorized"
}
```
**Status Code:** `401 Unauthorized`

---

## 📚 Referensi

- **File Implementasi:**
  - Server: `src-tauri/src/server.rs`
  - Remote HTML: Embedded di `server.rs` (const REMOTE_HTML)

- **Related Documentation:**
  - `CHANGELOG_PERBAIKAN.md` - Detail perubahan
  - `ANALISIS_APLIKASI.md` - Analisis keamanan

---

*Dokumentasi ini dibuat untuk membantu memahami sistem authentication remote server*
