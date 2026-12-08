use rodio::{Decoder, OutputStream, Sink};
use std::fs::File;
use std::io::BufReader;
use std::sync::mpsc::{channel, Receiver, Sender};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

#[allow(dead_code)]
pub enum AudioCmd {
    Play { path: String, volume: f32 },
    Stop,
    SetVolume(f32),
    PlayBeep,
}

pub struct AudioState {
    pub tx: Sender<AudioCmd>,
}

pub fn init(app: AppHandle) -> AudioState {
    let (tx, rx) = channel();

    thread::spawn(move || {
        audio_thread(rx, app);
    });

    AudioState { tx }
}

// ============================================================================
// PipeWire-compatible HDMI beep helpers (Linux Desktop)
// ============================================================================

/// Find HDMI sink name via PipeWire/PulseAudio (`pactl list sinks short`)
#[cfg(target_os = "linux")]
fn find_pipewire_hdmi_sink() -> Option<String> {
    // Try to find sink by running pactl list sinks and looking for HDMI in name or description
    let output = std::process::Command::new("pactl")
        .args(["list", "sinks"])
        .output()
        .ok()?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut current_name = String::new();
    
    let mut backup_name: Option<String> = None;

    for line in stdout.lines() {
        let line_trim = line.trim();
        if line_trim.starts_with("Name: ") {
            current_name = line_trim.replace("Name: ", "").to_string();
        }
        let line_upper = line_trim.to_uppercase();
        
        // 1. Prioritas: Cek kata kunci HDMI/DisplayPort di Deskripsi
        if line_trim.starts_with("Description: ") && (line_upper.contains("HDMI") || line_upper.contains("DISPLAYPORT")) {
            if !current_name.is_empty() {
                println!("Audio: Found HDMI/DP sink via Description -> {}", current_name);
                return Some(current_name);
            }
        }
        
        // 2. Fallback: Deteksi Sink Pro Audio (Intel NUC / HDA standard)
        // Jalur HDMI biasanya ada di index pro-output-3, 7, atau 8
        if current_name.contains(".pro-output-3") || current_name.contains(".pro-output-7") || current_name.contains(".pro-output-8") {
            if backup_name.is_none() {
                backup_name = Some(current_name.clone());
            }
        }
    }

    if let Some(name) = backup_name {
        println!("Audio: Using Pro Audio Fallback HDMI Sink -> {}", name);
        return Some(name);
    }

    // Fallback standard: search in short list names
    let output_short = std::process::Command::new("pactl")
        .args(["list", "sinks", "short"])
        .output()
        .ok()?;
    let stdout_short = String::from_utf8_lossy(&output_short.stdout);
    for line in stdout_short.lines() {
        let line_upper = line.to_uppercase();
        if line_upper.contains("HDMI") || line_upper.contains("DISPLAYPORT") {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 2 {
                println!("Audio: Found HDMI/DP sink via short list -> {}", parts[1]);
                return Some(parts[1].to_string());
            }
        }
    }

    None
}

