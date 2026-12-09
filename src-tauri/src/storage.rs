//! Storage Health Inspector & Orphan Media Cleaner for `jws-assets/`.
//!
//! Feature-parity with `alGaffar_tv` (`MediaStorageManager.kt`):
//! - Inspects disk partition free/total space & `jws-assets/` category breakdown (`images`, `audio`, `video`/`videos`, `other`)
//! - Identifies unreferenced (orphan) image/video files & stale `.tmp`/`.download.part` files
//! - NEVER touches `audio/` files (prayer slots & custom audio playlists are resolved dynamically from disk)
//! - Safely deletes orphan files with canonical path containment checks inside `jws-assets/`
//! - Caches the latest `StorageHealthSnapshot` for `/api/status` telemetry in the Remote Control PWA

use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::path::{Component, Path, PathBuf};
use std::sync::{OnceLock, RwLock};
use tauri::Manager;
use walkdir::WalkDir;

/// Minimum free disk space threshold before flagging low storage warning (300 MB, matching alGaffar_tv).
pub const MIN_SAFE_FREE_BYTES: u64 = 300 * 1024 * 1024;

/// Subdirectories under `jws-assets/` scanned for orphan media files (never includes `audio/`).
const ORPHAN_SCAN_SUBDIRS: &[&str] = &["images", "video", "videos", "media"];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct OrphanFileEntry {
    pub relative_path: String,
    pub size_bytes: u64,
    pub size_formatted: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageHealthSnapshot {
    pub usable_bytes: u64,
    pub total_bytes: u64,
    pub used_percent: u8,
    pub jws_assets_bytes: u64,
    pub images_bytes: u64,
    pub audio_bytes: u64,
    pub videos_bytes: u64,
    pub other_bytes: u64,
    pub total_files: usize,
    pub orphan_count: usize,
    pub orphan_bytes: u64,
    pub orphan_files: Vec<OrphanFileEntry>,
    pub min_safe_free_bytes: u64,
    pub is_low_storage: bool,
    pub usable_formatted: String,
    pub total_formatted: String,
    pub assets_formatted: String,
    pub orphan_formatted: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrphanCleanResult {
    pub deleted_count: usize,
    pub freed_bytes: u64,
    pub freed_formatted: String,
    pub failed_count: usize,
}

static STORAGE_HEALTH_CACHE: OnceLock<RwLock<Option<StorageHealthSnapshot>>> = OnceLock::new();

fn storage_cache() -> &'static RwLock<Option<StorageHealthSnapshot>> {
    STORAGE_HEALTH_CACHE.get_or_init(|| RwLock::new(None))
}

pub fn set_cached_storage_health(snapshot: StorageHealthSnapshot) {
    let mut guard = storage_cache().write().unwrap_or_else(|e| e.into_inner());
    *guard = Some(snapshot);
}

pub fn get_cached_storage_health() -> Option<StorageHealthSnapshot> {
    let guard = storage_cache().read().unwrap_or_else(|e| e.into_inner());
    guard.clone()
}

/// Format byte sizes identically to `alGaffar_tv` (`MediaStorageManager.formatByteSize`).
pub fn format_byte_size(bytes: u64) -> String {
    if bytes >= 1_073_741_824 {
        format!("{:.2} GB", bytes as f64 / 1_073_741_824.0)
    } else if bytes >= 1_048_576 {
        format!("{:.1} MB", bytes as f64 / 1_048_576.0)
    } else if bytes >= 1024 {
        format!("{:.0} KB", bytes as f64 / 1024.0)
    } else {
        format!("{} B", bytes)
    }
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(hi), Some(lo)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2])) {
                out.push((hi << 4) | lo);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8(out).unwrap_or_else(|_| input.to_string())
}

