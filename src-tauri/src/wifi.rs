//! System Wi-Fi management commands across Linux (`nmcli`), Windows (`netsh`), and macOS (`networksetup`).

use local_ip_address::local_ip;
use serde::Serialize;
use std::collections::HashMap;
use std::process::Command;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WifiStatus {
    pub supported: bool,
    pub wifi_enabled: bool,
    pub connected: bool,
    pub ssid: Option<String>,
    pub signal: Option<u8>,
    pub ip_address: Option<String>,
    pub interface_name: Option<String>,
    pub backend: String,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WifiNetwork {
    pub ssid: String,
    pub signal: u8,
    pub security: String,
    pub in_use: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedWifiProfile {
    pub name: String,
    pub autoconnect: bool,
    pub active: bool,
}

#[allow(dead_code)]
fn parse_nmcli_saved_profiles(stdout: &str) -> Vec<SavedWifiProfile> {
    let mut by_name: HashMap<String, SavedWifiProfile> = HashMap::new();
    for raw_line in stdout.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        let parts = split_nmcli_terse_line(line);
        if parts.len() < 4 {
            continue;
        }
        let conn_type = parts[1].trim();
        if conn_type != "802-11-wireless" && conn_type != "wifi" {
            continue;
        }
        let name = parts[0].trim().to_string();
        if name.is_empty() {
            continue;
        }
        let autoconnect = parts[2].trim().eq_ignore_ascii_case("yes");
        let active = parts[3].trim().eq_ignore_ascii_case("yes");
        match by_name.get_mut(&name) {
            Some(existing) => {
                existing.active = existing.active || active;
                existing.autoconnect = existing.autoconnect || autoconnect;
            }
            None => {
                by_name.insert(
                    name.clone(),
                    SavedWifiProfile {
                        name,
                        autoconnect,
                        active,
                    },
                );
            }
        }
    }
    let mut profiles: Vec<SavedWifiProfile> = by_name.into_values().collect();
    profiles.sort_by(|a, b| b.active.cmp(&a.active).then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    profiles
}

fn current_local_ip() -> Option<String> {
    local_ip().ok().map(|ip| ip.to_string())
}

#[allow(dead_code)]
fn split_nmcli_terse_line(line: &str) -> Vec<String> {
    let mut fields = Vec::new();
    let mut current = String::new();
    let mut chars = line.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\\' {
            if let Some(&next) = chars.peek() {
                if next == ':' || next == '\\' {
                    current.push(next);
                    chars.next();
                    continue;
                }
            }
            current.push(c);
        } else if c == ':' {
            fields.push(std::mem::take(&mut current));
        } else {
            current.push(c);
        }
    }
    fields.push(current);
    fields
}

#[allow(dead_code)]
fn parse_nmcli_wifi_list(stdout: &str) -> Vec<WifiNetwork> {
    let mut by_ssid: HashMap<String, WifiNetwork> = HashMap::new();
    for raw_line in stdout.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        let parts = split_nmcli_terse_line(line);
        if parts.len() < 4 {
            continue;
        }
        let in_use = parts[0].trim() == "*" || parts[0].trim().eq_ignore_ascii_case("yes");
        let ssid = parts[1].trim().to_string();
        if ssid.is_empty() || ssid == "--" {
            continue;
        }
        let signal = parts[2].trim().parse::<u8>().unwrap_or(0).min(100);
        let security = parts[3].trim().to_string();

        match by_ssid.get_mut(&ssid) {
            Some(existing) => {
                if in_use {
                    existing.in_use = true;
                }
                if signal > existing.signal {
                    existing.signal = signal;
                    if !security.is_empty() {
                        existing.security = security;
                    }
                }
            }
            None => {
                by_ssid.insert(
                    ssid.clone(),
                    WifiNetwork {
                        ssid,
                        signal,
                        security: if security.is_empty() || security == "--" {
                            "Terbuka".to_string()
                        } else {
                            security
                        },
                        in_use,
                    },
                );
            }
        }
    }

    let mut list: Vec<WifiNetwork> = by_ssid.into_values().collect();
    list.sort_by(|a, b| b.in_use.cmp(&a.in_use).then_with(|| b.signal.cmp(&a.signal)));
    list
}

