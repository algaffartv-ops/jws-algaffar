import { logger } from './logger';
import { resolvePlayableAudioUrl } from './audioSource';

/**
 * HTML5 Browser Audio Engine (untuk Android / fallback).
 * Mengelola HTMLAudioElement + WebAudio 1000Hz beep + LRU Blob URL cache
 * agar hemat RAM di Android TV dan tetap mulus untuk loop Tartil.
 */
export class BrowserAudioEngine {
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
            if (!this.audio.getAttribute('src')) return;
            const errorObj = this.audio.error;
            if (errorObj && errorObj.code === 1) return;

            const msg = `Browser audio error: ${
                errorObj ? errorObj.message || `code ${errorObj.code}` : (e as ErrorEvent).message || 'unknown'
            }`;
            logger.error(msg, new Error(msg));
            this.onErrorCb?.(msg);
        };
    }

    onEnded(cb: () => void) {
        this.onEndedCb = cb;
    }

    onError(cb: (msg: string) => void) {
        this.onErrorCb = cb;
    }

    /**
     * Dapatkan URL yang bisa diputar penuh.
     * PENTING: Jangan pakai convertFileSrc langsung untuk <audio> di Android —
     * asset protocol Tauri memotong tiap Range-response di 1000 KB sehingga
     * audio berhenti setelah ±30-60 detik. Lihat utils/audioSource.ts.
     */
    private async getPlayableUrl(filePath: string): Promise<string> {
        const cached = this.blobCache.get(filePath);
        if (cached) {
            this.blobCache.delete(filePath);
            this.blobCache.set(filePath, cached);
            return cached;
        }

        const { url, isBlob } = await resolvePlayableAudioUrl(filePath);
        if (!isBlob) return url;

        this.blobCache.set(filePath, url);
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
            if (!this.audio.paused) {
                this.audio.pause();
            }

            const url = await this.getPlayableUrl(filePath);
            if (token !== this.playToken) return;

            this.audio.src = url;
            this.audio.currentTime = 0;
            this.audio.volume = Math.min(Math.max(volume, 0), 1);

            await this.audio.play().catch((e) => {
                if (e?.name === 'AbortError' || e?.message?.includes('interrupted')) {
                    return;
                }
                const msg = `Failed to play: ${e?.message || e}`;
                this.onErrorCb?.(msg);
            });
        } catch (e: unknown) {
            const err = e as { name?: string; message?: string };
            if (err?.name === 'AbortError' || err?.message?.includes('interrupted')) {
                return;
            }
            const msg = `Browser audio play exception: ${e}`;
            this.onErrorCb?.(msg);
        }
    }

    playBeep() {
        try {
            const AudioContextClass =
                (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
                    .AudioContext ||
                (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
            oscillator.frequency.setValueAtTime(1000, context.currentTime);

            gainNode.gain.setValueAtTime(0.5, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3);

            oscillator.connect(gainNode);
            gainNode.connect(context.destination);

            oscillator.onended = () => {
                oscillator.disconnect();
                gainNode.disconnect();
            };

            oscillator.start();
            oscillator.stop(context.currentTime + 0.3);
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
            this.audio.removeAttribute('src');
            this.audio.load();
        } catch {
            // Ignore stop errors
        }
    }

    setVolume(vol: number) {
        this.audio.volume = Math.min(Math.max(vol, 0), 1);
    }
}

export const browserAudioEngine = new BrowserAudioEngine();
