---
name: jws-algaffar
description: Pengetahuan mendalam tentang aplikasi JWS Al-Gaffar Desktop (Tauri v2 + Rust + React 19) - jadwal sholat masjid digital, state machine 28 state, remote control PWA port 1421 (Axum), relay/saklar, audio rodio + beep 1500Hz, keuangan, backup, OTA. Gunakan saat mengubah, men-debug, menguji, atau menjelaskan kode di repo jws-algaffar.
---

# JWS Al-Gaffar Desktop — Panduan Pengetahuan

Semua respons ke user wajib **Bahasa Indonesia** (lihat `.agent/rules.md`).

## 1. Identitas
- Sistem informasi masjid digital + jadwal sholat, layar penuh 24/7 di Mini PC/Laptop (Linux, Windows, macOS).
- Stack: **Tauri v2** (Rust, lib `jws_algaffar_lib`) + **React 19 + TypeScript 5.8 + Vite 7 + Tailwind 4 + framer-motion**. Hitung waktu sholat: `adhan`. Tanggal: `date-fns`. Excel: `xlsx`. QR: `react-qr-code`. Test: Vitest + Testing Library + jsdom.
- Identifier `id.algaffar.jwsdesktop`, versi 1.0.0. Saudara: `alGaffar_tv` (Android TV native Kotlin) — format backup dijaga kompatibel (mis. alias `muadzin`).
- Package manager: bun/npm (ada `bun.lock` & `package-lock.json`). Dev: `bun run tauri dev`. Test: `npm run test:run`. Build: `tsc -p tsconfig.build.json && vite build`.

## 2. Arsitektur
```
React UI (WebView)  <--invoke/emit-->  Rust (Tauri)
  contexts/ hooks/ components/           lib.rs  (commands, plugin, setup)
  Tauri Store 'settings.json'            audio.rs (thread rodio via channel, beep 1500Hz)
                                         server/ (axum + tokio :1421 remote PWA async)
                                         security.rs, config/, error.rs
                                         usb.rs, backup.rs, wifi.rs
```
- Produksi: window dinavigasi ke `http://localhost:1430` (plugin `tauri-plugin-localhost`) agar embed YouTube tidak error 153. Dev: `http://127.0.0.1:5173`.
- Window: fullscreen, tanpa dekorasi. `Ctrl+G` (global shortcut Rust & di React) toggle minimize/fullscreen.
- Updater OTA: `tauri-plugin-updater`, endpoint `raw.githubusercontent.com/algaffartv-ops/releases/main/desktop-latest.json` (lihat `docs/PANDUAN_RILIS_OTA.md`, `publish.sh`).

## 3. Frontend (`src/`)
- `App.tsx`: `JwsTv` (memo) membungkus semua; render `Header` + `MainContent` bila bukan fullscreen state; `FullScreen` untuk state fullscreen; `ScreenSaver`; `AudioPlayer` (tak terlihat); `SwitchController`; modal lazy (Settings, Debug, QuickAccessHub, Onboarding, RemoteDashboard). Splash screen, `ResponsiveScaler` (mode `stretch` dll), `CursorHider` 3 dtk, WakeLock, `performance-mode` default aktif, peringatan jika tahun sistem < 2025 (RTC/NTP).
- Pintasan: `Ctrl+T` settings, `Ctrl+D` debug, `Ctrl+M`/`F2` Quick Access, `M` buka settings; urutan remote TV: ↑↑↓↓Enter = settings, ←→←→Enter = debug. Esc/Backspace menutup modal. Navigasi spasial: `utils/spatialNavigation.ts`.
- Contexts: `AppStateContext` (`useSettings`, `useRuntimeState`), `PrayerTimeContext` (`usePrayerTimeData`), `ThemeContext` (+auto theme ganti tiap waktu sholat), `LayoutContext` (+auto layout tiap 4 jam; layout termasuk `vertical-left/right`), `AuthContext`, `ToastContext`.
- Hooks: `useJWSStateMachine` (loop tick), `useRemoteControl` (menerima event `remote-command`, ~60 aksi), `useSirine`, `useSlideRotation`, `useOnlineFinance`, `useAssetPreloader`, `usePlatform`, `useAdaptiveClockShift`.
- Settings: `components/Settings/*` (±30 form; `SettingsModal`, `settingsNavigationModel.ts`, `MobileSettingsLayout`, wizard first-run `FirstRunOnboardingWizard` dengan `ONBOARDING_STORAGE_KEY`).
- Utils penting: `storage.ts` (Tauri Store `settings.json`; `loadSettings/saveSettings`; `pauseStorageWrites` saat restore), `assetManager.ts` (aset di `app_data_dir/jws-assets/`), `mediaPackDownloader.ts` (unduh media pack via Rust), `hijri.ts`, `indonesiaCities.ts` + `data/indonesia_cities.json`, `onlineFinance.ts` (CSV Google Sheets via `fetch_online_csv`), `jumatFinanceQr.ts`, `bankDetails.ts`, `otaUpdater.ts`, `youtube.ts`, `logger.ts`, `deepMerge.ts`.

