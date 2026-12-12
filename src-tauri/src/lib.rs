//! JWS Al-Gaffar Desktop - Tauri Application (Linux, Windows, macOS)
//!
//! A desktop digital signage & prayer schedule display system with remote control capabilities.
//!
//! # Modules
//! - `audio` - Audio playback management
//! - `config` - Application configuration
//! - `error` - Error types and handling
//! - `security` - Security utilities (token generation, rate limiting, logging)
//! - `server` - HTTP server for remote control

mod audio;
mod backup;
mod config;
mod error;
mod security;
mod server;
mod storage;
mod usb;
mod wifi;

use local_ip_address::local_ip;
use tauri::Manager;
#[cfg(desktop)]
use tauri_plugin_global_shortcut::GlobalShortcutExt;

/// Port for localhost plugin (production builds serve via HTTP to fix YouTube Error 153)
const LOCALHOST_PORT: u16 = 1430;

// ============================================================================
// TAURI COMMANDS
// ============================================================================

/// Greet command (example)
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Get local IP address (finds the actual network address)
#[tauri::command]
fn get_local_ip() -> Result<String, String> {
    use local_ip_address::list_afinet_netifas;

    // Try to find the first non-loopback IPv4 address
    // Prefer addresses starting with 192, 10, or 172 (common local networks)
    if let Ok(network_interfaces) = list_afinet_netifas() {
        let mut ips = Vec::new();
        for (name, ip) in network_interfaces {
            if ip.is_ipv4() && !ip.is_loopback() {
                let s = ip.to_string();
                // Skip common virtual/container interfaces
                let name_lower = name.to_lowercase();
                if name_lower.contains("docker") || name_lower.contains("veth") || 
                   name_lower.contains("br-") || name_lower.contains("lo") {
                    continue;
                }
                ips.push(s);
            }
        }

        if !ips.is_empty() {
            // Priority: 192.168 > 10. > 172. > others
            ips.sort_by_key(|ip| {
                if ip.starts_with("192.168.") { 0 }
                else if ip.starts_with("10.") { 1 }
                else if ip.starts_with("172.") { 2 }
                else { 3 }
            });
            return Ok(ips[0].clone());
        }
    }
    
    // Fallback to the default method
    match local_ip() {
        Ok(ip) => Ok(ip.to_string()),
        Err(e) => Err(format!("IP Error: {}", e)),
    }
}

/// Get remote authentication token
#[tauri::command]
fn get_remote_token() -> Result<String, String> {
    Ok(crate::server::get_remote_token())
}

/// Play audio
#[tauri::command]
fn play_audio(state: tauri::State<'_, audio::AudioState>, path: String, volume: f32) {
    let _ = state.tx.send(audio::AudioCmd::Play { path, volume });
}

/// Stop audio
#[tauri::command]
fn stop_audio(state: tauri::State<'_, audio::AudioState>) {
    let _ = state.tx.send(audio::AudioCmd::Stop);
}

/// Set audio volume
#[tauri::command]
fn set_audio_volume(state: tauri::State<'_, audio::AudioState>, volume: f32) {
    let _ = state.tx.send(audio::AudioCmd::SetVolume(volume));
}

/// Play beep sound
#[tauri::command]
fn play_beep(state: tauri::State<'_, audio::AudioState>) {
    let _ = state.tx.send(audio::AudioCmd::PlayBeep);
}

// ============================================================================
// RELAY CONTROL
// ============================================================================

/// Send command to WiFi relay
async fn send_wifi_relay(ip: String, pin: u8, status: bool) -> Result<(), String> {
    use std::sync::OnceLock;
    static HTTP_CLIENT: OnceLock<reqwest::Client> = OnceLock::new();

    // Validate IP address for security
    let valid_ip = validate_wifi_relay_ip(&ip)?;

    let client = HTTP_CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(3))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new())
    });
    let url = format!(
        "http://{}/relay/{}/{}",
        valid_ip,
        pin,
        if status { "on" } else { "off" }
    );

    match client
        .get(url)
        .send()
        .await
    {
        Ok(res) => {
            if res.status().is_success() {
                Ok(())
            } else {
                Err(format!("Relay WiFi error: {}", res.status()))
            }
        }
        Err(e) => Err(format!(
            "Failed to contact WiFi relay at {}: {}",
            valid_ip, e
        )),
    }
}

