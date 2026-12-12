use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::str::FromStr;
use tauri::Manager;
use tauri_plugin_fs::{FilePath, FsExt};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct UsbDeviceInfo {
    pub path: String,
    pub name: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct UsbAudioItem {
    pub name: String,
    pub path: String,
    pub size: u64,
}

/// Helper to add a storage drive if not already present
fn add_drive_unique(drives: &mut Vec<UsbDeviceInfo>, name: String, path: String) {
    let clean_path = path.trim_end_matches('/').to_string();
    if clean_path.is_empty() {
        return;
    }
    if !drives.iter().any(|d| d.path.trim_end_matches('/') == clean_path) {
        drives.push(UsbDeviceInfo {
            name,
            path: clean_path,
        });
    }
}

/// Detect mounted USB drives AND local storage volumes (Linux, Windows, macOS)
#[tauri::command]
pub fn get_usb_drives(app: tauri::AppHandle) -> Vec<UsbDeviceInfo> {
    let mut usb_drives = Vec::new();
    let mut internal_drives = Vec::new();

    // 1. Linux: /media/<user>/*, /run/media/<user>/*, and /mnt/*
    #[cfg(target_os = "linux")]
    {
        for base in &["/media", "/run/media"] {
            if let Ok(users) = fs::read_dir(base) {
                for user in users.flatten() {
                    if let Ok(d_entries) = fs::read_dir(user.path()) {
                        for d in d_entries.flatten() {
                            if let Ok(ft) = d.file_type() {
                                if ft.is_dir() {
                                    let name = d.file_name().to_string_lossy().to_string();
                                    let path = d.path().to_string_lossy().to_string();
                                    add_drive_unique(
                                        &mut usb_drives,
                                        format!("Flashdisk USB ({})", name),
                                        path,
                                    );
                                }
                            }
                        }
                    }
                }
            }
        }

        if let Ok(entries) = fs::read_dir("/mnt") {
            for entry in entries.flatten() {
                if let Ok(ft) = entry.file_type() {
                    if ft.is_dir() {
                        let name = entry.file_name().to_string_lossy().to_string();
                        if !name.starts_with('.') {
                            let path = entry.path().to_string_lossy().to_string();
                            add_drive_unique(
                                &mut usb_drives,
                                format!("Drive ({})", name),
                                path,
                            );
                        }
                    }
                }
            }
        }
    }

    // 2. macOS: /Volumes/* (skip primary Macintosh HD)
    #[cfg(target_os = "macos")]
    {
        if let Ok(entries) = fs::read_dir("/Volumes") {
            for entry in entries.flatten() {
                let name = entry.file_name().to_string_lossy().to_string();
                if name != "Macintosh HD" && !name.starts_with('.') {
                    let path = entry.path().to_string_lossy().to_string();
                    add_drive_unique(
                        &mut usb_drives,
                        format!("Flashdisk USB ({})", name),
                        path,
                    );
                }
            }
        }
    }

    // 3. Windows: Scan available drive letters D:\ through Z:\
    #[cfg(target_os = "windows")]
    {
        for letter in b'D'..=b'Z' {
            let drive = format!("{}:\\", letter as char);
            if Path::new(&drive).exists() {
                add_drive_unique(
                    &mut usb_drives,
                    format!("Drive ({}:)", letter as char),
                    drive,
                );
            }
        }
    }

    // 4. Local user folders (Downloads & Music) across all Desktop OSes
    if let Ok(download_dir) = app.path().download_dir() {
        if download_dir.exists() {
            add_drive_unique(
                &mut internal_drives,
                "Folder Downloads".to_string(),
                download_dir.to_string_lossy().to_string(),
            );
        }
    }
    if let Ok(audio_dir) = app.path().audio_dir() {
        if audio_dir.exists() {
            add_drive_unique(
                &mut internal_drives,
                "Folder Musik".to_string(),
                audio_dir.to_string_lossy().to_string(),
            );
        }
    }

    // Combine: put connected USB/external drives first, followed by local user folders
    let mut all_drives = Vec::new();
    if !usb_drives.is_empty() && !internal_drives.is_empty() {
        all_drives.push(UsbDeviceInfo {
            name: "Semua Penyimpanan (USB & Lokal)".to_string(),
            path: "ALL".to_string(),
        });
    }
    all_drives.extend(usb_drives);
    all_drives.extend(internal_drives);

    all_drives
}

fn is_supported_audio_file(file_name: &str) -> bool {
    let lower = file_name.to_lowercase();
    lower.ends_with(".mp3")
        || lower.ends_with(".wav")
        || lower.ends_with(".m4a")
        || lower.ends_with(".ogg")
        || lower.ends_with(".aac")
        || lower.ends_with(".flac")
        || lower.ends_with(".opus")
}

/// Recursively scan for audio files in a directory (up to 5 levels deep)
fn scan_audio_in_dir(
    dir: &Path,
    depth: usize,
    results: &mut Vec<UsbAudioItem>,
    seen_paths: &mut HashSet<String>,
) {
    if depth > 5 || results.len() >= 500 {
        return;
    }

    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            if results.len() >= 500 {
                break;
            }
            let path = entry.path();
            let file_type = match entry.file_type() {
                Ok(ft) => ft,
                Err(_) => continue,
            };

            if file_type.is_dir() {
                let dir_name = entry.file_name().to_string_lossy().to_string();
                if !dir_name.starts_with('.')
                    && dir_name != "Android"
                    && dir_name != "LOST.DIR"
                    && dir_name != "System Volume Information"
                    && dir_name != "$RECYCLE.BIN"
                    && dir_name != "node_modules"
                {
                    scan_audio_in_dir(&path, depth + 1, results, seen_paths);
                }
            } else if file_type.is_file() || path.is_file() {
                let file_name = entry.file_name().to_string_lossy().to_string();
                if !file_name.starts_with('.') && is_supported_audio_file(&file_name) {
                    let path_str = path.to_string_lossy().to_string();
                    if seen_paths.insert(path_str.clone()) {
                        let size = entry
                            .metadata()
                            .or_else(|_| fs::metadata(&path))
                            .map(|m| m.len())
                            .unwrap_or(0);
                        if size > 0 {
                            results.push(UsbAudioItem {
                                name: file_name,
                                path: path_str,
                                size,
                            });
                        }
                    }
                }
            }
        }
    }
}