/// Generate a WAV beep file (1500Hz sine wave, 600ms, with 15ms fade-in/out)
/// Aligned with alGaffar_tv BeepGenerator (1500Hz, 600ms, 0.85 amplitude)
fn generate_beep_wav(path: &str) -> bool {
    use std::io::Write;

    let sample_rate: u32 = 44100;
    let duration_ms: u32 = 600;
    let frequency: f64 = 1500.0;
    let amplitude: f64 = 0.85;
    let fade_samples: usize = (sample_rate as usize * 15) / 1000; // 15ms fade
    let num_samples = (sample_rate * duration_ms / 1000) as usize;
    let bits_per_sample: u16 = 16;
    let num_channels: u16 = 1;
    let byte_rate = sample_rate * (bits_per_sample as u32 / 8) * num_channels as u32;
    let block_align = num_channels * (bits_per_sample / 8);
    let data_size = (num_samples * (bits_per_sample as usize / 8) * num_channels as usize) as u32;

    let mut file = match File::create(path) {
        Ok(f) => f,
        Err(e) => {
            eprintln!("Audio: Failed to create beep WAV file: {}", e);
            return false;
        }
    };

    let mut buf: Vec<u8> = Vec::with_capacity(44 + data_size as usize);

    // WAV header
    buf.extend_from_slice(b"RIFF");
    buf.extend_from_slice(&(36 + data_size).to_le_bytes());
    buf.extend_from_slice(b"WAVE");
    buf.extend_from_slice(b"fmt ");
    buf.extend_from_slice(&16u32.to_le_bytes()); // chunk size
    buf.extend_from_slice(&1u16.to_le_bytes()); // PCM format
    buf.extend_from_slice(&num_channels.to_le_bytes());
    buf.extend_from_slice(&sample_rate.to_le_bytes());
    buf.extend_from_slice(&byte_rate.to_le_bytes());
    buf.extend_from_slice(&block_align.to_le_bytes());
    buf.extend_from_slice(&bits_per_sample.to_le_bytes());
    buf.extend_from_slice(b"data");
    buf.extend_from_slice(&data_size.to_le_bytes());

    // Generate sine wave samples with fade-in and fade-out envelope
    for i in 0..num_samples {
        let t = i as f64 / sample_rate as f64;
        // Fade-in envelope
        let env = if i < fade_samples {
            i as f64 / fade_samples as f64
        } else if i > num_samples - fade_samples {
            (num_samples - i) as f64 / fade_samples as f64
        } else {
            1.0
        };
        let sample = env * amplitude * (2.0 * std::f64::consts::PI * frequency * t).sin() * 32767.0;
        let sample_i16 = sample.round().clamp(-32768.0, 32767.0) as i16;
        buf.extend_from_slice(&sample_i16.to_le_bytes());
    }

    match file.write_all(&buf) {
        Ok(_) => {
            println!("Audio: Generated beep WAV -> {}", path);
            true
        }
        Err(e) => {
            eprintln!("Audio: Failed to write beep WAV: {}", e);
            false
        }
    }
}

fn play_beep_via_rodio(main_handle: &rodio::OutputStreamHandle, beep_wav_path: &str) {
    if let Ok(beep_sink) = Sink::try_new(main_handle) {
        if let Ok(file) = File::open(beep_wav_path) {
            let reader = BufReader::new(file);
            if let Ok(source) = Decoder::new(reader) {
                beep_sink.set_volume(1.0);
                beep_sink.append(source);
                beep_sink.detach();
            }
        }
    }
}

