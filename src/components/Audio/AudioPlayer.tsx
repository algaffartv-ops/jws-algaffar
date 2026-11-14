import { useEffect, useRef, useState, useCallback, memo } from 'react';
import { format } from 'date-fns';
import { useRuntimeState, useSettings, useRuntimeCountdown } from '../../contexts/AppStateContext';
import { initializeAssetsDirectory, getAudioPlaylist, getAssetPath } from '../../utils/assetManager';
import { exists } from '@tauri-apps/plugin-fs';
import { logger } from '../../utils/logger';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { resolvePlayableAudioUrl } from '../../utils/audioSource';

interface AudioPlayerProps {
    visible?: boolean; // Show audio info for debugging
}

// ============================================================================
// HTML5 Browser Audio Engine (untuk Android / fallback)
// ============================================================================
class BrowserAudioEngine {
    private audio: HTMLAudioElement;
    private audioCtx: AudioContext | null = null;
    private onEndedCb: (() => void) | null = null;
    private onErrorCb: ((msg: string) => void) | null = null;
    // Token untuk membatalkan play() lama bila ada play()/stop() baru saat file masih dibaca
    private playToken = 0;
    // Cache Blob URL (path -> blob:url). Kecil agar hemat RAM di Android TV,
    // tapi cukup agar loop Tartil tidak membaca ulang file setiap putaran.
    private blobCache = new Map<string, string>();
    private static readonly MAX_CACHE = 3;

    constructor() {
        this.audio = new Audio();
        this.audio.preload = 'auto';
        this.audio.onended = () => this.onEndedCb?.();
        this.audio.onerror = (e) => {
            // Ignore empty src errors when stopping/clearing buffer
            if (!this.audio.getAttribute('src')) return;
            const errorObj = this.audio.error;
            // Ignore abort error (code 1: MEDIA_ERR_ABORTED)
            if (errorObj && errorObj.code === 1) return;

            const msg = `Browser audio error: ${errorObj ? errorObj.message || `code ${errorObj.code}` : (e as ErrorEvent).message || 'unknown'}`;
            logger.error(msg, new Error(msg));
            this.onErrorCb?.(msg);
        };
    }

    onEnded(cb: () => void) { this.onEndedCb = cb; }
    onError(cb: (msg: string) => void) { this.onErrorCb = cb; }

    /**
     * Dapatkan URL yang bisa diputar penuh.
     * PENTING: Jangan pakai convertFileSrc langsung untuk <audio> di Android —
     * asset protocol Tauri memotong tiap Range-response di 1000 KB sehingga
     * audio berhenti setelah ±30-60 detik. Lihat utils/audioSource.ts.
     */
    private async getPlayableUrl(filePath: string): Promise<string> {
        const cached = this.blobCache.get(filePath);
        if (cached) {
            // Refresh posisi LRU
            this.blobCache.delete(filePath);
            this.blobCache.set(filePath, cached);
            return cached;
        }

        const { url, isBlob } = await resolvePlayableAudioUrl(filePath);
        if (!isBlob) return url;

        this.blobCache.set(filePath, url);
        // Evict entri tertua (jangan revoke URL yang sedang diputar)
        while (this.blobCache.size > BrowserAudioEngine.MAX_CACHE) {
            const oldestKey = this.blobCache.keys().next().value as string;
            const oldestUrl = this.blobCache.get(oldestKey)!;
            this.blobCache.delete(oldestKey);
            if (this.audio.src !== oldestUrl) URL.revokeObjectURL(oldestUrl);
        }
        return url;
    }

    /** Bebaskan semua Blob URL yang tidak sedang diputar (dipanggil saat ganti state). */
    clearCache() {
        const playingSrc = this.audio.getAttribute('src') ? this.audio.src : null;
        for (const [key, url] of this.blobCache) {
            if (url === playingSrc) continue;
            URL.revokeObjectURL(url);
            this.blobCache.delete(key);
        }
    }