#[cfg(target_os = "linux")]
fn linux_wifi_interface() -> Option<String> {
    let output = Command::new("nmcli")
        .args(["-t", "-f", "TYPE,DEVICE,STATE", "dev"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut fallback: Option<String> = None;
    for line in stdout.lines() {
        let parts = split_nmcli_terse_line(line.trim());
        if parts.len() >= 3 && parts[0] == "wifi" {
            let dev = parts[1].trim().to_string();
            if parts[2] == "connected" {
                return Some(dev);
            }
            if fallback.is_none() && !dev.is_empty() {
                fallback = Some(dev);
            }
        }
    }
    fallback
}

#[cfg(target_os = "linux")]
fn get_wifi_status_impl() -> WifiStatus {
    let radio_out = Command::new("nmcli").args(["radio", "wifi"]).output();
    let (supported, wifi_enabled, err) = match radio_out {
        Ok(out) if out.status.success() => {
            let val = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
            (true, val == "enabled", None)
        }
        Ok(out) => {
            let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
            (
                false,
                false,
                Some(if stderr.is_empty() {
                    "NetworkManager (nmcli) tidak tersedia".to_string()
                } else {
                    stderr
                }),
            )
        }
        Err(e) => (
            false,
            false,
            Some(format!("Perintah nmcli tidak ditemukan: {}", e)),
        ),
    };

    if !supported {
        return WifiStatus {
            supported: false,
            wifi_enabled: false,
            connected: false,
            ssid: None,
            signal: None,
            ip_address: current_local_ip(),
            interface_name: None,
            backend: "nmcli".to_string(),
            error: err,
        };
    }

    let interface_name = linux_wifi_interface();
    let mut connected_ssid: Option<String> = None;
    let mut connected_signal: Option<u8> = None;

    if wifi_enabled {
        if let Ok(list_out) = Command::new("nmcli")
            .args(["-t", "-f", "ACTIVE,SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "no"])
            .output()
        {
            if list_out.status.success() {
                let networks = parse_nmcli_wifi_list(&String::from_utf8_lossy(&list_out.stdout));
                if let Some(active) = networks.into_iter().find(|n| n.in_use) {
                    connected_ssid = Some(active.ssid);
                    connected_signal = Some(active.signal);
                }
            }
        }
    }

    WifiStatus {
        supported: true,
        wifi_enabled,
        connected: connected_ssid.is_some(),
        ssid: connected_ssid,
        signal: connected_signal,
        ip_address: current_local_ip(),
        interface_name,
        backend: "nmcli".to_string(),
        error: None,
    }
}

#[cfg(target_os = "linux")]
fn scan_wifi_networks_impl() -> Result<Vec<WifiNetwork>, String> {
    let output = Command::new("nmcli")
        .args(["-t", "-f", "ACTIVE,SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "yes"])
        .output()
        .map_err(|e| format!("Gagal memindai Wi-Fi dengan nmcli: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Gagal memindai jaringan Wi-Fi".to_string()
        } else {
            stderr
        });
    }

    Ok(parse_nmcli_wifi_list(&String::from_utf8_lossy(&output.stdout)))
}

#[cfg(target_os = "linux")]
fn connect_wifi_impl(ssid: &str, password: Option<&str>) -> Result<WifiStatus, String> {
    if password.map(|p| p.is_empty()).unwrap_or(true) {
        if let Ok(saved_out) = Command::new("nmcli")
            .args(["connection", "up", ssid])
            .output()
        {
            if saved_out.status.success() {
                return Ok(get_wifi_status_impl());
            }
        }
    }

    let mut cmd = Command::new("nmcli");
    cmd.args(["dev", "wifi", "connect", ssid]);
    if let Some(pw) = password {
        if !pw.is_empty() {
            cmd.args(["password", pw]);
        }
    }

    let output = cmd
        .output()
        .map_err(|e| format!("Gagal menjalankan nmcli connect: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
        return Err(if !stderr.is_empty() {
            stderr
        } else if !stdout.is_empty() {
            stdout
        } else {
            format!("Gagal menghubungkan ke '{}'", ssid)
        });
    }

    Ok(get_wifi_status_impl())
}

#[cfg(target_os = "linux")]
fn disconnect_wifi_impl(interface_name: Option<&str>) -> Result<WifiStatus, String> {
    let iface = interface_name
        .map(|s| s.to_string())
        .or_else(linux_wifi_interface)
        .ok_or_else(|| "Interface Wi-Fi tidak ditemukan".to_string())?;

    let output = Command::new("nmcli")
        .args(["dev", "disconnect", &iface])
        .output()
        .map_err(|e| format!("Gagal memutuskan Wi-Fi: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Gagal memutuskan koneksi Wi-Fi".to_string()
        } else {
            stderr
        });
    }

    Ok(get_wifi_status_impl())
}

#[cfg(target_os = "linux")]
fn set_wifi_enabled_impl(enabled: bool) -> Result<WifiStatus, String> {
    let state = if enabled { "on" } else { "off" };
    let output = Command::new("nmcli")
        .args(["radio", "wifi", state])
        .output()
        .map_err(|e| format!("Gagal mengubah status radio Wi-Fi: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Gagal mengubah status radio Wi-Fi".to_string()
        } else {
            stderr
        });
    }

    Ok(get_wifi_status_impl())
}

#[cfg(target_os = "linux")]
fn list_saved_wifi_profiles_impl() -> Result<Vec<SavedWifiProfile>, String> {
    let output = Command::new("nmcli")
        .args(["-t", "-f", "NAME,TYPE,AUTOCONNECT,ACTIVE", "connection", "show"])
        .output()
        .map_err(|e| format!("Gagal membaca profil Wi-Fi tersimpan: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Gagal membaca profil Wi-Fi tersimpan".to_string()
        } else {
            stderr
        });
    }

    Ok(parse_nmcli_saved_profiles(&String::from_utf8_lossy(&output.stdout)))
}

#[cfg(target_os = "linux")]
fn forget_wifi_profile_impl(profile_name: &str) -> Result<Vec<SavedWifiProfile>, String> {
    let output = Command::new("nmcli")
        .args(["connection", "delete", "id", profile_name])
        .output()
        .map_err(|e| format!("Gagal menghapus profil Wi-Fi '{}': {}", profile_name, e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            format!("Gagal melupakan jaringan '{}'", profile_name)
        } else {
            stderr
        });
    }

    list_saved_wifi_profiles_impl()
}

#[cfg(target_os = "linux")]
fn open_os_wifi_settings_impl() -> Result<(), String> {
    let candidates: [(&str, &[&str]); 5] = [
        ("gnome-control-center", &["wifi"]),
        ("nm-connection-editor", &[]),
        ("plasma-open-settings", &["kcm_networkmanagement"]),
        ("xfce4-settings-manager", &[]),
        ("xdg-open", &["network://"]),
    ];

    for (program, args) in candidates {
        if Command::new(program).args(args).spawn().is_ok() {
            return Ok(());
        }
    }

    Err("Tidak ditemukan aplikasi pengaturan jaringan OS (gnome-control-center / nm-connection-editor).".to_string())
}

#[cfg(target_os = "windows")]
fn get_wifi_status_impl() -> WifiStatus {
    let out = Command::new("netsh")
        .args(["wlan", "show", "interfaces"])
        .output();
    match out {
        Ok(o) if o.status.success() => {
            let txt = String::from_utf8_lossy(&o.stdout);
            let mut ssid: Option<String> = None;
            let mut signal: Option<u8> = None;
            let mut iface: Option<String> = None;
            let mut connected = false;
            for line in txt.lines() {
                if let Some((k, v)) = line.split_once(':') {
                    let key = k.trim().to_lowercase();
                    let val = v.trim().to_string();
                    let val_low = val.to_lowercase();
                    if (key == "name" || key == "nama") && iface.is_none() {
                        iface = Some(val);
                    } else if (key == "state" || key == "status" || key == "keadaan")
                        && ((val_low.contains("connected") && !val_low.contains("dis"))
                            || val_low.contains("tersambung")
                            || val_low.contains("terhubung"))
                    {
                        connected = true;
                    } else if key == "ssid" && !val.is_empty() {
                        ssid = Some(val);
                    } else if key == "signal" || key == "sinyal" {
                        signal = val.trim_end_matches('%').trim().parse::<u8>().ok();
                    }
                }
            }
            WifiStatus {
                supported: true,
                wifi_enabled: true,
                connected,
                ssid: if connected { ssid } else { None },
                signal: if connected { signal } else { None },
                ip_address: current_local_ip(),
                interface_name: iface,
                backend: "netsh".to_string(),
                error: None,
            }
        }
        Ok(o) => WifiStatus {
            supported: false,
            wifi_enabled: false,
            connected: false,
            ssid: None,
            signal: None,
            ip_address: current_local_ip(),
            interface_name: None,
            backend: "netsh".to_string(),
            error: Some(String::from_utf8_lossy(&o.stderr).trim().to_string()),
        },
        Err(e) => WifiStatus {
            supported: false,
            wifi_enabled: false,
            connected: false,
            ssid: None,
            signal: None,
            ip_address: current_local_ip(),
            interface_name: None,
            backend: "netsh".to_string(),
            error: Some(e.to_string()),
        },
    }
}

#[cfg(target_os = "windows")]
fn scan_wifi_networks_impl() -> Result<Vec<WifiNetwork>, String> {
    let status = get_wifi_status_impl();
    let out = Command::new("netsh")
        .args(["wlan", "show", "networks", "mode=bssid"])
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    let txt = String::from_utf8_lossy(&out.stdout);
    let mut nets: Vec<WifiNetwork> = Vec::new();
    let mut cur_ssid: Option<String> = None;
    let mut cur_sec = String::from("WPA2");
    let mut cur_sig: u8 = 0;

    let flush = |ssid: &mut Option<String>, sec: &mut String, sig: &mut u8, list: &mut Vec<WifiNetwork>| {
        if let Some(s) = ssid.take() {
            if !s.is_empty() {
                let in_use = status.ssid.as_deref() == Some(s.as_str());
                list.push(WifiNetwork {
                    ssid: s,
                    signal: *sig,
                    security: sec.clone(),
                    in_use,
                });
            }
        }
        *sec = String::from("WPA2");
        *sig = 0;
    };

    for line in txt.lines() {
        let trimmed = line.trim();
        if trimmed.starts_with("SSID ") {
            flush(&mut cur_ssid, &mut cur_sec, &mut cur_sig, &mut nets);
            if let Some((_, val)) = trimmed.split_once(':') {
                cur_ssid = Some(val.trim().to_string());
            }
        } else if trimmed.starts_with("Authentication") || trimmed.starts_with("Autentikasi") {
            if let Some((_, val)) = trimmed.split_once(':') {
                cur_sec = val.trim().to_string();
            }
        } else if trimmed.starts_with("Signal") || trimmed.starts_with("Sinyal") {
            if let Some((_, val)) = trimmed.split_once(':') {
                if let Ok(pct) = val.trim().trim_end_matches('%').trim().parse::<u8>() {
                    if pct > cur_sig {
                        cur_sig = pct;
                    }
                }
            }
        }
    }
    flush(&mut cur_ssid, &mut cur_sec, &mut cur_sig, &mut nets);
    nets.sort_by(|a, b| b.in_use.cmp(&a.in_use).then_with(|| b.signal.cmp(&a.signal)));
    Ok(nets)
}

#[cfg(target_os = "windows")]
fn connect_wifi_impl(ssid: &str, password: Option<&str>) -> Result<WifiStatus, String> {
    if let Some(pw) = password {
        if !pw.is_empty() {
            let escaped_ssid = ssid
                .replace('&', "&amp;")
                .replace('<', "&lt;")
                .replace('>', "&gt;")
                .replace('"', "&quot;")
                .replace('\'', "&apos;");
            let escaped_pw = pw
                .replace('&', "&amp;")
                .replace('<', "&lt;")
                .replace('>', "&gt;")
                .replace('"', "&quot;")
                .replace('\'', "&apos;");
            let profile_xml = format!(
                r#"<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1">
  <name>{ssid}</name>
  <SSIDConfig><SSID><name>{ssid}</name></SSID></SSIDConfig>
  <connectionType>ESS</connectionType>
  <connectionMode>auto</connectionMode>
  <MSM><security>
    <authEncryption><authentication>WPA2PSK</authentication><encryption>AES</encryption><useOneX>false</useOneX></authEncryption>
    <sharedKey><keyType>passPhrase</keyType><protected>false</protected><keyMaterial>{pw}</keyMaterial></sharedKey>
  </security></MSM>
</WLANProfile>"#,
                ssid = escaped_ssid,
                pw = escaped_pw
            );
            let temp_path = std::env::temp_dir().join(format!(
                "jws_wifi_profile_{}.xml",
                std::process::id()
            ));
            let xml_len = profile_xml.len();
            std::fs::write(&temp_path, profile_xml).map_err(|e| e.to_string())?;
            let path_str = temp_path.to_string_lossy().to_string();
            let _ = Command::new("netsh")
                .args(["wlan", "add", "profile", &format!("filename={}", path_str)])
                .output();
            // Zero-wipe temporary XML buffer before deletion so plaintext WPA key does not linger
            let _ = std::fs::write(&temp_path, vec![0u8; xml_len]);
            let _ = std::fs::remove_file(&temp_path);
        }
    }

    let out = Command::new("netsh")
        .args(["wlan", "connect", &format!("name={}", ssid), &format!("ssid={}", ssid)])
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stdout).trim().to_string());
    }
    Ok(get_wifi_status_impl())
}

