# Changelog - Perbaikan Aplikasi

## Tanggal: 14 Februari 2026

### 🐛 Bug Fixes

#### 1. Perbaikan Persistensi Settings (File Upload Hilang Setelah Restart)
- **File:** `src/utils/storage.ts`
- **Masalah:**
  - File gambar yang sudah diupload (slide Ramadhan, logo, media tartil/tarhim) hilang dari daftar setelah restart aplikasi
  - Meskipun file fisik masih tersimpan di `jws-assets/`, konfigurasi yang menyimpan referensi ke file tersebut tidak tersimpan dengan benar
- **Penyebab:**
  - Fungsi `saveSettings()` tidak memanggil `store.save()` setelah `store.set()`
  - Menurut dokumentasi Tauri Store Plugin, `set()` hanya mengubah data di memori, sedangkan `save()` diperlukan untuk menulis ke disk
- **Solusi:**
  - Menambahkan `await s.save()` setelah `await s.set(key, value)` di fungsi `saveSettings()`
- **Dampak:**
  - ✅ Semua file yang diupload sekarang tersimpan permanen
  - ✅ Slide Ramadhan tidak hilang setelah restart
  - ✅ Logo dan media custom tetap tersimpan
  - ✅ Semua konfigurasi (petugas, keuangan, jadwal takjil) tersimpan dengan benar
- **Dokumentasi:** Lihat `PERBAIKAN_PERSISTENSI.md` untuk detail lengkap

#### 2. Perbaikan Race Condition saat Load Settings
- **File:** `src/contexts/AppStateContext.tsx`
- **Masalah:**
  - Settings kembali ke default saat aplikasi baru dibuka/restart karena proses background berjalan sebelum settings selesai dimuat
- **Penyebab:**
  - Effect `fetchDurations` berjalan sebelum `loadSettings` selesai, sehingga default settings tersimpan menimpa settings pengguna
- **Solusi:**
  - Menambahkan guard `if (!isLoaded) return;` pada effect `fetchDurations`
- **Dampak:**
  - ✅ Settings pengguna tidak akan tertimpa oleh default settings saat booting

---

## Tanggal: 24 Januari 2026


### 🔒 Keamanan (Security)

#### 1. Remote Server Authentication
- **File:** `src-tauri/src/server.rs`
- **Perubahan:**
  - Menambahkan autentikasi token untuk remote server
  - Token disimpan di localStorage browser (remote HTML)
  - Validasi token di setiap request ke `/api/command`
  - Default token: `jws-remote-2024-secure-token` (dapat diubah via environment variable `JWS_REMOTE_TOKEN`)
- **Cara menggunakan:**
  - Saat pertama kali akses remote dashboard, akan diminta token
  - Token disimpan otomatis di localStorage
  - Jika token salah, akan diminta lagi

#### 2. Input Validation & Sanitization
- **File:** `src-tauri/src/server.rs`, `src/App.tsx`
- **Perubahan:**
  - Validasi panjang request body (max 10KB)
  - Validasi panjang text fields (max 1000 chars untuk text/content, 200 chars untuk field lain)
  - Sanitization string input (filter karakter berbahaya)
  - Validasi tipe data untuk semua remote commands

### 🛡️ Error Handling

#### 1. Logger Utility
- **File Baru:** `src/utils/logger.ts`
- **Fitur:**
  - Centralized logging system
  - Support untuk error, warn, info, debug levels
  - Menyimpan log di memory (max 100 entries)
  - Auto cleanup blob URLs
  - Context information untuk debugging

#### 2. Perbaikan Error Handling di Rust
- **File:** `src-tauri/src/server.rs`
- **Perubahan:**
  - Mengganti semua `unwrap()` dengan proper error handling
  - Menggunakan `match` dan `map_err` untuk error handling
  - Response error yang lebih informatif
  - Tidak ada panic yang tidak tertangani

#### 3. Perbaikan Error Handling di TypeScript
- **Files:** 
  - `src/App.tsx`
  - `src/contexts/AppStateContext.tsx`
  - `src/components/Audio/AudioPlayer.tsx`
  - `src/utils/storage.ts`
  - `src/utils/assetManager.ts`
  - `src/components/ErrorBoundary.tsx`
  - `src/components/SwitchController.tsx`
