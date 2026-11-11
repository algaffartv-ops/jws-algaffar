//! JWS React TV - Tauri Application
//!
//! A smart TV display system for prayer schedules with remote control capabilities.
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

/// Control relay (WiFi or Serial)
#[tauri::command]
async fn control_relay(
    pin: u8,
    status: bool,
    mode: String,
    ip: String,
    port: String,
    baud: u32,
) -> Result<(), String> {
    // Android: Always use WiFi
    #[cfg(target_os = "android")]
    {
        let _ = (mode, port, baud);
        return send_wifi_relay(ip, pin, status).await;
    }

    // Desktop: WiFi or Serial
    #[cfg(not(target_os = "android"))]
    {
        if mode == "wifi" {
            return send_wifi_relay(ip, pin, status).await;
        }

        // Serial mode
        if pin == 0 || pin > 8 {
            return Err(format!("Invalid pin: {}. Must be 1-8", pin));
        }

        #[cfg(not(target_os = "android"))]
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
}

#[tauri::command]
async fn fetch_online_csv(url: String) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .user_agent("Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36")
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
    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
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
    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    {
        Err("System shutdown is not supported on this platform".to_string())
    }
}

// ============================================================================
// APPLICATION SETUP
// ============================================================================

/// Main application entry point
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Muat variabel environment dari .env jika ada
    dotenvy::dotenv().ok();

    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_localhost::Builder::new(LOCALHOST_PORT).build())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init());

    // Desktop-only plugins
    #[cfg(desktop)]
    let builder = builder.plugin(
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
            // Navigate main window to localhost URL (fixes YouTube Error 153 on Linux)
            // Only in production - in dev mode, Vite dev server (port 1420) is used instead
            if cfg!(not(debug_assertions)) {
                if let Some(window) = app.get_webview_window("main") {
                    let url_str = format!("http://localhost:{}", LOCALHOST_PORT);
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
            fetch_online_csv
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