/// Normalize a raw setting path / `asset://` URL / `jws-assets/...` string into a clean relative path
/// inside `jws-assets/` (using `/` separators, without leading `/` or `jws-assets/` prefix).
pub fn normalize_asset_relative_path(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("data:") || lower.starts_with("blob:") {
        return None;
    }

    // Strip query (?...) and fragment (#...)
    let without_frag = trimmed.split('#').next().unwrap_or(trimmed);
    let without_query = without_frag.split('?').next().unwrap_or(without_frag);
    let wq_lower = without_query.to_ascii_lowercase();

    let is_http = wq_lower.starts_with("http://") || wq_lower.starts_with("https://");
    let is_tauri_asset_http =
        wq_lower.starts_with("http://asset.localhost/") || wq_lower.starts_with("https://asset.localhost/");
    if is_http && !is_tauri_asset_http {
        return None;
    }

    let decoded = percent_decode(without_query).replace('\\', "/");
    let decoded_lower = decoded.to_ascii_lowercase();
    let marker = "jws-assets/";

    let extracted = if let Some(idx) = decoded_lower.find(marker) {
        &decoded[idx + marker.len()..]
    } else if decoded_lower.starts_with("asset://")
        || decoded_lower.starts_with("file://")
        || is_tauri_asset_http
    {
        // Local URL that doesn't point inside jws-assets/
        return None;
    } else {
        decoded.as_str()
    };

    let clean = extracted.trim_start_matches('/');
    if clean.is_empty() {
        return None;
    }

    // Reject path traversal
    if Path::new(clean)
        .components()
        .any(|c| matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_)))
    {
        return None;
    }

    Some(clean.to_string())
}

fn canonical_key(rel: &str) -> String {
    #[cfg(target_os = "windows")]
    {
        rel.to_ascii_lowercase()
    }
    #[cfg(not(target_os = "windows"))]
    {
        rel.to_string()
    }
}

fn is_stale_temp_file(file_name: &str) -> bool {
    let lower = file_name.to_ascii_lowercase();
    lower.ends_with(".tmp") || lower.ends_with(".download.part")
}

/// Query `(usable_bytes, total_bytes)` for the filesystem containing `path`.
#[cfg(unix)]
fn query_disk_space(path: &Path) -> (u64, u64) {
    let target = if path.exists() {
        path
    } else {
        path.parent().unwrap_or_else(|| Path::new("/"))
    };
    let output = std::process::Command::new("df")
        .args(["-kP"])
        .arg(target)
        .output();
    if let Ok(out) = output {
        if out.status.success() {
            let stdout = String::from_utf8_lossy(&out.stdout);
            if let Some(line) = stdout.lines().nth(1) {
                let cols: Vec<&str> = line.split_whitespace().collect();
                // POSIX df -kP columns: Filesystem 1024-blocks Used Available Capacity Mounted-on
                if cols.len() >= 4 {
                    let total_kb = cols[1].parse::<u64>().unwrap_or(0);
                    let avail_kb = cols[3].parse::<u64>().unwrap_or(0);
                    return (avail_kb.saturating_mul(1024), total_kb.saturating_mul(1024));
                }
            }
        }
    }
    (0, 0)
}

#[cfg(target_os = "windows")]
fn query_disk_space(path: &Path) -> (u64, u64) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let drive = path
        .components()
        .next()
        .map(|c| c.as_os_str().to_string_lossy().to_string())
        .unwrap_or_else(|| "C:".to_string());
    let script = format!(
        "$d = [System.IO.DriveInfo]::new('{}'); Write-Output \"$($d.AvailableFreeSpace) $($d.TotalSize)\"",
        drive.replace('\'', "")
    );
    let output = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    if let Ok(out) = output {
        if out.status.success() {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let cols: Vec<&str> = stdout.split_whitespace().collect();
            if cols.len() >= 2 {
                let avail = cols[0].parse::<u64>().unwrap_or(0);
                let total = cols[1].parse::<u64>().unwrap_or(0);
                return (avail, total);
            }
        }
    }
    (0, 0)
}

/// Find unreferenced media files under `images/`, `video/`, `videos/`, and `media/` (never touches `audio/`).
pub fn find_orphan_media_files_in_dir(
    assets_root: &Path,
    referenced_paths: &[String],
) -> Vec<(PathBuf, OrphanFileEntry)> {
    if !assets_root.exists() || !assets_root.is_dir() {
        return Vec::new();
    }

    let referenced_set: HashSet<String> = referenced_paths
        .iter()
        .filter_map(|raw| normalize_asset_relative_path(raw))
        .map(|norm| canonical_key(&norm))
        .collect();

    let mut orphans: Vec<(PathBuf, OrphanFileEntry)> = Vec::new();

    for subdir_name in ORPHAN_SCAN_SUBDIRS {
        let sub_dir = assets_root.join(subdir_name);
        if !sub_dir.exists() || !sub_dir.is_dir() {
            continue;
        }
        for entry in WalkDir::new(&sub_dir).into_iter().filter_map(|e| e.ok()) {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let Ok(rel_path) = path.strip_prefix(assets_root) else {
                continue;
            };
            let rel_str = rel_path.to_string_lossy().replace('\\', "/");
            let file_name = path
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();

            let is_orphan =
                is_stale_temp_file(&file_name) || !referenced_set.contains(&canonical_key(&rel_str));
            if is_orphan {
                let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                orphans.push((
                    path.to_path_buf(),
                    OrphanFileEntry {
                        relative_path: rel_str,
                        size_bytes,
                        size_formatted: format_byte_size(size_bytes),
                    },
                ));
            }
        }
    }

    // Sort largest unused files first for user clarity
    orphans.sort_by(|a, b| {
        b.1.size_bytes
            .cmp(&a.1.size_bytes)
            .then_with(|| a.1.relative_path.cmp(&b.1.relative_path))
    });

    orphans
}

