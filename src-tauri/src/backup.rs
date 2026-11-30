use std::fs;
use std::fs::File;
use std::io::{Read, Write};
use std::path::Path;
use tauri::Manager;
use walkdir::WalkDir;
use zip::write::SimpleFileOptions;

const MAX_EXTRACTED_FILES: usize = 1_000;
const MAX_TOTAL_EXTRACTED_BYTES: u64 = 500 * 1024 * 1024; // 500 MB
const SETTINGS_JSON_FILENAMES: &[&str] = &[
    "settings.json",
    "jws_settings.json",
    "app-state-settings.json",
    "config.json",
];

/// Creates a cross-platform ZIP archive compatible with BOTH:
/// - JWS Al-Gaffar Desktop (`localstorage.json` + `app_data_dir`)
/// - JWS TV Masjid Al-Gaffar Android TV (`settings.json` + `jws-assets/`)
#[tauri::command]
pub async fn create_backup(
    app: tauri::AppHandle,
    dest_path: String,
    local_storage: String,
    settings_json: Option<String>,
) -> Result<(), String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    let file = File::create(&dest_path)
        .map_err(|e| format!("Failed to create zip file at {}: {}", dest_path, e))?;
    let mut zip = zip::ZipWriter::new(file);
    let options = SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated)
        .unix_permissions(0o755);

    // 1. Add localstorage.json to the root of the zip (Desktop full restore)
    zip.start_file("localstorage.json", options)
        .map_err(|e| format!("Failed to start localstorage.json in zip: {}", e))?;
    zip.write_all(local_storage.as_bytes())
        .map_err(|e| format!("Failed to write localstorage.json to zip: {}", e))?;

    // 2. Add standardized settings.json to root for 2-way Android TV compatibility
    let mut wrote_root_settings = false;
    if let Some(ref sjson) = settings_json {
        if !sjson.trim().is_empty() {
            zip.start_file("settings.json", options)
                .map_err(|e| format!("Failed to start settings.json in zip: {}", e))?;
            zip.write_all(sjson.as_bytes())
                .map_err(|e| format!("Failed to write settings.json to zip: {}", e))?;
            wrote_root_settings = true;
        }
    }

    // 3. Add files from app_data_dir (including jws-assets/)
    if app_dir.exists() {
        let mut buffer = Vec::new();
        for entry in WalkDir::new(&app_dir).into_iter().filter_map(|e| e.ok()) {
            let path = entry.path();

            if path == Path::new(&dest_path) {
                continue;
            }

            let relative_path = path
                .strip_prefix(&app_dir)
                .map_err(|e| format!("Path error: {}", e))?;

            if relative_path.as_os_str().is_empty() {
                continue;
            }

            let name_str = relative_path.to_string_lossy().replace('\\', "/");

            // Avoid duplicate root settings.json if already written above
            if wrote_root_settings && name_str == "settings.json" {
                continue;
            }

            if path.is_file() {
                zip.start_file(&name_str, options)
                    .map_err(|e| format!("Failed to start file {}: {}", name_str, e))?;

                let mut f = File::open(path)
                    .map_err(|e| format!("Failed to open file {}: {}", name_str, e))?;
                f.read_to_end(&mut buffer)
                    .map_err(|e| format!("Failed to read file {}: {}", name_str, e))?;

                zip.write_all(&buffer)
                    .map_err(|e| format!("Failed to write file {}: {}", name_str, e))?;
                buffer.clear();
            } else if path.is_dir() {
                let dir_name = format!("{}/", name_str);
                zip.add_directory(dir_name, options)
                    .map_err(|e| format!("Failed to add directory {}: {}", name_str, e))?;
            }
        }
    }

    zip.finish()
        .map_err(|e| format!("Failed to finish zip: {}", e))?;
    Ok(())
}