/// Validate IP address (must be local/private for security)
fn validate_wifi_relay_ip(ip: &str) -> Result<std::net::IpAddr, String> {
    let parsed_ip = ip
        .parse::<std::net::IpAddr>()
        .map_err(|_| format!("Invalid IP address format: {}", ip))?;

    // Only allow local/private IP addresses
    let is_local = match &parsed_ip {
        std::net::IpAddr::V4(addr) => {
            addr.is_private() || addr.is_loopback() || addr.is_link_local()
        }
        std::net::IpAddr::V6(addr) => addr.is_loopback() || addr.is_unique_local(),
    };

    if !is_local {
        return Err(format!(
            "Only local/private IP addresses allowed. Got: {}",
            parsed_ip
        ));
    }

    Ok(parsed_ip)
}

#[tauri::command]
async fn optimize_and_save_image(
    app: tauri::AppHandle,
    bytes: Vec<u8>,
    path: String,
    max_width: u32,
    max_height: u32,
    quality: u8,
) -> Result<(), String> {
    use std::path::{Component, Path};

    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal membaca app_data_dir: {}", e))?;
    let allowed_root = app_dir.join("jws-assets");
    let target_path = Path::new(&path);
    if target_path.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("Path gambar tidak boleh mengandung '..'".to_string());
    }
    if !target_path.starts_with(&allowed_root) {
        return Err("Path penyimpanan gambar harus berada di dalam direktori jws-assets".to_string());
    }

    tokio::task::spawn_blocking(move || {
        use image::GenericImageView;
        use std::fs::File;
        use std::io::BufWriter;

        // Load image from bytes
        let img = image::load_from_memory(&bytes)
            .map_err(|e| format!("Gagal memuat gambar: {}", e))?;

        let (width, height) = img.dimensions();

        // Calculate new dimensions if needed (maintain aspect ratio)
        let (new_width, new_height) = if width > max_width || height > max_height {
            let ratio_w = max_width as f32 / width as f32;
            let ratio_h = max_height as f32 / height as f32;
            let ratio = ratio_w.min(ratio_h);

            ((width as f32 * ratio) as u32, (height as f32 * ratio) as u32)
        } else {
            (width, height)
        };

        // Resize if necessary
        let resized = if new_width != width || new_height != height {
            img.resize(new_width, new_height, image::imageops::FilterType::Lanczos3)
        } else {
            img
        };

        // Ensure parent directory exists
        let dest_path = std::path::Path::new(&path);
        if let Some(parent) = dest_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| format!("Gagal membuat direktori: {}", e))?;
        }

        let tmp_name = format!(
            ".{}.tmp",
            dest_path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("image.jpg")
        );
        let tmp_path = dest_path
            .parent()
            .map(|p| p.join(&tmp_name))
            .unwrap_or_else(|| std::path::PathBuf::from(&tmp_name));

        // Save as JPEG to temp file, sync_all, then atomically rename
        {
            let file = File::create(&tmp_path).map_err(|e| format!("Gagal membuat file: {}", e))?;
            let mut writer = BufWriter::new(file);

            let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut writer, quality);
            encoder
                .encode_image(&resized)
                .map_err(|e| {
                    let _ = std::fs::remove_file(&tmp_path);
                    format!("Gagal encode JPEG: {}", e)
                })?;

            let inner_file = writer.into_inner().map_err(|e| {
                let _ = std::fs::remove_file(&tmp_path);
                format!("Gagal flush buffer gambar: {}", e)
            })?;
            let _ = inner_file.sync_all();
        }

        std::fs::rename(&tmp_path, dest_path).map_err(|e| {
            let _ = std::fs::remove_file(&tmp_path);
            format!("Gagal menyimpan gambar: {}", e)
        })?;

        #[cfg(unix)]
        if let Some(parent) = dest_path.parent() {
            if let Ok(dir_handle) = File::open(parent) {
                let _ = dir_handle.sync_all();
            }
        }

        Ok(())
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