/// Inspect disk usage, `jws-assets/` category breakdown, and orphan media statistics.
pub fn inspect_storage_in_dir(
    assets_root: &Path,
    referenced_paths: &[String],
    min_free_bytes: u64,
) -> StorageHealthSnapshot {
    let (usable_bytes, total_bytes) = query_disk_space(assets_root);
    let mut images_bytes: u64 = 0;
    let mut audio_bytes: u64 = 0;
    let mut videos_bytes: u64 = 0;
    let mut other_bytes: u64 = 0;
    let mut total_files: usize = 0;

    if assets_root.exists() && assets_root.is_dir() {
        for entry in WalkDir::new(assets_root).into_iter().filter_map(|e| e.ok()) {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let file_name = path
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();
            if is_stale_temp_file(&file_name) {
                continue;
            }
            let Ok(rel) = path.strip_prefix(assets_root) else {
                continue;
            };
            let rel_lower = rel.to_string_lossy().replace('\\', "/").to_ascii_lowercase();
            let len = entry.metadata().map(|m| m.len()).unwrap_or(0);
            total_files += 1;

            if rel_lower.starts_with("images/") {
                images_bytes = images_bytes.saturating_add(len);
            } else if rel_lower.starts_with("audio/") {
                audio_bytes = audio_bytes.saturating_add(len);
            } else if rel_lower.starts_with("video/") || rel_lower.starts_with("videos/") {
                videos_bytes = videos_bytes.saturating_add(len);
            } else {
                other_bytes = other_bytes.saturating_add(len);
            }
        }
    }

    let jws_assets_bytes = images_bytes
        .saturating_add(audio_bytes)
        .saturating_add(videos_bytes)
        .saturating_add(other_bytes);

    let orphans = find_orphan_media_files_in_dir(assets_root, referenced_paths);
    let orphan_bytes: u64 = orphans.iter().map(|(_, entry)| entry.size_bytes).sum();
    let orphan_files: Vec<OrphanFileEntry> = orphans.into_iter().map(|(_, entry)| entry).collect();

    let used_percent = if total_bytes > 0 {
        let used = total_bytes.saturating_sub(usable_bytes);
        ((used.saturating_mul(100)) / total_bytes).min(100) as u8
    } else {
        0
    };
    let is_low_storage = usable_bytes > 0 && usable_bytes < min_free_bytes;

    StorageHealthSnapshot {
        usable_bytes,
        total_bytes,
        used_percent,
        jws_assets_bytes,
        images_bytes,
        audio_bytes,
        videos_bytes,
        other_bytes,
        total_files,
        orphan_count: orphan_files.len(),
        orphan_bytes,
        orphan_files,
        min_safe_free_bytes: min_free_bytes,
        is_low_storage,
        usable_formatted: format_byte_size(usable_bytes),
        total_formatted: format_byte_size(total_bytes),
        assets_formatted: format_byte_size(jws_assets_bytes),
        orphan_formatted: format_byte_size(orphan_bytes),
    }
}

