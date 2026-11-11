import { readFile } from '@tauri-apps/plugin-fs';
import { convertFileSrc } from '@tauri-apps/api/core';
import { logger } from './logger';

/**
 * Audio Source Loader
 * -------------------------------------------------------------------------
 * LATAR BELAKANG (Akar masalah audio terputus di Android TV):
 *
 * Asset protocol Tauri (`convertFileSrc` -> http://asset.localhost/...) membatasi
 * setiap respons HTTP Range (206 Partial Content) maksimal 1000 KB
 * (lihat tauri/src/protocol/asset.rs: `const MAX_LEN: u64 = 1000 * 1024`).
 *
 * Media player Chromium di Android WebView selalu memutar file via Range request.
 * Karena respons dari `shouldInterceptRequest` tidak dilanjutkan dengan benar,
 * pemutar hanya menerima ~1 MB pertama (≈ 30-60 detik MP3) lalu memicu event
 * `ended`/`error` -> AudioPlayer menganggap trek selesai -> Tartil diputar ulang
 * dari awal, Adzan/Tarhim berhenti di tengah.
 *
 * SOLUSI: baca file utuh via plugin-fs lalu putar sebagai Blob URL (in-memory).
 * Blob URL dilayani langsung oleh Chromium dan mendukung seek/range secara penuh.
 */

const MIME_BY_EXT: Record<string, string> = {
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    mp4: 'audio/mp4',
    aac: 'audio/aac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg',
    flac: 'audio/flac',
    weba: 'audio/webm',
    webm: 'audio/webm',
};

export const getAudioMimeType = (filePath: string): string => {
    const ext = filePath.split('?')[0].split('.').pop()?.toLowerCase() || '';
    return MIME_BY_EXT[ext] || 'audio/mpeg';
};

/**
 * Baca file audio lokal secara utuh dan kembalikan Blob URL.
 * Pemanggil WAJIB memanggil `URL.revokeObjectURL()` bila sudah tidak dipakai.
 */
export const loadAudioBlobUrl = async (filePath: string): Promise<string> => {
    const data = await readFile(filePath);
    const blob = new Blob([data], { type: getAudioMimeType(filePath) });
    return URL.createObjectURL(blob);
};

/**
 * Versi aman: coba Blob URL, jika gagal fallback ke URL asset protocol.
 */
export const resolvePlayableAudioUrl = async (filePath: string): Promise<{ url: string; isBlob: boolean }> => {
    if (filePath.startsWith('blob:') || filePath.startsWith('http')) {
        return { url: filePath, isBlob: false };
    }
    try {
        return { url: await loadAudioBlobUrl(filePath), isBlob: true };
    } catch (err) {
        logger.warn(`Gagal memuat audio sebagai Blob, fallback ke asset protocol: ${filePath}`, {
            error: String(err),
        });
        return { url: convertFileSrc(filePath), isBlob: false };
    }
};
