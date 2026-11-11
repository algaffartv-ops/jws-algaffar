use std::fs;
use std::fs::File;
use std::io::{Read, Write};
use std::path::Path;
use tauri::Manager;
use walkdir::WalkDir;
use zip::write::SimpleFileOptions;

/// Creates a ZIP archive containing the app's local data directory and the provided localStorage data.
#[tauri::command]
pub async fn create_backup(
    app: tauri::AppHandle,
    dest_path: String,
    local_storage: String,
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

    // 1. Add local_storage.json to the root of the zip
    zip.start_file("localstorage.json", options)
        .map_err(|e| format!("Failed to start file in zip: {}", e))?;
    zip.write_all(local_storage.as_bytes())
        .map_err(|e| format!("Failed to write localstorage to zip: {}", e))?;

    // 2. Add files from the app_data_dir (skip dest_path if inside app_data_dir)
    println!("App dir is: {:?}", app_dir);

    // We shouldn't lock the `settings.json` file, so we'll read it into memory securely
    if app_dir.exists() {
        let mut buffer = Vec::new();
        for entry in WalkDir::new(&app_dir).into_iter().filter_map(|e| e.ok()) {
            let path = entry.path();

            // Skip the backup destination file if we happen to save it inside the same dir
            if path == Path::new(&dest_path) {
                continue;
            }

            // Strip the base directory prefix to get relative paths for the zip
            let relative_path = path
                .strip_prefix(&app_dir)
                .map_err(|e| format!("Path error: {}", e))?;

            // Ignore empty relative paths (the base dir itself)
            if relative_path.as_os_str().is_empty() {
                continue;
            }

            let name_str = relative_path.to_string_lossy().replace("\\", "/");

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
                // Ensure directories end with /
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

/// Restores the app's local data directory from a ZIP archive and returns the localStorage data to the frontend.
#[tauri::command]
pub async fn restore_backup(app: tauri::AppHandle, source_path: String) -> Result<String, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    let file = File::open(&source_path)
        .map_err(|e| format!("Failed to open zip file {}: {}", source_path, e))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("Failed to read zip archive: {}", e))?;

    let mut local_storage_data = String::new();

    // WARNING: For robust restore, it's often safer to clear `jws-assets/` and other config before extracting,
    // to prevent merging old config with new config. For now, extracting will overwrite existing files.

    for i in 0..archive.len() {
        let mut file = archive
            .by_index(i)
            .map_err(|e| format!("Failed to access file in zip index {}: {}", i, e))?;

        let outpath = match file.enclosed_name() {
            Some(path) => path.to_owned(),
            None => continue, // Prevent zip slip / malicious paths
        };

        // Handle the special localstorage.json file
        if outpath == Path::new("localstorage.json") {
            file.read_to_string(&mut local_storage_data)
                .map_err(|e| format!("Failed to read localstorage.json from zip: {}", e))?;
            continue;
        }

        let full_outpath = app_dir.join(&outpath);

        if file.name().ends_with('/') || file.is_dir() {
            fs::create_dir_all(&full_outpath)
                .map_err(|e| format!("Failed to create dir {:?}: {}", full_outpath, e))?;
        } else {
            if let Some(p) = full_outpath.parent() {
                if !p.exists() {
                    fs::create_dir_all(&p)
                        .map_err(|e| format!("Failed to create parent dir {:?}: {}", p, e))?;
                }
            }
            let mut outfile = File::create(&full_outpath)
                .map_err(|e| format!("Failed to create file {:?}: {}", full_outpath, e))?;
            std::io::copy(&mut file, &mut outfile).map_err(|e| {
                format!("Failed to copy file contents to {:?}: {}", full_outpath, e)
            })?;
        }
    }

    Ok(local_storage_data)
}