/// Safely delete all unreferenced image/video files & stale temp files inside `assets_root`.
pub fn clean_orphan_media_in_dir(
    assets_root: &Path,
    referenced_paths: &[String],
) -> OrphanCleanResult {
    let Ok(canonical_root) = assets_root.canonicalize() else {
        return OrphanCleanResult {
            deleted_count: 0,
            freed_bytes: 0,
            freed_formatted: format_byte_size(0),
            failed_count: 0,
        };
    };

    let orphans = find_orphan_media_files_in_dir(assets_root, referenced_paths);
    let mut deleted_count: usize = 0;
    let mut freed_bytes: u64 = 0;
    let mut failed_count: usize = 0;

    for (path, entry) in orphans {
        // Defense-in-depth: ensure target canonical path is strictly inside canonical `jws-assets/`
        let Ok(canonical_target) = path.canonicalize() else {
            failed_count += 1;
            continue;
        };
        if !canonical_target.starts_with(&canonical_root) {
            failed_count += 1;
            continue;
        }

        match std::fs::remove_file(&canonical_target) {
            Ok(()) => {
                deleted_count += 1;
                freed_bytes = freed_bytes.saturating_add(entry.size_bytes);
            }
            Err(_) => {
                failed_count += 1;
            }
        }
    }

    OrphanCleanResult {
        deleted_count,
        freed_bytes,
        freed_formatted: format_byte_size(freed_bytes),
        failed_count,
    }
}

/// Convert snapshot into the compact JSON payload expected by `/api/status` (`system.storage`).
pub fn snapshot_to_remote_json(snap: &StorageHealthSnapshot) -> serde_json::Value {
    serde_json::json!({
        "usableBytes": snap.usable_bytes,
        "totalBytes": snap.total_bytes,
        "usedPercent": snap.used_percent,
        "jwsAssetsBytes": snap.jws_assets_bytes,
        "imagesBytes": snap.images_bytes,
        "audioBytes": snap.audio_bytes,
        "videosBytes": snap.videos_bytes,
        "totalFiles": snap.total_files,
        "orphanCount": snap.orphan_count,
        "orphanBytes": snap.orphan_bytes,
        "isLowStorage": snap.is_low_storage,
        "usableFormatted": snap.usable_formatted,
        "totalFormatted": snap.total_formatted,
        "assetsFormatted": snap.assets_formatted,
        "orphanFormatted": snap.orphan_formatted,
    })
}