/// Control relay (WiFi or USB Serial on Desktop: Linux, Windows, macOS)
#[tauri::command]
async fn control_relay(
    pin: u8,
    status: bool,
    mode: String,
    ip: String,
    port: String,
    baud: u32,
    board_profile: Option<String>,
) -> Result<(), String> {
    let profile = board_profile
        .as_deref()
        .unwrap_or("esp32")
        .trim()
        .to_lowercase();
    let max_pins: u8 = match profile.as_str() {
        "usb_relay" | "usb_relay_1" | "usb_relay_2" | "usb_hid" => 2,
        "wemos_d1" | "wemos_4" | "wemos_2" | "wemos" => 4,
        _ => 8,
    };

    if pin == 0 || pin > max_pins {
        return Err(format!(
            "Invalid pin: {}. Must be 1-{} for board profile '{}'",
            pin, max_pins, profile
        ));
    }

    if mode == "wifi" && profile != "usb_relay" {
        return send_wifi_relay(ip, pin, status).await;
    }

    use std::io::Write;

    let resolved_port = resolve_serial_port(&port)?;
    let mut serial_port = serialport::new(&resolved_port, baud)
        .timeout(std::time::Duration::from_millis(100))
        .open()
        .map_err(|e| format!("Failed to open port {}: {}", resolved_port, e))?;

    if profile == "usb_relay" {
        // LCUS 4-byte binary frame: [0xA0, pin, state, checksum]
        let state_byte: u8 = if status { 0x01 } else { 0x00 };
        let checksum: u8 = 0xA0u8.wrapping_add(pin).wrapping_add(state_byte);
        let frame = [0xA0u8, pin, state_byte, checksum];
        serial_port
            .write_all(&frame)
            .map_err(|e| format!("Failed to write USB relay frame: {}", e))?;
    } else {
        let cmd = format!("{}:{}\n", pin, if status { 1 } else { 0 });
        serial_port
            .write_all(cmd.as_bytes())
            .map_err(|e| format!("Failed to write to serial port: {}", e))?;
    }

    Ok(())
}

#[derive(serde::Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SerialPortInfo {
    port_name: String,
    port_type: String,
    label: String,
    vid: Option<u16>,
    pid: Option<u16>,
}

fn collect_serial_ports() -> Result<Vec<SerialPortInfo>, String> {
    let ports = serialport::available_ports()
        .map_err(|e| format!("Gagal memindai port serial: {}", e))?;

    let mut list: Vec<SerialPortInfo> = ports
        .into_iter()
        .map(|p| match p.port_type {
            serialport::SerialPortType::UsbPort(info) => {
                let desc = info
                    .product
                    .as_deref()
                    .or(info.manufacturer.as_deref())
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or("USB Serial");
                let label = format!(
                    "{} — {} ({:04X}:{:04X})",
                    p.port_name, desc, info.vid, info.pid
                );
                SerialPortInfo {
                    port_name: p.port_name,
                    port_type: "usb".to_string(),
                    label,
                    vid: Some(info.vid),
                    pid: Some(info.pid),
                }
            }
            serialport::SerialPortType::BluetoothPort => SerialPortInfo {
                label: format!("{} — Bluetooth", p.port_name),
                port_name: p.port_name,
                port_type: "bluetooth".to_string(),
                vid: None,
                pid: None,
            },
            serialport::SerialPortType::PciPort => SerialPortInfo {
                label: format!("{} — PCI/Onboard", p.port_name),
                port_name: p.port_name,
                port_type: "pci".to_string(),
                vid: None,
                pid: None,
            },
            serialport::SerialPortType::Unknown => SerialPortInfo {
                label: p.port_name.clone(),
                port_name: p.port_name,
                port_type: "unknown".to_string(),
                vid: None,
                pid: None,
            },
        })
        .collect();

    list.sort_by(|a, b| {
        let a_usb = a.port_type == "usb";
        let b_usb = b.port_type == "usb";
        b_usb.cmp(&a_usb).then_with(|| a.port_name.cmp(&b.port_name))
    });
    Ok(list)
}

fn resolve_serial_port(requested: &str) -> Result<String, String> {
    let trimmed = requested.trim();
    if trimmed.is_empty() || trimmed.eq_ignore_ascii_case("auto") {
        let ports = collect_serial_ports()?;
        return ports
            .into_iter()
            .next()
            .map(|p| p.port_name)
            .ok_or_else(|| "Tidak ada port USB Serial yang terdeteksi".to_string());
    }

    // On Linux, if a configured /dev/ttyUSB* or /dev/ttyACM* path no longer exists
    // (e.g. shifted to ttyUSB1 after replug), fall back to the first detected USB serial port.
    #[cfg(target_os = "linux")]
    if (trimmed.starts_with("/dev/ttyUSB") || trimmed.starts_with("/dev/ttyACM"))
        && !std::path::Path::new(trimmed).exists()
    {
        if let Ok(ports) = collect_serial_ports() {
            if let Some(usb_port) = ports.into_iter().find(|p| p.port_type == "usb") {
                return Ok(usb_port.port_name);
            }
        }
    }

    Ok(trimmed.to_string())
}

