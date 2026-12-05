import { invoke } from '@tauri-apps/api/core';
import { getVersion } from '@tauri-apps/api/app';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import packageJson from '../../package.json';

export const FALLBACK_APP_VERSION: string = packageJson.version || '1.0.4';

/**
 * Shared single-repo manifest endpoint for JWS Al-Gaffar Desktop (Tauri v2).
 * Uses `desktop-latest.json` on `algaffartv-ops/releases` so it never collides
 * with Android TV's `ota-manifest.json` in the same repository.
 */
export const DESKTOP_OTA_MANIFEST_URL =
    'https://raw.githubusercontent.com/algaffartv-ops/releases/main/desktop-latest.json';

export interface DesktopUpdateCheckResult {
    hasUpdate: boolean;
    currentVersion: string;
    version?: string;
    date?: string;
    body?: string;
    rawUpdate?: Update | null;
    message: string;
}

export interface DesktopUpdateDownloadProgress {
    downloadedBytes: number;
    totalBytes: number;
    percent: number;
    stage: 'starting' | 'downloading' | 'installing' | 'relaunching';
}

export function isTauriRuntime(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getCurrentAppVersion(): Promise<string> {
    if (!isTauriRuntime()) return FALLBACK_APP_VERSION;
    try {
        return await getVersion();
    } catch {
        return FALLBACK_APP_VERSION;
    }
}

export async function checkForDesktopUpdate(): Promise<DesktopUpdateCheckResult> {
    const currentVersion = await getCurrentAppVersion();
    if (!isTauriRuntime()) {
        return {
            hasUpdate: false,
            currentVersion,
            rawUpdate: null,
            message: 'Pemeriksaan OTA hanya tersedia pada aplikasi Desktop Tauri.',
        };
    }

    try {
        const update = await check();
        if (!update) {
            return {
                hasUpdate: false,
                currentVersion,
                rawUpdate: null,
                message: `JWS Al-Gaffar Desktop sudah menggunakan versi terbaru (v${currentVersion}).`,
            };
        }

        return {
            hasUpdate: true,
            currentVersion,
            version: update.version,
            date: update.date,
            body: update.body,
            rawUpdate: update,
            message: `Pembaruan tersedia: v${update.version} (terpasang v${currentVersion}).`,
        };
    } catch (err) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const lower = rawMsg.toLowerCase();
        if (lower.includes('pubkey') || lower.includes('public key') || lower.includes('signature')) {
            throw new Error(
                'Kunci publik (pubkey) updater belum dikonfigurasi pada build ini. Isi pubkey di src-tauri/tauri.conf.json sebelum merilis.'
            );
        }
        if (lower.includes('404') || lower.includes('not found')) {
            throw new Error(
                'Manifest desktop-latest.json belum tersedia di GitHub (algaffartv-ops/releases).'
            );
        }
        throw new Error(`Gagal memeriksa pembaruan OTA: ${rawMsg}`);
    }
}

export async function downloadAndInstallDesktopUpdate(
    update: Update,
    onProgress?: (progress: DesktopUpdateDownloadProgress) => void
): Promise<void> {
    let totalBytes = 0;
    let downloadedBytes = 0;

    onProgress?.({
        downloadedBytes: 0,
        totalBytes: 0,
        percent: 0,
        stage: 'starting',
    });

    await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
            totalBytes = event.data.contentLength ?? 0;
            downloadedBytes = 0;
            onProgress?.({
                downloadedBytes,
                totalBytes,
                percent: 0,
                stage: 'downloading',
            });
        } else if (event.event === 'Progress') {
            downloadedBytes += event.data.chunkLength;
            const percent =
                totalBytes > 0
                    ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
                    : 0;
            onProgress?.({
                downloadedBytes,
                totalBytes,
                percent,
                stage: 'downloading',
            });
        } else if (event.event === 'Finished') {
            onProgress?.({
                downloadedBytes: totalBytes || downloadedBytes,
                totalBytes,
                percent: 100,
                stage: 'installing',
            });
        }
    });

    onProgress?.({
        downloadedBytes: totalBytes || downloadedBytes,
        totalBytes,
        percent: 100,
        stage: 'relaunching',
    });

    try {
        await invoke('relaunch_after_update');
    } catch {
        await relaunch();
    }
}