#[cfg(target_os = "windows")]
fn disconnect_wifi_impl(_interface_name: Option<&str>) -> Result<WifiStatus, String> {
    let out = Command::new("netsh")
        .args(["wlan", "disconnect"])
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    Ok(get_wifi_status_impl())
}

#[cfg(target_os = "windows")]
fn set_wifi_enabled_impl(_enabled: bool) -> Result<WifiStatus, String> {
    Err("Pengaturan on/off radio Wi-Fi di Windows dilakukan melalui Settings OS.".to_string())
}

#[cfg(target_os = "windows")]
fn list_saved_wifi_profiles_impl() -> Result<Vec<SavedWifiProfile>, String> {
    let status = get_wifi_status_impl();
    let out = Command::new("netsh")
        .args(["wlan", "show", "profiles"])
        .output()
        .map_err(|e| format!("Gagal membaca profil Wi-Fi Windows: {}", e))?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    let txt = String::from_utf8_lossy(&out.stdout);
    let mut profiles: Vec<SavedWifiProfile> = Vec::new();
    for line in txt.lines() {
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim().to_lowercase();
            let val = v.trim().to_string();
            if !val.is_empty() && (key.contains("profile") || key.contains("profil")) {
                let active = status.ssid.as_deref() == Some(val.as_str());
                if !profiles.iter().any(|p| p.name == val) {
                    profiles.push(SavedWifiProfile {
                        name: val,
                        autoconnect: true,
                        active,
                    });
                }
            }
        }
    }
    profiles.sort_by(|a, b| b.active.cmp(&a.active).then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    Ok(profiles)
}