    async play(filePath: string, volume: number): Promise<void> {
        const token = ++this.playToken;
        try {
            // Stop current if playing
            if (!this.audio.paused) {
                this.audio.pause();
            }

            const url = await this.getPlayableUrl(filePath);
            // play()/stop() lain terjadi saat file dibaca -> batalkan yang ini
            if (token !== this.playToken) return;

            this.audio.src = url;
            this.audio.currentTime = 0;
            this.audio.volume = Math.min(Math.max(volume, 0), 1);
            
            await this.audio.play().catch(e => {
                // Ignore AbortError when play() is superseded or interrupted
                if (e?.name === 'AbortError' || e?.message?.includes('interrupted')) {
                    return;
                }
                const msg = `Failed to play: ${e?.message || e}`;
                this.onErrorCb?.(msg);
            });
        } catch (e: any) {
            if (e?.name === 'AbortError' || e?.message?.includes('interrupted')) {
                return;
            }
            const msg = `Browser audio play exception: ${e}`;
            this.onErrorCb?.(msg);
        }
    }

    playBeep() {
        try {
            const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
            if (!AudioContextClass) return;
            
            if (!this.audioCtx || this.audioCtx.state === 'closed') {
                this.audioCtx = new AudioContextClass();
            }
            const context = this.audioCtx!;
            if (context.state === 'suspended') {
                context.resume().catch(() => {});
            }

            const oscillator = context.createOscillator();
            const gainNode = context.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(1000, context.currentTime); // 1000Hz
            
            gainNode.gain.setValueAtTime(0.5, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3); // Fade out

            oscillator.connect(gainNode);
            gainNode.connect(context.destination);

            oscillator.onended = () => {
                oscillator.disconnect();
                gainNode.disconnect();
            };

            oscillator.start();
            oscillator.stop(context.currentTime + 0.3); // 300ms duration
        } catch (e) {
            console.error('Failed to play browser beep', e);
        }
    }

    stop() {
        this.playToken++;
        try {
            if (!this.audio.paused) {
                this.audio.pause();
            }
            this.audio.currentTime = 0;
            // Release media decoder buffer cleanly without triggering an empty-src load error
            this.audio.removeAttribute('src');
            this.audio.load();
        } catch (e) {
            // Ignore stop errors
        }
    }

    setVolume(vol: number) {
        this.audio.volume = Math.min(Math.max(vol, 0), 1);
    }
}

// Singleton instance
const browserEngine = new BrowserAudioEngine();

// ============================================================================
// Isolated Backend Volume Fader (only mounts when backend audio is playing)
// ============================================================================
const BackendAudioFader = memo(({ baseVolume }: { baseVolume: number }) => {
    const countdown = useRuntimeCountdown();

    useEffect(() => {
        if (countdown > 0 && countdown <= 3) {
            const targetVolume = baseVolume * (countdown / 4);
            invoke('set_audio_volume', { volume: targetVolume }).catch(() => {});
            logger.info(`Fading out audio: volume set to ${targetVolume.toFixed(2)} (countdown: ${countdown})`);
        }
    }, [countdown, baseVolume]);

    return null;
});

