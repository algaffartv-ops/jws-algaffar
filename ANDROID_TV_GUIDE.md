# Panduan Build Android TV - alGaffar (JWS React TV)

Dokumen ini berisi informasi mengenai konfigurasi dan cara melakukan build aplikasi alGaffar khusus untuk perangkat Android TV.

## 1. Optimasi Android TV
Aplikasi telah dioptimasi untuk pengalaman TV yang premium:
- **Android TV Banner**: Menggunakan banner khusus (320x180 px) dengan desain masjid premium agar tampil elegan di Home Screen/Launcher Android TV.
- **Hardware Compatibility**: Konfigurasi `AndroidManifest.xml` telah disesuaikan dengan menonaktifkan kewajiban layar sentuh (`android.hardware.touchscreen` = false) agar aplikasi kompatibel dengan semua Android TV.
- **Spatial Navigation**: Sistem navigasi menggunakan Remote DPAD sudah terintegrasi (Fokus visual dan perpindahan antar elemen).

## 2. Informasi Penandatanganan (Signing)
Untuk versi Production, aplikasi telah ditandatangani (signed) menggunakan keystore internal.

| Atribut | Nilai |
| --- | --- |
| **Lokasi Keystore** | `src-tauri/gen/android/app/release.keystore` |
| **Alias** | `algaffar` |
| **Password Keystore** | `algaffar123` |
| **Password Key** | `algaffar123` |

> [!IMPORTANT]
> Jangan menghapus file `release.keystore`. Jika file ini hilang, Anda tidak akan bisa melakukan update aplikasi yang sudah terinstal sebelumnya tanpa harus menghapus versi lamanya terlebih dahulu.

## 3. Lokasi Hasil Build (Artifacts)
Setiap kali build berhasil, file APK/AAB akan tersedia di:

- **Production APK (Signed)**:  
  - Folder Release: `release/jws-algaffar-tv.apk`
  - Folder Gradle: `src-tauri/gen/android/app/build/outputs/apk/universal/release/jws-algaffar-tv.apk`
- **Debug APK (Auto-signed)**:  
  `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`
- **App Bundle (AAB)**:  
  `src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`

## 4. Cara Melakukan Build Ulang
Gunakan script bash yang telah disediakan di root directory:

### Build Versi Debug (Untuk Testing)
```bash
bash build-android.sh
```

### Build Versi Production (Signed)
```bash
bash build-android-release.sh
```

## 5. Fitur Remote TV
- **Navigasi**: Gunakan tombol Arah (Up/Down/Left/Right) pada remote.
- **Pilih/Klik**: Gunakan tombol OK/Enter.
- **Buka Pengaturan**: Gunakan kombinasi remote `Atas, Atas, Bawah, Bawah, Enter` saat berada di layar utama.
- **Kembali/Tutup**: Gunakan tombol Back/Escape.

## 6. Mode Kiosk (Eksklusif Display Masjid)
Aplikasi alGaffar telah dilengkapi fitur Kiosk Mode (Home Launcher, Auto-Boot, & Anti-Exit):
- **Aktifkan Mode Kiosk via ADB**:
  ```bash
  adb shell cmd package set-home-activity com.algaffar.react.tv/.MainActivity
  adb shell pm disable-user --user 0 com.google.android.tvlauncher
  ```
- **Kembalikan ke Mode TV Normal**:
  ```bash
  adb shell pm enable com.google.android.tvlauncher
  adb shell cmd package set-home-activity com.google.android.tvlauncher/.MainActivity
  ```