fn audio_thread(rx: Receiver<AudioCmd>, app: AppHandle) {
    // 0. Set volume system level automatically on Linux (Fire and forget, wait 1 sec to ensure Pulse/PipeWire is ready)
    #[cfg(target_os = "linux")]
    let _ = std::process::Command::new("sh").arg("-c").arg(
        "sleep 1; \
         ANALOG_SINK=$(pactl list sinks short | awk '/[Aa]nalog|pro-output-0/ {print $2}' | head -n1); \
         if [ -n \"$ANALOG_SINK\" ]; then \
             pactl set-default-sink $ANALOG_SINK; \
             pactl set-sink-mute $ANALOG_SINK 0; \
             pactl set-sink-volume $ANALOG_SINK 100%; \
         fi; \
         for SINK in $(pactl list sinks short | awk '/[Hh][Dd][Mm][Ii]|pro-output-[378]/ {print $2}'); do \
             pactl set-sink-mute $SINK 0; \
             pactl set-sink-volume $SINK 100%; \
         done"
    ).spawn();

    // 1. Initialize Main Default Output (for Tartil, Tarhim, Adzan)
    let (mut _main_stream, mut main_handle) = match OutputStream::try_default() {
        Ok(s) => s,
        Err(e) => {
            eprintln!("Failed to get main output stream: {}", e);
            return;
        }
    };

    let mut main_sink = match Sink::try_new(&main_handle) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("Failed to create main sink: {}", e);
            return;
        }
    };

    // 2. Setup HDMI beep — Strictly non-locking
    // Detect HDMI sink name on Linux. DO NOT open streams here to avoid locking hardware.
    #[cfg(target_os = "linux")]
    let pipewire_hdmi_sink = find_pipewire_hdmi_sink();
    #[cfg(not(target_os = "linux"))]
    let pipewire_hdmi_sink: Option<String> = None;

    // Prefer persistent app_data_dir so OS `/tmp` cleaners never delete the WAV after weeks of uptime
    let beep_wav_path = app
        .path()
        .app_data_dir()
        .ok()
        .and_then(|dir| {
            std::fs::create_dir_all(&dir).ok()?;
            Some(dir.join("jws-beep.wav"))
        })
        .unwrap_or_else(|| std::env::temp_dir().join("jws-beep.wav"))
        .to_string_lossy()
        .to_string();
    let _beep_generated = generate_beep_wav(&beep_wav_path);
    println!("Audio: Beep WAV ready at {}, HDMI sink: {:?}", beep_wav_path, pipewire_hdmi_sink);

    let mut is_main_active = false;

    loop {
        // When idle, block indefinitely (0 CPU wakeups). Only poll when a track is actively playing.
        let recv_result = if is_main_active {
            rx.recv_timeout(Duration::from_millis(200))
        } else {
            rx.recv().map_err(|_| std::sync::mpsc::RecvTimeoutError::Disconnected)
        };

        match recv_result {
            Ok(cmd) => match cmd {
                AudioCmd::Play { path, volume } => {
                    // Explicitly stop existing sink before replacement
                    main_sink.stop();

                    // Re-bind to current OS default output device (fixes headset/Bluetooth hot-plug on Windows/macOS)
                    if let Ok((fresh_stream, fresh_handle)) = OutputStream::try_default() {
                        _main_stream = fresh_stream;
                        main_handle = fresh_handle;
                    }

                    // Re-create main sink to ensure clean slate
                    match Sink::try_new(&main_handle) {
                        Ok(new_sink) => {
                            main_sink = new_sink;
                            main_sink.set_volume(volume);

                            match File::open(&path) {
                                Ok(file) => {
                                    let reader = BufReader::new(file);
                                    match Decoder::new(reader) {
                                        Ok(source) => {
                                            main_sink.append(source);
                                            is_main_active = true;
                                            println!("Audio: Started playing -> {}", path);
                                        }
                                        Err(e) => {
                                            let err_msg = format!("Decoding error: {}", e);
                                            eprintln!("Audio: {}", err_msg);
                                            let _ = app.emit("audio-error", err_msg);
                                            is_main_active = false;
                                            let _ = app.emit("audio-ended", ());
                                        }
                                    }
                                }
                                Err(e) => {
                                    let err_msg = format!("File error: {}", e);
                                    eprintln!("Audio: {} ({})", err_msg, path);
                                    let _ = app.emit("audio-error", err_msg);
                                    is_main_active = false;
                                    let _ = app.emit("audio-ended", ());
                                }
                            }
                        }
                        Err(e) => {
                            let err_msg = format!("Sink error: {}", e);
                            eprintln!("Audio: {}", err_msg);
                            let _ = app.emit("audio-error", err_msg);
                            is_main_active = false;
                            let _ = app.emit("audio-ended", ());
                        }
                    }
                }
                AudioCmd::Stop => {
                    main_sink.stop();
                    match Sink::try_new(&main_handle) {
                        Ok(new_sink) => {
                            main_sink = new_sink;
                            is_main_active = false;
                        }
                        Err(e) => eprintln!("Failed to stop/reset main sink: {}", e),
                    }
                }
                AudioCmd::SetVolume(vol) => {
                    main_sink.set_volume(vol);
                }
                AudioCmd::PlayBeep => {
                    if !std::path::Path::new(&beep_wav_path).exists() {
                        let _ = generate_beep_wav(&beep_wav_path);
                    }
                    #[cfg(target_os = "linux")]
                    {
                        let mut cmd = std::process::Command::new("paplay");
                        if let Some(ref sink_name) = pipewire_hdmi_sink {
                            cmd.arg(format!("--device={}", sink_name));
                        }
                        cmd.arg("--volume=65536").arg(&beep_wav_path);

                        if !matches!(cmd.status(), Ok(s) if s.success()) {
                            play_beep_via_rodio(&main_handle, &beep_wav_path);
                        }
                    }
                    #[cfg(not(target_os = "linux"))]
                    {
                        play_beep_via_rodio(&main_handle, &beep_wav_path);
                    }
                }
            },
            Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                if is_main_active && main_sink.empty() {
                    is_main_active = false;
                    let _ = app.emit("audio-ended", ());
                }
            }
            Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => break,
        }
    }
}
