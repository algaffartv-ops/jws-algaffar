# 🕌 JWS TV Al-Gaffar
### Sistem Informasi Masjid Digital & Jadwal Waktu Sholat Smart TV

[![Build Status](https://github.com/Rusdinsjs/jws-tv-al-gaffar/actions/workflows/build.yml/badge.svg)](https://github.com/Rusdinsjs/jws-tv-al-gaffar/actions)
[![Version](https://img.shields.io/badge/version-0.1.24-blue.svg)](https://github.com/Rusdinsjs/jws-tv-al-gaffar/releases)

**JWS TV Al-Gaffar** adalah solusi *all-in-one* untuk manajemen informasi visual di masjid. Bukan sekadar menampilkan jadwal sholat, aplikasi ini mengintegrasikan audio otomatis, manajemen keuangan, hingga kontrol perangkat keras (Relay) dan CCTV dalam satu ekosistem yang ringan dan aman.

---

## ✨ Fitur Unggulan

*   **Jadwal Sholat Akurat**: Mendukung perhitungan otomatis berdasarkan lokasi dengan state machine yang cerdas.
*   **Otomasi Perangkat (Relay)**: Menyalakan pengeras suara otomatis sebelum adzan dan mematikannya setelah sholat (mendukung tipe Serial & WiFi).
*   **Integrasi CCTV & Live Streaming**: Menampilkan kamera pengawas atau siaran langsung Makkah/Madinah dari YouTube secara otomatis di waktu-waktu tertentu.
*   **Manajemen Keuangan**: Laporan infaq rutin, laporan Jum'at, dan integrasi otomatis dengan Google Sheets.
*   **Mode Khusus**:
    *   **Mode Jum'at**: Informasi Khotib, Imam, dan Muadzin.
    *   **Mode Ramadhan**: Jadwal Tarawih, Takjil, dan laporan kas Ramadhan.
    *   **Mode Hari Raya**: Slideshow Idul Fitri & Idul Adha serta panitia Qurban.
*   **Remote Control & Keamanan**: Panel kontrol berbasis web yang diamankan dengan token dan Rate Limiting untuk mencegah akses tidak sah.

---

## 🖥️ Persyaratan Sistem

*   **Perangkat**: Mini PC (Intel NUC, Beelink, dll), Stick PC, atau TV Box berbasis Android.
*   **OS**: Windows 10/11, Linux (Debian/Ubuntu), atau Android.
*   **Hardware Tambahan**: Board Relay (untuk kontrol speaker), IP Camera (ONVIF/MJPEG).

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