// ============================================================================
// AudioPlayer Component
// ============================================================================
const AudioPlayer = memo(({ visible = false }: AudioPlayerProps) => {
    const { currentState, currentPrayer, handleAudioEnd, setAudioPlaying } = useRuntimeState();
    const { settings, setSettings } = useSettings();

    const audioEngine = settings.audioEngine || 'backend';
    const isBrowserEngine = audioEngine === 'browser';

    // Internal State
    const [playlist, setPlaylist] = useState<string[]>([]);
    const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
    const [isSequenceLooping, setIsSequenceLooping] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isCustomPlaying, setIsCustomPlaying] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Refs for stable logic execution
    const settingsRef = useRef(settings);
    const audioEngineRef = useRef(audioEngine);
    const playlistRef = useRef<string[]>([]);
    const currentTrackIndexRef = useRef<number>(0);
    const isSequenceLoopingRef = useRef(false);
    const currentAudioTypeRef = useRef<'tartil' | 'tarhim' | 'adzan' | null>(null);
    const isPlayingRef = useRef(false);
    const isCustomPlayingRef = useRef(false);
    const playAttemptRef = useRef<number>(0);
    const customEndTimeRef = useRef<number>(0);
    const currentCustomFileRef = useRef<string | null>(null);
    const lastMinuteTriggerRef = useRef<string>('');
    const lastPlayedStateRef = useRef<string | null>(null);

    // Sync refs
    useEffect(() => { settingsRef.current = settings; }, [settings]);
    useEffect(() => { audioEngineRef.current = audioEngine; }, [audioEngine]);
    useEffect(() => { playlistRef.current = playlist; }, [playlist]);
    useEffect(() => { currentTrackIndexRef.current = currentTrackIndex; }, [currentTrackIndex]);
    useEffect(() => { isSequenceLoopingRef.current = isSequenceLooping; }, [isSequenceLooping]);
    useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
    useEffect(() => { isCustomPlayingRef.current = isCustomPlaying; }, [isCustomPlaying]);

    // Forward refs for callbacks to keep listeners completely decoupled from renders
    const handleTrackEndRef = useRef<() => void>(() => {});
    const stopAudioRef = useRef<() => Promise<void>>(async () => {});
    const handleAudioEndRef = useRef(handleAudioEnd);

    useEffect(() => { handleAudioEndRef.current = handleAudioEnd; }, [handleAudioEnd]);

    // --- Core Playback Logic ---

    const stopAudio = useCallback(async () => {
        try {
            playAttemptRef.current++;
            setIsPlaying(false);
            isPlayingRef.current = false;
            setAudioPlaying(false);

            if (!isCustomPlayingRef.current) {
                if (audioEngineRef.current === 'browser') {
                    browserEngine.stop();
                } else {
                    await invoke('stop_audio').catch(() => {});
                }
            }

            setPlaylist([]);
            playlistRef.current = [];
            setCurrentTrackIndex(0);
            currentTrackIndexRef.current = 0;
            // CATATAN PENTING: Jangan me-reset lastPlayedStateRef.current di sini!
            // lastPlayedStateRef melacak state aktif saat ini (misal 'adzan-maghrib')
            // agar prepareAudio tidak memicu restart audio berulang kali dalam state yang sama.
        } catch (err) {
            logger.error('Failed to stop audio', err as Error);
        }
    }, [setAudioPlaying]);

    const playTrack = useCallback(async (filePath: string) => {
        if (!filePath) return;
        const currentAttempt = ++playAttemptRef.current;

        try {
            setError(null);
            const volume = settingsRef.current.globalVolume || 1.0;

            if (audioEngineRef.current === 'browser') {
                logger.info(`Playing via browser engine: ${filePath}`);
                await browserEngine.play(filePath, volume);
            } else {
                logger.info(`Playing via backend: ${filePath}`);
                await invoke('play_audio', { path: filePath, volume });
            }

            if (currentAttempt !== playAttemptRef.current) return;

            setIsPlaying(true);
            isPlayingRef.current = true;
            setAudioPlaying(true);
        } catch (err) {
            logger.error('Error playing track', err as Error);
            setError(`Audio Error: ${err}`);
            setTimeout(() => {
                if (currentAttempt === playAttemptRef.current) {
                    handleTrackEndRef.current();
                }
            }, 2000);
        }
    }, [setAudioPlaying]);

    const handleTrackEnd = useCallback(() => {
        const nextIndex = currentTrackIndexRef.current + 1;
        const currentPlaylist = playlistRef.current;

        if (nextIndex < currentPlaylist.length) {
            setCurrentTrackIndex(nextIndex);
            currentTrackIndexRef.current = nextIndex;
            playTrack(currentPlaylist[nextIndex]);
        } else if (isSequenceLoopingRef.current) {
            setCurrentTrackIndex(0);
            currentTrackIndexRef.current = 0;
            if (currentPlaylist.length > 0) {
                playTrack(currentPlaylist[0]);
            }
        } else {
            logger.info('Main playlist finished');
            setIsPlaying(false);
            isPlayingRef.current = false;
            setAudioPlaying(false);
            setPlaylist([]);
            playlistRef.current = [];

            const type = currentAudioTypeRef.current;
            currentAudioTypeRef.current = null;
            if (type) {
                handleAudioEndRef.current(type);
            }
        }
    }, [playTrack, setAudioPlaying]);

    // Keep callback refs always up-to-date
    useEffect(() => { handleTrackEndRef.current = handleTrackEnd; }, [handleTrackEnd]);
    useEffect(() => { stopAudioRef.current = stopAudio; }, [stopAudio]);

    // --- Listeners for backend and browser engine events ---
    // Dipasang sekali saat mount dan TIDAK memanggil stopAudio() pada cleanup!
    useEffect(() => {
        // Browser engine — set callbacks directly
        browserEngine.onEnded(() => {
            if (isCustomPlayingRef.current) {
                if (Date.now() < customEndTimeRef.current && currentCustomFileRef.current) {
                    const vol = settingsRef.current.globalVolume || 1.0;
                    browserEngine.play(currentCustomFileRef.current, vol).catch(e =>
                        logger.error('Custom audio loop failed', e)
                    );
                } else {
                    setIsCustomPlaying(false);
                    isCustomPlayingRef.current = false;
                    currentCustomFileRef.current = null;
                }
            } else if (isPlayingRef.current) {
                handleTrackEndRef.current();
            }
        });

        browserEngine.onError((msg) => {
            setError(`Browser error: ${msg}`);
            setTimeout(() => {
                if (isPlayingRef.current) {
                    handleTrackEndRef.current();
                }
            }, 2000);
        });

        // Backend engine — listen to Tauri events
        let unlistenEnded: (() => void) | null = null;
        let unlistenError: (() => void) | null = null;
        let unlistenBeep: (() => void) | null = null;
        let isMounted = true;

        const setupBackendListeners = async () => {
            unlistenEnded = await listen('audio-ended', () => {
                if (!isMounted) return;
                if (audioEngineRef.current !== 'backend') return;
                if (isCustomPlayingRef.current) {
                    if (Date.now() < customEndTimeRef.current && currentCustomFileRef.current) {
                        invoke('play_audio', {
                            path: currentCustomFileRef.current,
                            volume: settingsRef.current.globalVolume || 1.0
                        }).catch(e => logger.error('Custom audio loop failed', e));
                    } else {
                        setIsCustomPlaying(false);
                        isCustomPlayingRef.current = false;
                        currentCustomFileRef.current = null;
                    }
                } else if (isPlayingRef.current) {
                    handleTrackEndRef.current();
                }
            });

            unlistenError = await listen('audio-error', (event) => {
                if (!isMounted) return;
                if (audioEngineRef.current !== 'backend') return;
                setError(`Backend error: ${event.payload}`);
                setTimeout(() => {
                    if (isPlayingRef.current) {
                        handleTrackEndRef.current();
                    }
                }, 2000);
            });

            // Handle beep event on Android (backend is dummy, so it emits this instead)
            unlistenBeep = await listen('play-beep-event', () => {
                if (!isMounted) return;
                logger.info('Beep event received from backend');
                browserEngine.playBeep();
            });
        };

        setupBackendListeners();

        return () => {
            isMounted = false;
            unlistenEnded?.();
            unlistenError?.();
            unlistenBeep?.();
            // JANGAN panggil stopAudio() di sini!
        };
    }, []);

    // Unmount effect saat AudioPlayer benar-benar di-destroy dari DOM
    useEffect(() => {
        return () => {
            if (audioEngineRef.current === 'browser') {
                browserEngine.stop();
            } else {
                invoke('stop_audio').catch(() => {});
            }
        };
    }, []);

    // --- State-based Audio Trigger ---

    const prepareAudio = useCallback(async (force = false) => {
        // CATATAN: Tidak memakai debounce waktu. Debounce sebelumnya (300-500ms) bisa
        // membuang transisi state yang sah (mis. standby -> tartil saat startup) sehingga
        // audio tidak pernah diputar. Duplikasi sudah dicegah oleh guard stateKey di bawah.

        const isAudioState = currentPrayer && ['tartil', 'tarhim', 'adzan'].includes(currentState);
        const prayerSettings = currentPrayer ? settingsRef.current.prayerSettings?.[currentPrayer] : undefined;
        const adzanDisabled = currentState === 'adzan' && !prayerSettings?.isAdzan;

        // Cek jika mode video aktif untuk tartil atau tarhim dengan file video (audio bersumber dari video)
        const isVideoWithAudio = (
            (currentState === 'tartil' && settingsRef.current.media?.tartilMediaType === 'video' && Boolean(settingsRef.current.media?.tartilVideo)) ||
            (currentState === 'tarhim' && settingsRef.current.media?.tarhimMediaType === 'video' && Boolean(settingsRef.current.media?.tarhimVideo))
        );

        // Bukan state audio (standby, menunggu_iqomah, pelaksanaan_sholat, dll.), adzan dimatikan, atau audio ditangani oleh video
        if (!isAudioState || adzanDisabled || isVideoWithAudio) {
            // Hentikan juga bila audio masih dalam proses loading (isPlaying belum true)
            const hadActiveAudio = isPlayingRef.current || lastPlayedStateRef.current !== null;
            lastPlayedStateRef.current = null;
            currentAudioTypeRef.current = null;
            if (hadActiveAudio) {
                await stopAudio();
                if (isBrowserEngine) browserEngine.clearCache();
            }
            return;
        }

        const stateKey = `${currentState}-${currentPrayer}`;
        
        // Guard: Jika state ini SUDAH dipersiapkan/diputar dan tidak di-force, jangan diputar ulang
        if (!force && lastPlayedStateRef.current === stateKey) {
            return;
        }

        // Catat stateKey baru sebelum operasi asinkron
        lastPlayedStateRef.current = stateKey;
        const audioType = currentState as 'tartil' | 'tarhim' | 'adzan';
        currentAudioTypeRef.current = audioType;

        // Hentikan audio sebelumnya dengan bersih & bebaskan Blob state sebelumnya
        await stopAudio();
        if (isBrowserEngine) browserEngine.clearCache();
        
        // Pastikan volume kembali normal untuk state baru
        const baseVolume = settingsRef.current.globalVolume || 1.0;
        if (!isBrowserEngine) {
            invoke('set_audio_volume', { volume: baseVolume }).catch(() => {});
        } else {
            browserEngine.setVolume(baseVolume);
        }

        try {
            const files = await getAudioPlaylist(audioType, currentPrayer);
            // Pastikan state belum berpindah selama pembacaan file
            if (lastPlayedStateRef.current !== stateKey) return;

            if (files.length > 0) {
                setPlaylist(files);
                playlistRef.current = files;
                setCurrentTrackIndex(0);
                currentTrackIndexRef.current = 0;
                const shouldLoop = currentState === 'tartil';
                setIsSequenceLooping(shouldLoop);
                isSequenceLoopingRef.current = shouldLoop;
                await playTrack(files[0]);
            } else {
                logger.info(`No playlist files found for ${stateKey}`);
            }
        } catch (err) {
            logger.error(`Failed to load playlist for ${stateKey}`, err as Error);
        }
    }, [
        currentState, 
        currentPrayer, 
        isBrowserEngine, 
        stopAudio, 
        playTrack,
        settings.media?.tartilMediaType,
        settings.media?.tarhimMediaType,
        settings.media?.tartilVideo,
        settings.media?.tarhimVideo
    ]);

    useEffect(() => { 
        prepareAudio(); 
    }, [prepareAudio]);

    // --- Custom Audio (Live & Scheduled) ---

    const stopCustomAudio = useCallback(async () => {
        setIsCustomPlaying(false);
        isCustomPlayingRef.current = false;
        currentCustomFileRef.current = null;
        if (audioEngineRef.current === 'browser') {
            browserEngine.stop();
        } else {
            await invoke('stop_audio').catch(() => {});
        }
    }, []);

    const playCustomAudio = useCallback(async (filename: string, durationMinutes: number, startTime?: number) => {
        if (currentCustomFileRef.current && currentCustomFileRef.current.includes(filename)) {
            const baseTime = startTime || Date.now();
            customEndTimeRef.current = Math.max(customEndTimeRef.current, baseTime + (durationMinutes * 60 * 1000));
            return;
        }

        try {
            await stopAudio();
            const baseTime = startTime || Date.now();
            customEndTimeRef.current = baseTime + (durationMinutes * 60 * 1000);

            const path = await getAssetPath('audio', 'custom', filename);
            if (!path || !(await exists(path))) return;

            currentCustomFileRef.current = path;
            setIsCustomPlaying(true);
            isCustomPlayingRef.current = true;

            const volume = settingsRef.current.globalVolume || 1.0;
            if (audioEngineRef.current === 'browser') {
                await browserEngine.play(path, volume);
            } else {
                await invoke('play_audio', { path, volume });
            }
        } catch (err) {
            logger.error('Failed to play custom audio', err as Error);
            setIsCustomPlaying(false);
            isCustomPlayingRef.current = false;
        }
    }, [stopAudio]);

    // 1. Scheduling & Duration Watchdog (only runs when custom audio is playing or has enabled schedules)
    const hasEnabledCustomSchedules = Boolean(
        settings.customAudio?.schedules?.some(s => s.enabled && s.selectedFile)
    );

    useEffect(() => {
        if (!isCustomPlaying && !hasEnabledCustomSchedules) return;

        const interval = setInterval(() => {
            const now = new Date();
            const nowMs = now.getTime();

            if (isCustomPlayingRef.current && nowMs >= customEndTimeRef.current) {
                stopCustomAudio();
                if (settingsRef.current.customAudio?.live?.enabled) {
                    setSettings(prev => ({
                        ...prev,
                        customAudio: { ...prev.customAudio, live: { ...prev.customAudio.live, enabled: false } }
                    }));
                }
            }

            if (hasEnabledCustomSchedules) {
                const hhmm = format(now, 'HH:mm');
                if (hhmm !== lastMinuteTriggerRef.current) {
                    const schedules = settingsRef.current.customAudio?.schedules || [];
                    const trigger = schedules.find(s => {
                        if (!s.enabled || !s.selectedFile) return false;
                        const timeMatch = s.hour === now.getHours() && s.minute === now.getMinutes();
                        if (!timeMatch) return false;
                        return s.type === 'weekly' ? s.days.includes(now.getDay()) : s.date === format(now, 'yyyy-MM-dd');
                    });

                    if (trigger) {
                        lastMinuteTriggerRef.current = hhmm;
                        playCustomAudio(trigger.selectedFile, trigger.duration);
                    }
                }
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [isCustomPlaying, hasEnabledCustomSchedules, playCustomAudio, stopCustomAudio, setSettings]);

    // 2. Live Audio Toggle Watcher
    useEffect(() => {
        const live = settings.customAudio?.live;
        if (live?.enabled && live.selectedFile) {
            playCustomAudio(live.selectedFile, live.duration, live.startTime);
        } else if (!live?.enabled && isCustomPlayingRef.current) {
            stopCustomAudio();
        }
    }, [settings.customAudio?.live?.enabled, settings.customAudio?.live?.selectedFile, playCustomAudio, stopCustomAudio]);

    // 3. Live Volume Sync
    useEffect(() => {
        const vol = settings.globalVolume || 1.0;
        if (isPlaying || isCustomPlaying) {
            if (isBrowserEngine) {
                browserEngine.setVolume(vol);
            } else {
                invoke('set_audio_volume', { volume: vol }).catch(() => {});
            }
        }
    }, [settings.globalVolume, isPlaying, isCustomPlaying, isBrowserEngine]);

    // Directory Init
    useEffect(() => {
        initializeAssetsDirectory().catch(e => logger.error('Init assets failed', e));
    }, []);

    const showBackendFader = isPlaying && !isBrowserEngine;

    return (
        <>
            {showBackendFader && <BackendAudioFader baseVolume={settings.globalVolume || 1.0} />}
            {visible && (
                <div className="fixed bottom-4 right-4 z-50 glass-panel p-4 rounded-xl text-xs w-64 translate-y-0 animate-fade-in">
                    <h4 className="font-bold mb-2">Audio Engine ({isBrowserEngine ? '📱 Android/Browser' : '💻 Desktop/Backend'})</h4>
                    <p className="opacity-70">State: <span className="text-blue-400">{currentState}</span></p>
                    <p className="opacity-70">Status: <span className={isPlaying || isCustomPlaying ? 'text-green-400' : 'text-red-400'}>{isPlaying || isCustomPlaying ? 'Playing' : 'Stopped'}</span></p>
                    {playlist.length > 0 && <p className="opacity-70">Track: {currentTrackIndex + 1}/{playlist.length}</p>}
                    {error && <p className="text-red-400 mt-2">{error}</p>}
                </div>
            )}
        </>
    );
});

AudioPlayer.displayName = 'AudioPlayer';

export default AudioPlayer;