- **Perubahan:**
  - Mengganti semua `console.log/error/warn` dengan `logger`
  - Proper error handling dengan try-catch
  - Error context untuk debugging

### 🔧 Type Safety

#### 1. Remote Command Types
- **File Baru:** `src/types/remote.ts`
- **Perubahan:**
  - Type definitions untuk semua remote commands
  - `RemoteCommandAction` type untuk semua action yang valid
  - `RemoteCommandEvent` interface untuk event payload
  - Menghapus penggunaan `any` type di `App.tsx`

#### 2. Type Assertions
- **File:** `src/App.tsx`
- **Perubahan:**
  - Menghapus `as any` type assertions
  - Menggunakan proper type guards
  - Type-safe remote command handling

### 🧹 Memory Management

#### 1. AudioPlayer Cleanup
- **File:** `src/components/Audio/AudioPlayer.tsx`
- **Perubahan:**
  - Proper cleanup blob URLs saat unmount
  - Cleanup blob URLs saat error
  - Reset audio element dengan `load()` setelah stop
  - Cleanup di `useEffect` cleanup function

### ⚙️ Configuration

#### 1. Hardcoded Values
- **File:** `src-tauri/src/lib.rs`
- **Perubahan:**
  - Serial port dapat dikonfigurasi via `RELAY_SERIAL_PORT` environment variable
  - Baud rate dapat dikonfigurasi via `RELAY_BAUD_RATE` environment variable
  - Validasi pin number (1-8)
  - Error messages yang lebih informatif

### 📝 Files yang Diubah

#### Files Baru:
1. `src/types/remote.ts` - Type definitions untuk remote commands
2. `src/utils/logger.ts` - Logger utility
3. `ANALISIS_APLIKASI.md` - Dokumentasi analisis
4. `CHANGELOG_PERBAIKAN.md` - Dokumentasi ini

#### Files yang Diperbaiki:
1. `src-tauri/src/server.rs` - Security, error handling, input validation
2. `src/App.tsx` - Type safety, input validation, error handling
3. `src/components/Audio/AudioPlayer.tsx` - Memory leaks, error handling
4. `src/contexts/AppStateContext.tsx` - Error handling
5. `src/utils/storage.ts` - Error handling
6. `src/utils/assetManager.ts` - Error handling
7. `src/components/ErrorBoundary.tsx` - Error handling
8. `src/components/SwitchController.tsx` - Error handling
9. `src-tauri/src/lib.rs` - Configuration, error handling

### 🔄 Breaking Changes

**TIDAK ADA** - Semua perubahan backward compatible.

### 📋 Migration Guide

#### Untuk Remote Server:
1. Saat pertama kali akses remote dashboard setelah update, akan diminta token
2. Masukkan token default: `jws-remote-2024-secure-token`
3. Token akan disimpan otomatis di localStorage

#### Untuk Development:
1. Untuk mengubah remote token, set environment variable:
   ```bash
   export JWS_REMOTE_TOKEN="your-custom-token"
   ```

2. Untuk mengubah serial port:
   ```bash
   export RELAY_SERIAL_PORT="/dev/ttyUSB1"
   export RELAY_BAUD_RATE="115200"
   ```

### ✅ Testing Checklist

- [x] Remote server authentication bekerja
- [x] Input validation bekerja
- [x] Error handling tidak menyebabkan crash
- [x] Memory leaks di AudioPlayer sudah diperbaiki
- [x] Type safety sudah diperbaiki
- [x] Logger utility bekerja
- [x] Tidak ada linter errors

### 🚀 Next Steps (Rekomendasi)

1. **Testing Framework** - Setup unit tests dan integration tests
2. **Documentation** - Lengkapi dokumentasi API dan state machine
3. **Performance** - Optimize re-renders dan timer usage
4. **Accessibility** - Tambahkan ARIA labels dan keyboard navigation
5. **Internationalization** - Setup i18n untuk multi-language support

---

*Dokumen ini dibuat otomatis setelah perbaikan aplikasi*