fn scan_single_storage_path(
    storage_path: &str,
    results: &mut Vec<UsbAudioItem>,
    seen_paths: &mut HashSet<String>,
) {
    let path = PathBuf::from(storage_path);

    // 1. Scan root of the storage path
    scan_audio_in_dir(&path, 0, results, seen_paths);

    // 2. Also explicitly scan common Android/media subfolders in case root listing
    // is restricted by Android 11+ Scoped Storage while media subfolders are accessible
    let common_subdirs = [
        "Download",
        "Downloads",
        "Music",
        "Audio",
        "Documents",
        "Recordings",
        "Ringtones",
        "Notifications",
        "Podcasts",
        "Tartil",
        "Tarhim",
        "Adzan",
        "JWS",
        "Bluetooth",
        "Telegram",
        "Telegram/Telegram Audio",
        "WhatsApp/Media/WhatsApp Audio",
        "Android/media",
    ];

    for sub in &common_subdirs {
        let sub_path = path.join(sub);
        if sub_path.exists() || fs::read_dir(&sub_path).is_ok() {
            scan_audio_in_dir(&sub_path, 1, results, seen_paths);
        }
    }

    // If scanning /storage/emulated/0, also try /sdcard equivalent paths
    if storage_path == "/storage/emulated/0" {
        let sdcard = PathBuf::from("/sdcard");
        scan_audio_in_dir(&sdcard, 0, results, seen_paths);
        for sub in &common_subdirs {
            let sub_path = sdcard.join(sub);
            if sub_path.exists() || fs::read_dir(&sub_path).is_ok() {
                scan_audio_in_dir(&sub_path, 1, results, seen_paths);
            }
        }
    }
}