#[tauri::command]
fn list_serial_ports() -> Result<Vec<SerialPortInfo>, String> {
    collect_serial_ports()
}

fn is_private_or_local_ip(ip: &std::net::IpAddr) -> bool {
    crate::security::is_local_ip(ip) || ip.is_unspecified()
}

fn validate_public_https_url(raw_url: &str) -> Result<reqwest::Url, String> {
    let parsed = reqwest::Url::parse(raw_url.trim())
        .map_err(|e| format!("Format URL tidak valid: {}", e))?;
    if parsed.scheme() != "https" {
        return Err("URL wajib menggunakan protokol HTTPS".to_string());
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| "URL tidak memiliki host yang valid".to_string())?
        .trim_matches(|c| c == '[' || c == ']')
        .to_lowercase();
    if host == "localhost" || host.ends_with(".localhost") || host.ends_with(".local") {
        return Err("Host lokal tidak diizinkan untuk pengambilan data eksternal".to_string());
    }
    if let Ok(ip) = host.parse::<std::net::IpAddr>() {
        if is_private_or_local_ip(&ip) {
            return Err("Alamat IP internal/privat tidak diizinkan".to_string());
        }
    }
    Ok(parsed)
}

#[tauri::command]
async fn fetch_online_csv(url: String) -> Result<String, String> {
    const MAX_CSV_BYTES: usize = 5 * 1024 * 1024; // 5 MB cap
    let validated_url = validate_public_https_url(&url)?;

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() >= 5 {
                return attempt.error("Terlalu banyak redirect");
            }
            if attempt.url().scheme() != "https" {
                return attempt.error("Redirect ke non-HTTPS ditolak");
            }
            if let Some(host) = attempt.url().host_str() {
                let h = host.trim_matches(|c| c == '[' || c == ']').to_lowercase();
                if h == "localhost" || h.ends_with(".localhost") || h.ends_with(".local") {
                    return attempt.error("Redirect ke host lokal ditolak");
                }
                if let Ok(ip) = h.parse::<std::net::IpAddr>() {
                    if is_private_or_local_ip(&ip) {
                        return attempt.error("Redirect ke IP privat ditolak");
                    }
                }
            }
            attempt.follow()
        }))
        .user_agent("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    let mut response = client
        .get(validated_url)
        .header("Accept", "text/csv, text/plain, application/json, */*")
        .header("Cache-Control", "no-cache")
        .send()
        .await
        .map_err(|e| format!("Network error fetching URL: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("HTTP error {}", response.status()));
    }

    if let Some(len) = response.content_length() {
        if len > MAX_CSV_BYTES as u64 {
            return Err(format!("Ukuran data CSV melebihi batas maksimum ({} MB)", MAX_CSV_BYTES / (1024 * 1024)));
        }
    }

    let mut buf = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|e| format!("Failed reading response stream: {}", e))?
    {
        if buf.len() + chunk.len() > MAX_CSV_BYTES {
            return Err(format!("Ukuran data CSV melebihi batas maksimum ({} MB)", MAX_CSV_BYTES / (1024 * 1024)));
        }
        buf.extend_from_slice(&chunk);
    }

    String::from_utf8(buf).map_err(|e| format!("Data CSV bukan UTF-8 valid: {}", e))
}

