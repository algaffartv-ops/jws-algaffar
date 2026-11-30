# 🕌 JWS Al-Gaffar (Desktop Edition)
### Sistem Informasi Masjid Digital & Jadwal Waktu Sholat Desktop (Linux, Windows & macOS)

[![Build Status](https://github.com/Rusdinsjs/jws-tv-al-gaffar/actions/workflows/build.yml/badge.svg)](https://github.com/Rusdinsjs/jws-tv-al-gaffar/actions)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/Rusdinsjs/jws-tv-al-gaffar/releases)

**JWS Al-Gaffar (Desktop Edition)** adalah solusi *all-in-one* berbasis **Tauri v2 (Rust) + React 19 + TypeScript** yang dikhususkan untuk **Komputer / Mini PC / Stick PC (Linux, Windows, dan macOS)**. Aplikasi ini mengintegrasikan jadwal sholat akurat, audio otomatis (`rodio`), manajemen keuangan, kontrol perangkat keras (Relay USB Serial & WiFi), CCTV, hingga remote control smartphone dalam satu ekosistem yang ringan dan aman.

> **Catatan Pemisahan Platform**:
> - **`jws-algaffar` (Repositori ini)**: Khusus **Desktop PC (Linux, Windows, macOS)**.
> - **`alGaffar_tv`**: Versi **Native Android TV / STB** (Kotlin 2.0 + Jetpack Compose for TV + Media3 ExoPlayer).

---

## ✨ Fitur Unggulan

*   **Jadwal Sholat Akurat**: Mendukung perhitungan otomatis berdasarkan lokasi dengan 30-state machine deterministik (termasuk Do'a Ba'da Adzan, Ceramah Tarawih, & Past-Prayer-Time Recovery).
*   **Otomasi Perangkat (Relay 8 Channel)**: Menyalakan pengeras suara/lampu/AC otomatis berdasarkan waktu sholat atau transisi state (mendukung **USB Serial** & **WiFi HTTP Relay**).
*   **Integrasi CCTV & Live Streaming**: Menampilkan kamera pengawas atau siaran langsung Makkah/Madinah dari YouTube secara otomatis di waktu-waktu tertentu.
*   **Manajemen Keuangan**: Laporan infaq rutin, laporan Jum'at, Ramadhan (termasuk import Ta'jil Excel `.xlsx`), dan integrasi otomatis dengan Google Sheets.
*   **Mode Khusus**:
    *   **Mode Jum'at**: Informasi Khotib, Imam, Muadzin, dan kas Jum'at.
    *   **Mode Ramadhan**: Jadwal Tarawih, Ceramah Tarawih, Ta'jil, Sirine, dan laporan kas Ramadhan.
    *   **Mode Hari Raya**: Slideshow Idul Fitri & Idul Adha serta panitia Qurban.
*   **Remote Control & Keamanan**: Panel kontrol PWA berbasis web (port `1421`) yang diamankan dengan Bearer Token dan Rate Limiting, serta proteksi PIN multi-role.

---

## 🖥️ Persyaratan Sistem

*   **Perangkat**: Mini PC (Intel NUC, Beelink, dll), Stick PC, Laptop, atau Desktop PC.
*   **OS**: **Linux** (Debian/Ubuntu/Fedora), **Windows 10/11**, atau **macOS**.
*   **Hardware Tambahan (Opsional)**: Board Relay (USB Serial / WiFi), IP Camera (ONVIF/MJPEG).

---

## 🚀 Jalankan Secara Lokal (Development)

Jika Anda ingin mengembangkan aplikasi ini, pastikan [Rust](https://www.rust-lang.org/) dan [Bun](https://bun.sh/) sudah terinstall.

```bash
# 1. Clone repositori
git clone https://github.com/Rusdinsjs/jws-tv-al-gaffar.git

# 2. Install dependensi
bun install

# 3. Jalankan mode pengembangan
bun run tauri dev
```

---

## 📦 Download Installer

Anda dapat mendownload versi terbaru aplikasi yang sudah siap pakai di halaman **[Releases](https://github.com/Rusdinsjs/jws-tv-al-gaffar/releases)**.

---

## 🛡️ Keamanan & Privasi

Aplikasi ini dilengkapi dengan **Content Security Policy (CSP)** yang ketat dan sistem autentikasi token untuk akses remote, memastikan data masjid Anda aman dari gangguan luar.

## 📄 Lisensi

Copyright © 2026 Al-Gaffar Tech. All Rights Reserved.