/// Restores from either a Desktop ZIP backup (`localstorage.json`) OR an Android TV `alGaffar_tv`
/// ZIP backup (`settings.json` + `jws-assets/`), using bounded staging extraction to prevent Zip-Slip.
#[tauri::command]
pub async fn restore_backup(app: tauri::AppHandle, source_path: String) -> Result<String, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;
    fs::create_dir_all(&app_dir)
        .map_err(|e| format!("Failed to ensure app_data_dir: {}", e))?;

    let file = File::open(&source_path)
        .map_err(|e| format!("Failed to open zip file {}: {}", source_path, e))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("Failed to read zip archive: {}", e))?;

    let staging_dir = app_dir.join(format!(
        ".jws_restore_staging_{}",
        chrono::Utc::now().timestamp_millis()
    ));
    fs::create_dir_all(&staging_dir)
        .map_err(|e| format!("Failed to create staging dir: {}", e))?;

    let mut local_storage_data = String::new();
    let mut android_settings_json = String::new();
    let mut extracted_files: usize = 0;
    let mut total_bytes: u64 = 0;

    let extract_result: Result<(), String> = (|| {
        for i in 0..archive.len() {
            let mut zip_file = archive
                .by_index(i)
                .map_err(|e| format!("Failed to access file in zip index {}: {}", i, e))?;

            let outpath = match zip_file.enclosed_name() {
                Some(path) => path.to_owned(),
                None => continue, // Zip-Slip guard
            };

            let normalized_name = outpath.to_string_lossy().replace('\\', "/");
            let base_lower = outpath
                .file_name()
                .map(|n| n.to_string_lossy().to_lowercase())
                .unwrap_or_default();

            if normalized_name == "localstorage.json" {
                zip_file
                    .read_to_string(&mut local_storage_data)
                    .map_err(|e| format!("Failed to read localstorage.json: {}", e))?;
                continue;
            }

            if SETTINGS_JSON_FILENAMES.contains(&base_lower.as_str())
                && android_settings_json.is_empty()
                && !normalized_name.contains("jws-assets/")
            {
                let _ = zip_file.read_to_string(&mut android_settings_json);
                // Still write settings.json to staging if needed
                let full_out = staging_dir.join(&outpath);
                if let Some(p) = full_out.parent() {
                    fs::create_dir_all(p).ok();
                }
                fs::write(&full_out, android_settings_json.as_bytes()).ok();
                continue;
            }

            if zip_file.name().ends_with('/') || zip_file.is_dir() {
                let full_dir = staging_dir.join(&outpath);
                fs::create_dir_all(&full_dir)
                    .map_err(|e| format!("Failed to create dir {:?}: {}", full_dir, e))?;
                continue;
            }

            extracted_files += 1;
            if extracted_files > MAX_EXTRACTED_FILES {
                return Err(format!(
                    "Arsip ZIP melebihi batas maksimal {} file.",
                    MAX_EXTRACTED_FILES
                ));
            }

            let full_outpath = staging_dir.join(&outpath);
            if let Some(p) = full_outpath.parent() {
                if !p.exists() {
                    fs::create_dir_all(p)
                        .map_err(|e| format!("Failed to create parent dir {:?}: {}", p, e))?;
                }
            }

            let mut outfile = File::create(&full_outpath)
                .map_err(|e| format!("Failed to create file {:?}: {}", full_outpath, e))?;
            let copied = std::io::copy(&mut zip_file, &mut outfile)
                .map_err(|e| format!("Failed to copy file {:?}: {}", full_outpath, e))?;
            total_bytes += copied;
            if total_bytes > MAX_TOTAL_EXTRACTED_BYTES {
                return Err("Ukuran total ekstraksi ZIP melebihi batas maksimal 500 MB.".to_string());
            }
        }
        Ok(())
    })();

    if let Err(err) = extract_result {
        let _ = fs::remove_dir_all(&staging_dir);
        return Err(err);
    }

    // Commit staged files into live app_data_dir
    for entry in WalkDir::new(&staging_dir).into_iter().filter_map(|e| e.ok()) {
        let src = entry.path();
        let rel = match src.strip_prefix(&staging_dir) {
            Ok(r) if !r.as_os_str().is_empty() => r,
            _ => continue,
        };
        let dst = app_dir.join(rel);
        if src.is_dir() {
            fs::create_dir_all(&dst).ok();
        } else {
            if let Some(p) = dst.parent() {
                fs::create_dir_all(p).ok();
            }
            fs::copy(src, &dst)
                .map_err(|e| format!("Failed to commit {:?}: {}", dst, e))?;
        }
    }
    let _ = fs::remove_dir_all(&staging_dir);

    let format = if !local_storage_data.trim().is_empty() {
        "desktop"
    } else if !android_settings_json.trim().is_empty() {
        "android_tv"
    } else {
        "assets_only"
    };

    let envelope = serde_json::json!({
        "format": format,
        "localStorage": local_storage_data,
        "settingsJson": android_settings_json,
        "extractedFiles": extracted_files
    });

    Ok(envelope.to_string())
}