## 4. State Machine (inti aplikasi)
File: `types/appState.ts` (tipe & default), `contexts/appState/stateMachine.ts`, `helpers.ts`, `logic/{holidayTransitions,specialTransitions,coreTransitions}.ts`, `hooks/useJWSStateMachine.ts`, test di `contexts/appState/__tests__/stateMachine.test.ts`. Dokumen: `.agent/workflows/jws-state-machine.md` (usang: menyebut 7 state).

**Fungsi murni** `processStateMachine(ctx)` → `{newState, newPrayer, newCountdown, shouldTransition, videoID, cctvScheduleId}`. Urutan prioritas:
0. Debounce `MIN_TRANSITION_INTERVAL`.
1. Holiday (Idul Fitri/Adha) — tertinggi.
2. Special (Info Qurban, Live, CCTV).
3. Core (screensaver, standby, urutan sholat).
4. Fallback countdown=0 untuk state countdown (tarawih→sholat_tarawih, sholat_idul_*→khutbah_*→*_standby, QR/live→standby).

**28 state** (100% sinkron dengan `alGaffar_tv` `AppState.kt`): `standby, standby_slideshow, screensaver, tartil, tarhim, adzan, doa_adzan, menunggu_iqomah, pelaksanaan_sholat, waktu_jumat, khutbah, pelaksanaan_jumat, tarawih, ceramah_tarawih, sholat_tarawih, idul_fitri, idul_fitri_standby, sholat_idul_fitri, khutbah_idul_fitri, idul_adha, idul_adha_standby, sholat_idul_adha, khutbah_idul_adha, info_qurban, live, masjid_qr, finance_qr, online_finance`.

Alur harian: `standby → tartil (X mnt sebelum adzan) → tarhim → adzan → doa_adzan → menunggu_iqomah → pelaksanaan_sholat → standby`. Jumat (Dzuhur): `waktu_jumat → khutbah → pelaksanaan_jumat`. Ramadhan setelah Isya: `tarawih → ceramah_tarawih → sholat_tarawih`. Prayer ID: `fajr,dhuhr,asr,maghrib,isha` (+ `imsak,sunrise,dhuha` opsional, dilewati saat mencari sholat wajib berikut).
Setting per sholat (`PrayerStateSettings`): `isAdzan,isTartil,isTarhim,tartilDuration,tarhimDuration,adzanDuration,iqomahDuration,sholatDuration,imamName,muadzinName,sholatMessage,adzanTagline,adzanMessage`. Semua durasi menit kecuali countdown detik. `isAdzan=false` = adzan manual (pakai `adzanDuration`, tampil nama muadzin). Ada pemulihan "past-prayer-time recovery" bila app dibuka lewat waktu sholat. Screensaver: jadwal malam (default 21:30–03:00, multi `schedules`).
Aturan emas: logika transisi dibuat murni & dites; jangan taruh efek samping/Date.now baru di dalamnya selain yang sudah di `ctx`.

