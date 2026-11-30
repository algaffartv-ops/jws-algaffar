# Panduan Menaikkan Versi & Rilis Update OTA (`algaffartv-ops/releases`)

Dokumen ini berisi langkah praktis menaikkan versi dan merilis pembaruan **OTA Online** untuk kedua aplikasi yang berbagi 1 repositori rilis (`https://github.com/algaffartv-ops/releases`):

| Aplikasi | Manifest di Branch `main` | Format Tag Release | Mekanisme Verifikasi |
|---|---|---|---|
| **JWS Al-Gaffar Desktop** (`jws-algaffar`, Tauri v2) | `desktop-latest.json` | `desktop-vX.Y.Z` (mis. `desktop-v1.0.1`) | Signature **Minisign** (`.sig`) + `pubkey` |
| **Al-Gaffar TV Android** (`alGaffar_tv`, Kotlin) | `ota-manifest.json` | `vX.Y.Z-stb` (mis. `v2.2.4-stb`) | Checksum **SHA-256** + `versionCode` |

---

## Bagian 1: Menaikkan Versi & Rilis OTA — JWS Al-Gaffar Desktop (`jws-algaffar`)

### Langkah 1 — Naikkan Nomor Versi di 3 File
Ubah nomor versi (contoh dari `1.0.0` menjadi `1.0.1`) secara seragam pada:
1. `package.json` → `"version": "1.0.1"`
2. `src-tauri/Cargo.toml` → `version = "1.0.1"`
3. `src-tauri/tauri.conf.json` → `"version": "1.0.1"`

> **Wajib SemVer:** Nomor versi baru harus lebih tinggi dari versi terpasang (mis. `1.0.0` → `1.0.1` atau `1.1.0`) agar `tauri-plugin-updater` mendeteksi pembaruan.

### Langkah 2 — Build & Sign Installer (Pilih Opsi A atau Opsi B)

#### Opsi A: Build Lokal di Windows (PowerShell)
```powershell
cd D:\Ngoding\jws-algaffar

# Muat private key & password signing (jangan pernah commit file .key ke Git!)
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content "$env:USERPROFILE\.tauri\jws-algaffar.key" -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = "<PASSWORD_KEY_ANDA>"

# Build installer + otomatis tanda tangani (.sig)
npm run tauri build
```
Output yang dihasilkan di `src-tauri\target\release\bundle\nsis\`:
- `JWS Al-Gaffar_1.0.1_x64-setup.exe`
- `JWS Al-Gaffar_1.0.1_x64-setup.exe.sig`

*(Jika file `.sig` belum terbuat otomatis, buat manual dalam 1 detik dengan:)*
```powershell
$env:TAURI_SIGNING_PRIVATE_KEY_PATH = "$env:USERPROFILE\.tauri\jws-algaffar.key"
npx tauri signer sign "src-tauri\target\release\bundle\nsis\JWS Al-Gaffar_1.0.1_x64-setup.exe"
```

#### Opsi B: Build Lintas OS via GitHub Actions (Windows + Linux + macOS)
1. Pastikan GitHub Secrets di repo source code `jws-algaffar` sudah terisi:
   - `TAURI_SIGNING_PRIVATE_KEY`
   - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
2. Commit kenaikan versi lalu push tag:
   ```powershell
   git add package.json src-tauri/Cargo.toml src-tauri/tauri.conf.json
   git commit -m "chore: bump version to v1.0.1"
   git tag desktop-v1.0.1
   git push origin main --tags
   ```
3. Unduh artefak installer (`.exe`, `.AppImage`, `.app.tar.gz`) dan `latest.json` dari draft release hasil GitHub Actions.

### Langkah 3 — Unggah Installer ke GitHub Releases (`algaffartv-ops/releases`)
1. Buka: `https://github.com/algaffartv-ops/releases/releases/new`
2. **Choose a tag:** ketik `desktop-v1.0.1` → **Create new tag**.
3. **Release title:** `JWS Al-Gaffar Desktop v1.0.1`.
4. **Attach binaries:** *drag & drop* file `JWS Al-Gaffar_1.0.1_x64-setup.exe` (serta `.AppImage` / `.app.tar.gz` jika ada).
5. Klik **Publish release**.
6. Klik kanan link file `.exe` yang baru terbit → **Copy link address**.