#[cfg(target_os = "windows")]
fn forget_wifi_profile_impl(profile_name: &str) -> Result<Vec<SavedWifiProfile>, String> {
    let out = Command::new("netsh")
        .args(["wlan", "delete", "profile", &format!("name={}", profile_name)])
        .output()
        .map_err(|e| format!("Gagal menghapus profil Wi-Fi Windows: {}", e))?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stdout).trim().to_string());
    }
    list_saved_wifi_profiles_impl()
}

#[cfg(target_os = "windows")]
fn open_os_wifi_settings_impl() -> Result<(), String> {
    Command::new("explorer")
        .arg("ms-settings:network-wifi")
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Gagal membuka Windows Wi-Fi Settings: {}", e))
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn get_wifi_status_impl() -> WifiStatus {
    WifiStatus {
        supported: false,
        wifi_enabled: false,
        connected: false,
        ssid: None,
        signal: None,
        ip_address: current_local_ip(),
        interface_name: None,
        backend: "system".to_string(),
        error: Some("Gunakan pengaturan jaringan sistem pada platform ini.".to_string()),
    }
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn scan_wifi_networks_impl() -> Result<Vec<WifiNetwork>, String> {
    Err("Pemindaian Wi-Fi otomatis hanya tersedia di Linux (nmcli) & Windows.".to_string())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn connect_wifi_impl(_ssid: &str, _password: Option<&str>) -> Result<WifiStatus, String> {
    Err("Koneksi Wi-Fi langsung belum didukung di platform ini.".to_string())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn disconnect_wifi_impl(_interface_name: Option<&str>) -> Result<WifiStatus, String> {
    Err("Pemutusan Wi-Fi langsung belum didukung di platform ini.".to_string())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn set_wifi_enabled_impl(_enabled: bool) -> Result<WifiStatus, String> {
    Err("Toggle Wi-Fi langsung belum didukung di platform ini.".to_string())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn list_saved_wifi_profiles_impl() -> Result<Vec<SavedWifiProfile>, String> {
    Ok(Vec::new())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn forget_wifi_profile_impl(_profile_name: &str) -> Result<Vec<SavedWifiProfile>, String> {
    Err("Penghapusan profil Wi-Fi langsung belum didukung di platform ini.".to_string())
}

#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn open_os_wifi_settings_impl() -> Result<(), String> {
    Command::new("open")
        .arg("/System/Library/PreferencePanes/Network.prefPane")
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Gagal membuka System Network Settings: {}", e))
}

#[tauri::command]
pub async fn get_wifi_status() -> Result<WifiStatus, String> {
    tokio::task::spawn_blocking(get_wifi_status_impl)
        .await
        .map_err(|e| format!("Task join error: {}", e))
}

#[tauri::command]
pub async fn scan_wifi_networks() -> Result<Vec<WifiNetwork>, String> {
    tokio::task::spawn_blocking(scan_wifi_networks_impl)
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn connect_wifi(ssid: String, password: Option<String>) -> Result<WifiStatus, String> {
    let trimmed_ssid = ssid.trim().to_string();
    if trimmed_ssid.is_empty() || trimmed_ssid.len() > 64 {
        return Err("Nama SSID Wi-Fi tidak valid (1-64 karakter)".to_string());
    }
    tokio::task::spawn_blocking(move || connect_wifi_impl(&trimmed_ssid, password.as_deref()))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn disconnect_wifi(interface_name: Option<String>) -> Result<WifiStatus, String> {
    tokio::task::spawn_blocking(move || disconnect_wifi_impl(interface_name.as_deref()))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn set_wifi_enabled(enabled: bool) -> Result<WifiStatus, String> {
    tokio::task::spawn_blocking(move || set_wifi_enabled_impl(enabled))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn list_saved_wifi_profiles() -> Result<Vec<SavedWifiProfile>, String> {
    tokio::task::spawn_blocking(list_saved_wifi_profiles_impl)
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn forget_wifi_profile(profile_name: String) -> Result<Vec<SavedWifiProfile>, String> {
    let trimmed = profile_name.trim().to_string();
    if trimmed.is_empty() || trimmed.len() > 128 {
        return Err("Nama profil Wi-Fi tidak valid".to_string());
    }
    tokio::task::spawn_blocking(move || forget_wifi_profile_impl(&trimmed))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[tauri::command]
pub async fn open_os_wifi_settings() -> Result<(), String> {
    tokio::task::spawn_blocking(open_os_wifi_settings_impl)
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

#[cfg(test)]
mod tests {
    use super::{parse_nmcli_saved_profiles, parse_nmcli_wifi_list, split_nmcli_terse_line};

    #[test]
    fn parses_nmcli_terse_lines_with_escaped_colons() {
        let fields = split_nmcli_terse_line(r"*:Masjid\:AlGaffar:88:WPA2");
        assert_eq!(fields, vec!["*", "Masjid:AlGaffar", "88", "WPA2"]);
    }

    #[test]
    fn deduplicates_and_sorts_networks_with_active_first() {
        let raw = "\
 :Tetangga:92:WPA2
*:MasjidAlGaffar:74:WPA2
 :MasjidAlGaffar:41:WPA2
 :--:60:WPA2
";
        let list = parse_nmcli_wifi_list(raw);
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].ssid, "MasjidAlGaffar");
        assert!(list[0].in_use);
        assert_eq!(list[0].signal, 74);
        assert_eq!(list[1].ssid, "Tetangga");
        assert!(!list[1].in_use);
    }

    #[test]
    fn parses_saved_wifi_profiles_filtering_ethernet_and_sorting_active_first() {
        let raw = "\
Wired connection 1:802-3-ethernet:yes:no
Hotspot_Teknisi:802-11-wireless:no:no
Masjid_AlGaffar_5G:802-11-wireless:yes:yes
";
        let profiles = parse_nmcli_saved_profiles(raw);
        assert_eq!(profiles.len(), 2);
        assert_eq!(profiles[0].name, "Masjid_AlGaffar_5G");
        assert!(profiles[0].active);
        assert!(profiles[0].autoconnect);
        assert_eq!(profiles[1].name, "Hotspot_Teknisi");
        assert!(!profiles[1].active);
        assert!(!profiles[1].autoconnect);
    }
}