/// Download a binary asset (audio/image pack file) via Rust reqwest (bypasses WebView CORS)
/// and save directly into `app_data_dir/<rel_path>`.
#[tauri::command]
async fn download_pack_asset(
    app: tauri::AppHandle,
    url: String,
    rel_path: String,
) -> Result<u64, String> {
    use std::io::Write;
    const MAX_PACK_ASSET_BYTES: u64 = 100 * 1024 * 1024; // 100 MB cap

    let validated_url = validate_public_https_url(&url)?;
    let clean_rel = rel_path.replace('\\', "/").trim_start_matches('/').to_string();
    if clean_rel.contains("..") || !clean_rel.starts_with("jws-assets/") {
        return Err(format!("Path target tidak valid: {}", rel_path));
    }

    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app_data_dir: {}", e))?;
    let dest_path = app_dir.join(&clean_rel);

    if let Some(parent) = dest_path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create directory {:?}: {}", parent, e))?;
    }

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(90))
        .user_agent("JWS-AlGaffar-Desktop/1.0")
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    let mut resp = client
        .get(validated_url)
        .send()
        .await
        .map_err(|e| format!("Gagal mengunduh {}: {}", url, e))?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {} saat mengunduh {}", resp.status(), url));
    }

    if let Some(len) = resp.content_length() {
        if len > MAX_PACK_ASSET_BYTES {
            return Err(format!("Ukuran file unduhan terlalu besar ({} byte)", len));
        }
    }

    let part_path = dest_path.with_extension("download.part");
    let mut part_file = std::fs::File::create(&part_path)
        .map_err(|e| format!("Gagal menyiapkan file sementara {:?}: {}", part_path, e))?;

    let mut total_bytes: u64 = 0;
    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| {
            let _ = std::fs::remove_file(&part_path);
            format!("Gagal membaca data unduhan: {}", e)
        })?
    {
        total_bytes += chunk.len() as u64;
        if total_bytes > MAX_PACK_ASSET_BYTES {
            drop(part_file);
            let _ = std::fs::remove_file(&part_path);
            return Err("Ukuran file unduhan melebihi batas aman 100 MB".to_string());
        }
        if let Err(e) = part_file.write_all(&chunk) {
            drop(part_file);
            let _ = std::fs::remove_file(&part_path);
            return Err(format!("Gagal menulis unduhan: {}", e));
        }
    }

    if total_bytes == 0 {
        drop(part_file);
        let _ = std::fs::remove_file(&part_path);
        return Err("File unduhan kosong (0 byte)".to_string());
    }

    let _ = part_file.flush();
    let _ = part_file.sync_all();
    drop(part_file);

    std::fs::rename(&part_path, &dest_path).map_err(|e| {
        let _ = std::fs::remove_file(&part_path);
        format!("Gagal menyimpan ke {:?}: {}", dest_path, e)
    })?;

    Ok(total_bytes)
}

#[tauri::command]
fn update_remote_status(status: serde_json::Value) {
    crate::server::update_status(status);
}

#[tauri::command]
fn system_reboot() -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("systemctl")
            .arg("reboot")
            .spawn()
            .map_err(|e| format!("Failed to reboot: {}", e))?;
        return Ok(());
    }
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("shutdown")
            .args(["/r", "/t", "0"])
            .spawn()
            .map_err(|e| format!("Failed to reboot: {}", e))?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("osascript")
            .args(["-e", "tell app \"System Events\" to restart"])
            .spawn()
            .map_err(|e| format!("Failed to reboot: {}", e))?;
        return Ok(());
    }
    #[cfg(not(any(target_os = "linux", target_os = "windows", target_os = "macos")))]
    {
        Err("System reboot is not supported on this platform".to_string())
    }
}

#[tauri::command]
fn system_shutdown() -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("systemctl")
            .arg("poweroff")
            .spawn()
            .map_err(|e| format!("Failed to shutdown: {}", e))?;
        return Ok(());
    }
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("shutdown")
            .args(["/s", "/t", "0"])
            .spawn()
            .map_err(|e| format!("Failed to shutdown: {}", e))?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("osascript")
            .args(["-e", "tell app \"System Events\" to shut down"])
            .spawn()
            .map_err(|e| format!("Failed to shutdown: {}", e))?;
        return Ok(());
    }
    #[cfg(not(any(target_os = "linux", target_os = "windows", target_os = "macos")))]
    {
        Err("System shutdown is not supported on this platform".to_string())
    }
}