### Langkah 4 — Perbarui `desktop-latest.json` di Branch `main`
1. Salin isi file `.sig` ke clipboard:
   ```powershell
   Get-Content "D:\Ngoding\jws-algaffar\src-tauri\target\release\bundle\nsis\JWS Al-Gaffar_1.0.1_x64-setup.exe.sig" -Raw | Set-Clipboard
   ```
2. Buka `https://github.com/algaffartv-ops/releases/blob/main/desktop-latest.json` → klik ikon **Edit (pensil)**.
3. Perbarui `"version"`, `"notes"`, `"pub_date"` (format UTC ISO-8601), `"signature"`, dan `"url"`:
   ```json
   {
     "version": "1.0.1",
     "notes": "Ringkasan perbaikan pada v1.0.1.",
     "pub_date": "2026-12-01T08:00:00Z",
     "platforms": {
       "windows-x86_64": {
         "signature": "<TEMPEL_ISI_FILE_.exe.sig>",
         "url": "https://github.com/algaffartv-ops/releases/releases/download/desktop-v1.0.1/JWS.Al-Gaffar_1.0.1_x64-setup.exe"
       }
     }
   }
   ```
4. Klik **Commit changes** ke branch `main`.

### Langkah 5 — Verifikasi OTA Desktop
Jalankan skrip verifikasi di PowerShell:
```powershell
$m = (Invoke-WebRequest "https://raw.githubusercontent.com/algaffartv-ops/releases/main/desktop-latest.json" -UseBasicParsing).Content | ConvertFrom-Json
Write-Host "Version: $($m.version)"
$m.platforms.PSObject.Properties | ForEach-Object {
    try {
        $r = Invoke-WebRequest $_.Value.url -Method Head -UseBasicParsing
        Write-Host "[OK HTTP $($r.StatusCode) | $([math]::Round([double]$r.Headers['Content-Length']/1MB,2)) MB | sig=$($_.Value.signature.Length) chars] $($_.Name)"
    } catch {
        Write-Host "[ERROR] $($_.Name) -> $($_.Value.url)"
    }
}
```
Pastikan status **`[OK HTTP 200]`** dan **`sig > 0 chars`**, lalu uji di aplikasi: **Pengaturan → Backup & Update → Cek Pembaruan Online**.

---

## Bagian 2: Menaikkan Versi & Rilis OTA — Al-Gaffar TV Android (`alGaffar_tv`)

### Langkah 1 — Naikkan `versionCode` & `versionName`
Edit `D:\Ngoding\alGaffar_tv\app\build.gradle.kts`:
- `versionCode` **wajib naik** (contoh: `6` → `7`).
- `versionName` naik (contoh: `"2.2.3-stb"` → `"2.2.4-stb"`).

### Langkah 2 — Build APK Release (Keystore yang Sama) & Hitung SHA-256
```powershell
cd D:\Ngoding\alGaffar_tv
.\gradlew assembleRelease

# Hitung SHA-256 (64 karakter hex)
(Get-FileHash "app\build\outputs\apk\release\alGaffar-tv-jws.apk" -Algorithm SHA256).Hash.ToLower()
```

### Langkah 3 — Publish APK & Update `ota-manifest.json`
1. Buat Release baru di `https://github.com/algaffartv-ops/releases/releases/new` dengan tag **`v2.2.4-stb`** dan lampirkan `alGaffar-tv-jws.apk`.
2. Edit **`ota-manifest.json`** di branch `main`:
   ```json
   {
     "versionCode": 7,
     "versionName": "2.2.4-stb",
     "changelog": "Ringkasan perbaikan versi 2.2.4-stb.",
     "apkUrl": "https://github.com/algaffartv-ops/releases/releases/download/v2.2.4-stb/alGaffar-tv-jws.apk",
     "sha256": "<HASIL_SHA256_64_KARAKTER>",
     "minAndroidSdk": 26
   }
   ```
3. Commit ke branch `main`, lalu uji dari TV/STB: **Pengaturan → Sistem → Cek Pembaruan Online (OTA)**.

---

## Checklist Penting Keamanan
- **Jangan pernah** mengubah atau kehilangan `C:\Users\aryan\.tauri\jws-algaffar.key` (untuk Desktop) dan file keystore `.jks` (untuk Android). Simpan cadangan aman secara offline.
- **Jangan pernah** meng-commit file `.key`, `.jks`, atau `keystore.properties` ke repositori Git.
- Pastikan **`url` di manifest 100% cocok** dengan link download di GitHub Releases (GitHub otomatis mengganti spasi nama file menjadi tanda titik `.`).