/// Tauri command: inspect local media storage health and detect orphan files.
#[tauri::command]
pub async fn inspect_media_storage(
    app: tauri::AppHandle,
    referenced_paths: Vec<String>,
) -> Result<StorageHealthSnapshot, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal membaca app_data_dir: {}", e))?;
    let assets_root = app_dir.join("jws-assets");

    let snapshot = tokio::task::spawn_blocking(move || {
        let _ = std::fs::create_dir_all(&assets_root);
        inspect_storage_in_dir(&assets_root, &referenced_paths, MIN_SAFE_FREE_BYTES)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?;

    set_cached_storage_health(snapshot.clone());
    Ok(snapshot)
}

/// Tauri command: delete unreferenced image/video files and refresh cached storage snapshot.
#[tauri::command]
pub async fn clean_orphan_media(
    app: tauri::AppHandle,
    referenced_paths: Vec<String>,
) -> Result<OrphanCleanResult, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal membaca app_data_dir: {}", e))?;
    let assets_root = app_dir.join("jws-assets");

    let (result, refreshed) = tokio::task::spawn_blocking(move || {
        let clean_res = clean_orphan_media_in_dir(&assets_root, &referenced_paths);
        let snap = inspect_storage_in_dir(&assets_root, &referenced_paths, MIN_SAFE_FREE_BYTES);
        (clean_res, snap)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?;

    set_cached_storage_health(refreshed);
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_assets_dir(label: &str) -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!(
            "jws_storage_test_{}_{}_{}",
            label,
            std::process::id(),
            nonce
        ));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn write_dummy(root: &Path, rel: &str, len: usize) -> PathBuf {
        let full = root.join(rel);
        if let Some(parent) = full.parent() {
            fs::create_dir_all(parent).unwrap();
        }
        fs::write(&full, vec![0xAB; len]).unwrap();
        full
    }

    #[test]
    fn normalize_handles_relative_asset_urls_and_percent_encoding() {
        assert_eq!(
            normalize_asset_relative_path("jws-assets/images/slides/poster_1.jpg"),
            Some("images/slides/poster_1.jpg".to_string())
        );
        assert_eq!(
            normalize_asset_relative_path(
                "asset://localhost/%2Fhome%2Frus%2F.local%2Fshare%2Fid.algaffar.jwsdesktop%2Fjws-assets%2Fimages%2Fbackgrounds%2Fkhutbah%20jumat.jpg"
            ),
            Some("images/backgrounds/khutbah jumat.jpg".to_string())
        );
        assert_eq!(
            normalize_asset_relative_path(
                "http://asset.localhost/C%3A%5CUsers%5Cmasjid%5Cjws-assets%5Cimages%5Cbrand%5Clogo.png?v=2"
            ),
            Some("images/brand/logo.png".to_string())
        );
        assert_eq!(
            normalize_asset_relative_path("images/slides/local.jpg"),
            Some("images/slides/local.jpg".to_string())
        );
        // External URLs, data URIs, and traversal must return None
        assert_eq!(normalize_asset_relative_path("https://example.com/a.jpg"), None);
        assert_eq!(normalize_asset_relative_path("data:image/png;base64,AAAA"), None);
        assert_eq!(normalize_asset_relative_path("jws-assets/../secrets.txt"), None);
    }

    #[test]
    fn orphan_cleaner_deletes_unreferenced_images_and_videos_but_preserves_active_and_audio() {
        let assets_dir = make_temp_assets_dir("orphan_clean");

        let active_slide = write_dummy(&assets_dir, "images/slides/active.jpg", 1200);
        let orphan_slide = write_dummy(&assets_dir, "images/slides/old_unused.jpg", 1500);
        let active_logo = write_dummy(&assets_dir, "images/brand/logo.png", 500);
        let orphan_logo = write_dummy(&assets_dir, "images/logo/old_logo.png", 700);
        let active_video_desktop = write_dummy(&assets_dir, "video/slides/profil.mp4", 2000);
        let orphan_video_desktop = write_dummy(&assets_dir, "video/slides/deleted.mp4", 3000);
        let active_video_android = write_dummy(&assets_dir, "videos/imported.mp4", 1800);
        let orphan_video_android = write_dummy(&assets_dir, "videos/unused_imported.mp4", 2200);
        let stale_tmp = write_dummy(&assets_dir, "images/slides/partial.jpg.download.part", 400);
        let prayer_audio = write_dummy(&assets_dir, "audio/adzan/fajr.mp3", 2500);
        let custom_audio = write_dummy(&assets_dir, "audio/custom/murottal.mp3", 2500);

        let referenced = vec![
            "images/slides/active.jpg".to_string(),
            "asset://localhost/%2Ftmp%2Fjws-assets%2Fimages%2Fbrand%2Flogo.png".to_string(),
            "jws-assets/video/slides/profil.mp4".to_string(),
            "jws-assets/videos/imported.mp4".to_string(),
        ];

        let before = inspect_storage_in_dir(&assets_dir, &referenced, MIN_SAFE_FREE_BYTES);
        assert_eq!(before.orphan_count, 5);
        assert_eq!(before.orphan_bytes, 1500 + 700 + 3000 + 2200 + 400);
        assert_eq!(before.audio_bytes, 5000);
        assert_eq!(before.images_bytes, 1200 + 1500 + 500 + 700);
        assert_eq!(before.videos_bytes, 2000 + 3000 + 1800 + 2200);

        let cleaned = clean_orphan_media_in_dir(&assets_dir, &referenced);
        assert_eq!(cleaned.deleted_count, 5);
        assert_eq!(cleaned.failed_count, 0);
        assert_eq!(cleaned.freed_bytes, 1500 + 700 + 3000 + 2200 + 400);

        // Active media & ALL audio files must remain intact
        assert!(active_slide.exists());
        assert!(active_logo.exists());
        assert!(active_video_desktop.exists());
        assert!(active_video_android.exists());
        assert!(prayer_audio.exists());
        assert!(custom_audio.exists());

        // Orphans & stale download temp file must be deleted
        assert!(!orphan_slide.exists());
        assert!(!orphan_logo.exists());
        assert!(!orphan_video_desktop.exists());
        assert!(!orphan_video_android.exists());
        assert!(!stale_tmp.exists());

        let after = inspect_storage_in_dir(&assets_dir, &referenced, MIN_SAFE_FREE_BYTES);
        assert_eq!(after.orphan_count, 0);
        assert_eq!(after.orphan_bytes, 0);

        let _ = fs::remove_dir_all(&assets_dir);
    }

    #[test]
    fn format_byte_size_matches_expected_units() {
        assert_eq!(format_byte_size(512), "512 B");
        assert_eq!(format_byte_size(2048), "2 KB");
        assert_eq!(format_byte_size(5 * 1024 * 1024), "5.0 MB");
        assert_eq!(format_byte_size(2 * 1024 * 1024 * 1024), "2.00 GB");
    }
}
