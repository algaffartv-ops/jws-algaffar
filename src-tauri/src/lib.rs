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
mod usb;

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
    bytes: Vec<u8>,
    path: String,
    max_width: u32,
    max_height: u32,
    quality: u8,
) -> Result<(), String> {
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
        if let Some(parent) = std::path::Path::new(&path).parent() {
            std::fs::create_dir_all(parent).map_err(|e| format!("Gagal membuat direktori: {}", e))?;
        }

        // Save as JPEG with specified quality
        let file = File::create(&path).map_err(|e| format!("Gagal membuat file: {}", e))?;
        let mut writer = BufWriter::new(file);

        let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut writer, quality);
        encoder
            .encode_image(&resized)
            .map_err(|e| format!("Gagal encode JPEG: {}", e))?;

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
) -> Result<(), String> {
    if mode == "wifi" {
        return send_wifi_relay(ip, pin, status).await;
    }

    // USB Serial mode
    if pin == 0 || pin > 8 {
        return Err(format!("Invalid pin: {}. Must be 1-8", pin));
    }

    use std::io::Write;

    let mut serial_port = serialport::new(&port, baud)
        .timeout(std::time::Duration::from_millis(100))
        .open()
        .map_err(|e| format!("Failed to open port {}: {}", port, e))?;

    let cmd = format!("{}:{}\n", pin, if status { 1 } else { 0 });
    serial_port
        .write_all(cmd.as_bytes())
        .map_err(|e| format!("Failed to write to serial port: {}", e))?;

    Ok(())
}

#[tauri::command]
async fn fetch_online_csv(url: String) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .user_agent("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    let response = client
        .get(&url)
        .header("Accept", "text/csv, text/plain, application/json, */*")
        .header("Cache-Control", "no-cache")
        .send()
        .await
        .map_err(|e| format!("Network error fetching URL: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("HTTP error {}", response.status()));
    }

    response
        .text()
        .await
        .map_err(|e| format!("Failed to read response text: {}", e))
}

/// Download a binary asset (audio/image pack file) via Rust reqwest (bypasses WebView CORS)
/// and save directly into `app_data_dir/<rel_path>`.
#[tauri::command]
async fn download_pack_asset(
    app: tauri::AppHandle,
    url: String,
    rel_path: String,
) -> Result<u64, String> {
    if !url.starts_with("https://") {
        return Err("URL aset wajib menggunakan HTTPS".to_string());
    }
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

    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Gagal mengunduh {}: {}", url, e))?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {} saat mengunduh {}", resp.status(), url));
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Gagal membaca data unduhan: {}", e))?;

    if bytes.is_empty() {
        return Err("File unduhan kosong (0 byte)".to_string());
    }

    std::fs::write(&dest_path, &bytes)
        .map_err(|e| format!("Gagal menyimpan ke {:?}: {}", dest_path, e))?;

    Ok(bytes.len() as u64)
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

// ============================================================================
// APPLICATION SETUP
// ============================================================================

/// Main application entry point (Desktop: Linux, Windows, macOS)
pub fn run() {
    // Muat variabel environment dari .env jika ada
    dotenvy::dotenv().ok();

    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_localhost::Builder::new(LOCALHOST_PORT).build())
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
            // Ensure main window is visible and focused on Desktop (Windows/Linux/macOS)
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();

                // Navigate main window to localhost URL in production (fixes YouTube Error 153)
                if cfg!(not(debug_assertions)) {
                    let url_str = format!("http://localhost:{}", LOCALHOST_PORT);
                    if let Ok(url) = url_str.parse() {
                        let _ = window.navigate(url);
                    } else {
                        eprintln!("Failed to parse production localhost URL: {}", url_str);
                    }
                }
            }

            // Load/create persistent remote token before server & UI use it
            if let Ok(dir) = app.path().app_data_dir() {
                server::init_remote_token(&dir);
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
            download_pack_asset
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