## 5. Backend Rust (`src-tauri/src/`)
Command terdaftar (`lib.rs`): `greet, get_local_ip, get_remote_token, control_relay, play_audio, stop_audio, set_audio_volume, play_beep, backup::{create_backup,restore_backup}, update_remote_status, optimize_and_save_image, system_reboot, system_shutdown, usb::{get_usb_drives,scan_usb_audio,import_usb_audio,save_asset_chunk}, fetch_online_csv, download_pack_asset`.
- **audio.rs**: thread khusus + `mpsc::Sender<AudioCmd>` (`Play{path,volume}`, `Stop`, `SetVolume`, `PlayBeep`); `rodio`; deteksi sink HDMI PipeWire di Linux; beep WAV `1500Hz` (600ms) disimpan persisten di `app_data_dir` & auto-regenerate bila hilang.
- **Relay** (`control_relay`): mode `wifi` → GET `http://<ip>/relay/<pin>/<on|off>` (IP wajib privat/loopback/link-local, timeout 3 dtk); mode USB serial → tulis `"<pin>:<0|1>\n"` atau frame LCUS 4-byte via `serialport`.
- **optimize_and_save_image**: mendukung JPEG/PNG/WebP/GIF, validasi path wajib di dalam `app_data_dir/jws-assets`, resize Lanczos3 + simpan JPEG di `spawn_blocking`.
- **fetch_online_csv & download_pack_asset**: wajib HTTPS publik (SSRF guard memblokir localhost/IP privat + redirect guard), streaming dengan batas ukuran (5 MB CSV / 100 MB aset), simpan atomik via `.download.part` ke `app_data_dir/jws-assets/`.
- **system_reboot/shutdown**: systemctl / shutdown / osascript per OS.
- **usb.rs / backup.rs**: deteksi flashdisk, sanitasi kategori & nama file anti path-traversal, impor audio, backup/restore ZIP (`zip`, `walkdir`).
- **server/** (`axum` 0.8 + `tokio`, bind `0.0.0.0:1421`, async konkurensi maks 32 request aktif): rute publik `/`, `/remote`, `/manifest.json`, `/sw.js`, ikon; rute ber-auth Bearer: `/api/status, /api/command, /api/backup, /api/sync_time, /api/upload, /api/media/list, /api/media/delete`. IP klien diambil langsung dari `ConnectInfo<SocketAddr>` (tidak mempercayai `X-Forwarded-For`). `process_command` men-sanitasi string (`MAX_TEXT_LENGTH=4000`, lainnya 200, body maks 10KB) lalu `emit("remote-command", json)` ke frontend. Rate limit per IP (tahan poisoned mutex). UI remote: `server/remote_html.html`. Token 64-hex acak (`security.rs`), persisten di `<app_data_dir>/remote_token`; `SecurityLogger` persisten ke `<app_data_dir>/security_audit.log` dengan rotasi otomatis 5 MB.

## 6. Fitur Domain
Jadwal sholat (adhan, per kota Indonesia, koreksi menit, metode hitung); Hijriah; mode Jumat (khotib/imam/muadzin, kas), Ramadhan (tarawih, ceramah, ta'jil import `.xlsx`, sirine), Idul Fitri/Adha (slideshow, panitia qurban), Info Qurban; slideshow & grup, overlay running text, info rotator; QR donasi & laporan keuangan (Google Sheets CSV online finance); live YouTube Makkah/Madinah & CCTV terjadwal; audio kustom/tartil/tarhim/adzan; 8 saklar otomatis (`types/switchSettings.ts`: `pin, triggerType:'prayer'|…, schedules{prayer:{onOffset,offOffset}}` menit relatif waktu sholat, contoh lampu/AC/pengeras suara); tema & layout & jam artistik; backup/restore; log viewer; media pack katalog.

## 7. Keamanan & Auth
- Auth lokal PIN (SHA-256 `pinHash`), peran `superadmin > admin > user`. `user` dilarang tab: brand, prayer, audio, state, switches, network, backup, userManagement; `admin` dilarang userManagement (`types/authTypes.ts`, `hasTabAccess`). Ada `utils/authRecovery.ts`.
- Remote: Bearer token + rate limit + sanitasi + audit log. Relay wifi dibatasi IP privat. Asset download dibatasi HTTPS+path.
- **Sudah diperbaiki (2026-11)**: backdoor token `732911` dihapus (PIN default superadmin di `authTypes.ts` itu terpisah, tetap ada); token remote persisten di `<app_data_dir>/remote_token` (`server::init_remote_token`, dipanggil di `lib.rs` setup); perbandingan constant-time; token tidak dicetak ke stdout; `assetProtocol.scope` tidak lagi `"**"`.
- **Hardening lanjutan (2026-11)**: CORS tidak lagi `*` (hanya echo origin localhost/IP privat, `handlers.rs::is_trusted_origin`); upload `/api/upload` dibatasi ekstensi gambar/audio/video; CSP produksi tanpa `script-src 'unsafe-inline'` (script SW dipindah ke `public/sw-register.js`; `devCsp` terpisah untuk Vite dev) + `object-src 'none'`, `base-uri`, `form-action`; banner di SettingsModal jika PIN masih bawaan (`DEFAULT_SUPERADMIN_PIN_HASH`).
- **Masih terbuka**: HTTP tanpa TLS di port 1421 (sengaja: PWA LAN + sertifikat self-signed merusak UX), `connect-src https:` (perlu untuk URL Sheets/HLS buatan user), `style-src 'unsafe-inline'` (framer-motion), `control_relay`/`system_reboot` hanya dilindungi token/IPC, PIN bawaan `732911` belum dipaksa ganti.

## 8. Pengujian
Vitest (`vitest.config.ts`, `src/test/setup.ts`, `mocks.ts`). Test ada di `src/**/__tests__` untuk state machine, hijri, kota, keuangan, logger, prayerSettings, spatialNavigation, youtube, authRecovery, remote types, SwitchController, ClockHeader, ArtisticClocks. Rust: 9 unit test (`cargo test --lib` di `src-tauri`: security, middleware). Jalankan `npm run test:run` setelah ubah logika; `npx tsc -p tsconfig.build.json --noEmit` untuk tipe.

## 9. Konvensi & Peringatan
- Dokumen lama dipindah ke `docs/arsip/` (historis, sering usang) — percayai kode. Dokumen aktif: `TESTING.md`, `PANDUAN_RILIS_OTA.md`, `DOKUMENTASI_REMOTE_AUTH.md`.
- Menambah aksi remote: tambahkan ke `RemoteCommandAction` (`types/remote.ts`), `case` di `useRemoteControl.ts`, tombol di `remote_html.html`, dan test di `types/__tests__/remote.test.ts`; sanitasi/panjang string di `process_command` bila field baru panjang.
- Menambah state: ubah union `AppState`, `FULLSCREEN_STATES` bila fullscreen, `COUNTDOWN_STATES` bila berhitung, logic transisi, komponen di `components/Screens/FullScreen`, tes.
- Menambah setting: tipe + default (`types/appState.ts`), merge via `deepMerge` agar backup lama tetap kompatibel (juga dengan Android TV), form di `Settings/`, tab & izin peran.
- Menambah command Rust: fungsi `#[tauri::command]`, daftarkan di `generate_handler!`, izin di `capabilities/default.json` / `permissions/*.toml`.
- Aplikasi berjalan 24/7: hindari memory leak (revoke blob URL, bersihkan interval), hindari re-render per detik di komponen berat.