/// Cleanly terminate current instance and relaunch updated binary after ports are freed
#[tauri::command]
fn relaunch_after_update(app: tauri::AppHandle) -> Result<(), String> {
    if let Ok(app_data_dir) = app.path().app_data_dir() {
        purge_webview_http_caches(&app_data_dir);
    }

    let raw_exe = std::env::current_exe()
        .map_err(|e| format!("Failed to resolve executable path: {}", e))?;

    #[cfg(target_os = "linux")]
    let exe_path = {
        let link_str = std::fs::read_link("/proc/self/exe")
            .unwrap_or_else(|_| raw_exe.clone())
            .to_string_lossy()
            .to_string();
        let cleaned = link_str.strip_suffix(" (deleted)").unwrap_or(&link_str);
        std::path::PathBuf::from(cleaned)
    };

    #[cfg(not(target_os = "linux"))]
    let exe_path = raw_exe;

    #[cfg(unix)]
    {
        std::process::Command::new("sh")
            .arg("-c")
            .arg("sleep 1; exec \"$1\"")
            .arg("jws-relaunch")
            .arg(&exe_path)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
            .map_err(|e| format!("Failed to schedule relaunch: {}", e))?;
    }

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("powershell")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-WindowStyle",
                "Hidden",
                "-Command",
                "Start-Sleep -Seconds 1; Start-Process -FilePath $env:JWS_RELAUNCH_EXE",
            ])
            .env("JWS_RELAUNCH_EXE", &exe_path)
            .creation_flags(CREATE_NO_WINDOW)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
            .map_err(|e| format!("Failed to schedule relaunch: {}", e))?;
    }

    std::thread::spawn(|| {
        std::thread::sleep(std::time::Duration::from_millis(150));
        std::process::exit(0);
    });

    Ok(())
}

/// Remove only HTTP/ServiceWorker caches while preserving settings.json, localstorage, remote_token, and jws-assets
fn purge_webview_http_caches(app_data_dir: &std::path::Path) {
    for cache_subdir in ["WebKitCache", "CacheStorage", "serviceworkers"] {
        let target = app_data_dir.join(cache_subdir);
        if target.exists() {
            let _ = std::fs::remove_dir_all(&target);
        }
    }
}

/// Wipe stale WebKit HTTP caches automatically whenever binary version changes
fn sync_version_and_clean_stale_caches(app_data_dir: &std::path::Path) {
    let current_ver = env!("CARGO_PKG_VERSION");
    let marker = app_data_dir.join(".last_app_version");
    let prev_ver = std::fs::read_to_string(&marker).unwrap_or_default();
    if prev_ver.trim() != current_ver {
        purge_webview_http_caches(app_data_dir);
        let _ = std::fs::create_dir_all(app_data_dir);
        let _ = std::fs::write(&marker, current_ver);
    }
}

/// Terminate any lingering previous `jws-algaffar` instance and wait until localhost port is free
fn ensure_clean_single_instance_ports() {
    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::MetadataExt;
        let my_pid = std::process::id();
        let my_uid = std::fs::metadata("/proc/self").map(|m| m.uid()).ok();

        if let Ok(entries) = std::fs::read_dir("/proc") {
            let mut stale_pids = Vec::new();
            for entry in entries.flatten() {
                let name = entry.file_name();
                let Some(pid_str) = name.to_str() else { continue };
                let Ok(pid) = pid_str.parse::<u32>() else { continue };
                if pid == my_pid {
                    continue;
                }
                if let (Some(uid), Ok(meta)) = (my_uid, entry.metadata()) {
                    if meta.uid() != uid {
                        continue;
                    }
                }
                let comm_path = entry.path().join("comm");
                if let Ok(comm) = std::fs::read_to_string(comm_path) {
                    if comm.trim() == "jws-algaffar" {
                        stale_pids.push(pid);
                    }
                }
            }

            if !stale_pids.is_empty() {
                for pid in &stale_pids {
                    let _ = std::process::Command::new("kill")
                        .args(["-15", &pid.to_string()])
                        .status();
                }
                for _ in 0..8 {
                    if stale_pids
                        .iter()
                        .all(|pid| !std::path::Path::new(&format!("/proc/{}", pid)).exists())
                    {
                        break;
                    }
                    std::thread::sleep(std::time::Duration::from_millis(100));
                }
                for pid in &stale_pids {
                    if std::path::Path::new(&format!("/proc/{}", pid)).exists() {
                        let _ = std::process::Command::new("kill")
                            .args(["-9", &pid.to_string()])
                            .status();
                    }
                }
            }
        }

        // Pre-clean Linux WebKitGTK cache before Builder starts if app version changed
        let data_base = std::env::var_os("XDG_DATA_HOME")
            .map(std::path::PathBuf::from)
            .or_else(|| {
                std::env::var_os("HOME")
                    .map(|h| std::path::PathBuf::from(h).join(".local/share"))
            });
        if let Some(base) = data_base {
            sync_version_and_clean_stale_caches(&base.join("id.algaffar.jwsdesktop"));
        }
    }

    // Wait up to 3 seconds until 127.0.0.1:LOCALHOST_PORT is free before spawning localhost server
    for _ in 0..30 {
        if let Ok(listener) = std::net::TcpListener::bind(("127.0.0.1", LOCALHOST_PORT)) {
            drop(listener);
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(100));
    }
}

