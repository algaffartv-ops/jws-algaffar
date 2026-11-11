#[cfg(not(target_os = "android"))]
use rodio::{Decoder, OutputStream, Sink};
#[cfg(not(target_os = "android"))]
use std::fs::File;
#[cfg(not(target_os = "android"))]
use std::io::BufReader;
use std::sync::mpsc::{channel, Receiver, Sender};
use std::thread;
#[cfg(not(target_os = "android"))]
use std::time::Duration;
use tauri::{AppHandle, Emitter};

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

#[cfg(target_os = "android")]
fn audio_thread(rx: Receiver<AudioCmd>, app: AppHandle) {
    println!("Audio: Android dummy audio thread started (using browser audio player instead)");
    loop {
        match rx.recv() {
            Ok(cmd) => {
                match cmd {
                    AudioCmd::Play { .. } => {
                        let _ = app.emit("audio-ended", ());
                    },
                    AudioCmd::PlayBeep => {
                        // On Android, we emit an event so the frontend (Browser Engine) 
                        // can play the beep sound using Web Audio API.
                        let _ = app.emit("play-beep-event", ());
                    },
                    _ => {}
                }
            }
            Err(_) => break,
        }
    }
}

// ============================================================================
// PipeWire-compatible HDMI beep helpers (Desktop only)
// ============================================================================

/// Find HDMI sink name via PipeWire/PulseAudio (`pactl list sinks short`)
#[cfg(not(target_os = "android"))]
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

/// Generate a WAV beep file (1000Hz sine wave, 600ms, with fade-in/out)
/// Volume amplitude = 1.0 (maximum) for consistent loudness
#[cfg(not(target_os = "android"))]
fn generate_beep_wav(path: &str) -> bool {
    use std::io::Write;

    let sample_rate: u32 = 44100;
    let duration_ms: u32 = 300;  // 300ms: durasi yang tegas dan tidak mengambang
    let frequency: f64 = 1000.0;
    let amplitude: f64 = 0.95;   // Maksimum tanpa clipping untuk volume konsisten
    let fade_samples: usize = (sample_rate as usize * 20) / 1000; // 20ms fade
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

#[cfg(not(target_os = "android"))]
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

#[cfg(not(target_os = "android"))]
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
    let (_main_stream, main_handle) = match OutputStream::try_default() {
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
    // Detect HDMI sink name. DO NOT open streams here to avoid locking hardware.
    let pipewire_hdmi_sink = if cfg!(target_os = "linux") {
        find_pipewire_hdmi_sink()
    } else {
        None
    };

    // Always generate the beep WAV file on startup in cross-platform temp dir
    let beep_wav_path = std::env::temp_dir()
        .join("jws-beep.wav")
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