/// Scan audio files on a USB drive or Internal Storage
#[tauri::command]
pub fn scan_usb_audio(
    app: tauri::AppHandle,
    usb_path: String,
) -> Result<Vec<UsbAudioItem>, String> {
    let mut results = Vec::new();
    let mut seen_paths = HashSet::new();

    if usb_path == "ALL" {
        let drives = get_usb_drives(app);
        for drive in drives {
            if drive.path != "ALL" {
                scan_single_storage_path(&drive.path, &mut results, &mut seen_paths);
            }
        }
    } else {
        scan_single_storage_path(&usb_path, &mut results, &mut seen_paths);
    }

    results.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(results)
}

fn percent_decode_simple(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push(((h << 4) | l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

/// Sanitize filename for safe storage inside jws-assets
fn sanitize_audio_filename(raw_name: &str) -> String {
    let decoded = percent_decode_simple(raw_name);
    let base = decoded
        .rsplit(|c| c == '/' || c == '\\' || c == ':')
        .next()
        .unwrap_or(raw_name);

    let mut clean: String = base
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();

    if clean.is_empty() || clean == "." {
        clean = "audio.mp3".to_string();
    } else if !is_supported_audio_file(&clean) {
        clean.push_str(".mp3");
    }
    clean
}

/// Validate and normalize a relative asset category subpath (e.g. `adzan/fajr` or `custom`)
/// while strictly rejecting traversal (`..`), empty segments, drive letters, or unsafe chars.
fn sanitize_relative_category(raw: &str) -> Result<PathBuf, String> {
    let normalized = raw.replace('\\', "/");
    let trimmed = normalized.trim_matches('/');
    if trimmed.is_empty() {
        return Err("Kategori aset tidak boleh kosong".to_string());
    }
    let mut out = PathBuf::new();
    for seg in trimmed.split('/') {
        if seg.is_empty() || seg == "." || seg == ".." {
            return Err(format!("Kategori aset tidak valid: {}", raw));
        }
        if !seg
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
        {
            return Err(format!("Karakter tidak diizinkan pada kategori aset: {}", raw));
        }
        out.push(seg);
    }
    Ok(out)
}

/// Copy audio files from USB or Internal Storage (including Android `content://` URIs)
/// directly into `jws-assets/audio/{category}/`
#[tauri::command]
pub fn import_usb_audio(
    app: tauri::AppHandle,
    source_paths: Vec<String>,
    category: String,
    target_filename: Option<String>,
) -> Result<usize, String> {
    let safe_category = sanitize_relative_category(&category)?;
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let assets_root = app_data.join("jws-assets");
    let target_dir = assets_root.join("audio").join(&safe_category);
    if !target_dir.starts_with(&assets_root) {
        return Err("Path tujuan di luar direktori jws-assets".to_string());
    }

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir).map_err(|e| format!("Gagal membuat folder: {}", e))?;
    }

    let mut copied = 0;
    let mut last_error = String::new();

    for (i, src) in source_paths.iter().enumerate() {
        let dest_name = if let Some(ref custom_name) = target_filename {
            let safe_custom = sanitize_audio_filename(custom_name);
            if source_paths.len() == 1 {
                safe_custom
            } else {
                format!("{}_{}", i, safe_custom)
            }
        } else {
            sanitize_audio_filename(src)
        };

        let dest_path = target_dir.join(&dest_name);
        let mut file_copied = false;

        // Method 1: Direct std::fs::File open + io::copy (avoids fchmod EPERM issues on Android FUSE)
        if !src.starts_with("content://") && !src.starts_with("file://") {
            let src_path = PathBuf::from(src);
            if let Ok(mut reader) = File::open(&src_path) {
                if let Ok(mut writer) = File::create(&dest_path) {
                    if io::copy(&mut reader, &mut writer).is_ok() {
                        let _ = writer.flush();
                        file_copied = true;
                    }
                }
            }
            if !file_copied {
                if let Err(e) = fs::copy(&src_path, &dest_path) {
                    last_error = format!("{}: {}", src, e);
                } else {
                    file_copied = true;
                }
            }
        }

        // Method 2: Use tauri_plugin_fs (supports Android content:// URIs and file:// URLs)
        if !file_copied {
            let Ok(fp) = FilePath::from_str(src);
            let mut open_opts = tauri_plugin_fs::OpenOptions::new();
            open_opts.read(true);
            match app.fs().open(fp, open_opts) {
                Ok(mut src_file) => match File::create(&dest_path) {
                    Ok(mut dest_file) => {
                        if let Err(e) = io::copy(&mut src_file, &mut dest_file) {
                            last_error = format!("Gagal menyalin stream {}: {}", src, e);
                        } else {
                            let _ = dest_file.flush();
                            file_copied = true;
                        }
                    }
                    Err(e) => {
                        last_error = format!("Gagal membuat file tujuan: {}", e);
                    }
                },
                Err(e) => {
                    last_error = format!("Gagal membuka sumber {}: {}", src, e);
                }
            }
        }

        if file_copied {
            if let Ok(meta) = fs::metadata(&dest_path) {
                if meta.len() > 0 {
                    copied += 1;
                } else {
                    let _ = fs::remove_file(&dest_path);
                    last_error = "File hasil salinan berukuran 0 byte".to_string();
                }
            }
        }
    }

    if copied == 0 && !source_paths.is_empty() {
        return Err(if last_error.is_empty() {
            "Gagal menyalin file audio. Pastikan izin akses penyimpanan telah diberikan."
                .to_string()
        } else {
            format!("Gagal menyalin file audio ({})", last_error)
        });
    }

    Ok(copied)
}

/// Write or append a Base64-encoded chunk of an asset file directly to `jws-assets/{type}/{category}/{filename}`.
/// This avoids multi-megabyte JSON array serialization over Android WebView IPC.
#[tauri::command]
pub fn save_asset_chunk(
    app: tauri::AppHandle,
    asset_type: String,
    category: String,
    filename: String,
    chunk_base64: String,
    append: bool,
) -> Result<String, String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let type_folder = match asset_type.as_str() {
        "image" | "images" => "images",
        "video" => "video",
        _ => "audio",
    };

    let safe_category = sanitize_relative_category(&category)?;
    let assets_root = app_data.join("jws-assets");
    let target_dir = assets_root.join(type_folder).join(&safe_category);
    if !target_dir.starts_with(&assets_root) {
        return Err("Path kategori aset berada di luar jws-assets".to_string());
    }

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir)
            .map_err(|e| format!("Gagal membuat direktori aset: {}", e))?;
    }

    let safe_name = Path::new(&filename)
        .file_name()
        .map(|n| n.to_string_lossy().trim().to_string())
        .filter(|n| !n.is_empty() && n != "." && n != "..")
        .ok_or_else(|| "Nama file aset tidak valid".to_string())?;

    let dest_path = target_dir.join(&safe_name);

    let bytes = BASE64
        .decode(chunk_base64.trim())
        .map_err(|e| format!("Gagal decode chunk base64: {}", e))?;

    let mut file = OpenOptions::new()
        .create(true)
        .write(true)
        .append(append)
        .truncate(!append)
        .open(&dest_path)
        .map_err(|e| format!("Gagal membuka file tujuan {}: {}", dest_path.display(), e))?;

    file.write_all(&bytes)
        .map_err(|e| format!("Gagal menulis chunk ke file: {}", e))?;
    file.flush()
        .map_err(|e| format!("Gagal flush file: {}", e))?;
    let _ = file.sync_all();

    Ok(dest_path.to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitize_relative_category_blocks_path_traversal() {
        assert!(sanitize_relative_category("../etc").is_err());
        assert!(sanitize_relative_category("adzan/../../secret").is_err());
        assert!(sanitize_relative_category("..\\windows").is_err());
        assert!(sanitize_relative_category("").is_err());
        assert!(sanitize_relative_category("adzan/fajr").is_ok());
        assert!(sanitize_relative_category("custom_audio-1").is_ok());
    }

    #[test]
    fn sanitize_audio_filename_strips_directory_components() {
        assert_eq!(sanitize_audio_filename("../../evil.mp3"), "evil.mp3");
        assert_eq!(sanitize_audio_filename("..\\..\\payload.wav"), "payload.wav");
    }
}