// ============================================================================
// APPLICATION SETUP
// ============================================================================

/// Main application entry point (Desktop: Linux, Windows, macOS)
pub fn run() {
    // Muat variabel environment dari .env jika ada
    dotenvy::dotenv().ok();

    if cfg!(not(debug_assertions)) {
        ensure_clean_single_instance_ports();
    }

    let builder = tauri::Builder::default()
        .plugin(
            tauri_plugin_localhost::Builder::new(LOCALHOST_PORT)
                .host("127.0.0.1")
                .build(),
        )
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init());

    // Desktop-only plugins
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        if shortcut.matches(
                            tauri_plugin_global_shortcut::Modifiers::CONTROL,
                            tauri_plugin_global_shortcut::Code::KeyG,
                        ) {
                            handle_fullscreen_toggle(app);
                        }
                    }
                })
                .build(),
        );

    builder
        .setup(move |app| {
            // Load/create persistent remote token, verify settings.json integrity, & clean stale WebView HTTP cache on version upgrade
            if let Ok(dir) = app.path().app_data_dir() {
                sync_version_and_clean_stale_caches(&dir);
                let _ = storage::ensure_settings_integrity_in_dir(&dir);
                server::init_remote_token(&dir);
            }

            // Ensure main window is visible and focused on Desktop (Windows/Linux/macOS)
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();

                // Navigate main window to explicit IPv4 localhost URL in production (fixes YouTube Error 153 & avoids IPv6/IPv4 split-brain)
                if cfg!(not(debug_assertions)) {
                    let url_str = format!("http://127.0.0.1:{}", LOCALHOST_PORT);
                    if let Ok(url) = url_str.parse() {
                        let _ = window.navigate(url);
                    } else {
                        eprintln!("Failed to parse production localhost URL: {}", url_str);
                    }
                }
            }

            // Start HTTP server
            let handle = app.handle().clone();
            server::start(handle);

            // Initialize audio
            let audio_state = audio::init(app.handle().clone());
            app.manage(audio_state);

            // Register Ctrl+G shortcut
            #[cfg(desktop)]
            {
                let ctrl_g = tauri_plugin_global_shortcut::Shortcut::new(
                    Some(tauri_plugin_global_shortcut::Modifiers::CONTROL),
                    tauri_plugin_global_shortcut::Code::KeyG,
                );
                if let Err(e) = app.handle().global_shortcut().register(ctrl_g) {
                    eprintln!("Failed to register shortcut: {}", e);
                }
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            get_local_ip,
            get_remote_token,
            control_relay,
            list_serial_ports,
            play_audio,
            stop_audio,
            set_audio_volume,
            play_beep,
            backup::create_backup,
            backup::restore_backup,
            update_remote_status,
            optimize_and_save_image,
            system_reboot,
            system_shutdown,
            usb::get_usb_drives,
            usb::scan_usb_audio,
            usb::import_usb_audio,
            usb::save_asset_chunk,
            fetch_online_csv,
            download_pack_asset,
            relaunch_after_update,
            wifi::get_wifi_status,
            wifi::scan_wifi_networks,
            wifi::connect_wifi,
            wifi::disconnect_wifi,
            wifi::set_wifi_enabled,
            wifi::list_saved_wifi_profiles,
            wifi::forget_wifi_profile,
            wifi::open_os_wifi_settings,
            storage::inspect_media_storage,
            storage::clean_orphan_media,
            storage::backup_settings_atomic,
            storage::recover_settings_from_backup
        ])
        .run(tauri::generate_context!())
        .map_err(|e| {
            eprintln!("Fatal error: {}", e);
            e
        })
        .expect("error while running tauri application");
}

/// Handle fullscreen toggle shortcut
#[cfg(desktop)]
fn handle_fullscreen_toggle(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let is_minimized = window.is_minimized().unwrap_or(false);
        if is_minimized {
            let _ = window.unminimize();
            let _ = window.set_focus();
            let _ = window.set_fullscreen(true);
        } else {
            let _ = window.set_fullscreen(false);
            let _ = window.minimize();
        }
    }
}
