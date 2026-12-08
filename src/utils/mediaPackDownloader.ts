import { invoke, convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir, join } from '@tauri-apps/api/path';
import type { AppStateSettings } from '../types/appState';

/**
 * Official 1-Click CDN Manifest URLs (identical to alGaffar_tv AppEndpoints.kt)
 */
export const AUDIO_PACKS_MANIFEST_URL =
    'https://raw.githubusercontent.com/algaffartv-ops/releases/main/audio-packs.json';
export const IMAGE_PACKS_MANIFEST_URL =
    'https://raw.githubusercontent.com/algaffartv-ops/releases/main/image-packs.json';

export interface AudioPackTrack {
    category: string; // 'tartil' | 'tarhim' | 'adzan' | 'custom'
    slot: string;     // 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'default' | filename
    url: string;
    sha256?: string;
}

export interface AudioPackItem {
    id: string;
    title: string;
    description: string;
    sizeLabel?: string;
    tracks: AudioPackTrack[];
}

export interface ImagePackAsset {
    target: string; // 'slide_image' | 'tartil_image' | 'tarhim_image' | 'doa_adzan' | 'logo' | ...
    title?: string;
    fileName?: string;
    url: string;
    sha256?: string;
    duration?: number;
    overwrite?: boolean;
}

export interface ImagePackItem {
    id: string;
    title: string;
    description: string;
    sizeLabel?: string;
    assets: ImagePackAsset[];
}

export interface PackDownloadProgress {
    completed: number;
    total: number;
    currentLabel: string;
    succeeded: number;
    failed: string[];
    totalBytes: number;
}

const VALID_AUDIO_SLOTS = new Set(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumat', 'default']);

function sanitizeFileName(raw: string, fallback: string): string {
    const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.+/g, '.').replace(/^\.+|\.+$/g, '');
    return cleaned || fallback;
}

export async function fetchAudioPacksCatalog(): Promise<AudioPackItem[]> {
    const raw = await invoke<string>('fetch_online_csv', { url: AUDIO_PACKS_MANIFEST_URL });
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.packs) ? parsed.packs : [];
}

export async function fetchImagePacksCatalog(): Promise<ImagePackItem[]> {
    const raw = await invoke<string>('fetch_online_csv', { url: IMAGE_PACKS_MANIFEST_URL });
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.packs) ? parsed.packs : [];
}

export async function downloadAudioPack(
    pack: AudioPackItem,
    onProgress?: (progress: PackDownloadProgress) => void
): Promise<PackDownloadProgress> {
    const failed: string[] = [];
    let succeeded = 0;
    let totalBytes = 0;

    for (let i = 0; i < pack.tracks.length; i++) {
        const track = pack.tracks[i];
        const safeCategory = (track.category || 'adzan').toLowerCase();
        const label = `${safeCategory.toUpperCase()} (${track.slot || 'default'})`;

        onProgress?.({
            completed: i,
            total: pack.tracks.length,
            currentLabel: label,
            succeeded,
            failed: [...failed],
            totalBytes,
        });

        let relPath: string;
        if (safeCategory === 'tartil' || safeCategory === 'tarhim' || safeCategory === 'adzan') {
            const slotLower = (track.slot || 'default').toLowerCase();
            const slot = VALID_AUDIO_SLOTS.has(slotLower) ? slotLower : 'default';
            relPath = `jws-assets/audio/${safeCategory}/${slot}.mp3`;
        } else {
            const base = sanitizeFileName(track.slot || `track_${i + 1}.mp3`, `track_${i + 1}.mp3`);
            const fileName = base.includes('.') ? base : `${base}.mp3`;
            relPath = `jws-assets/audio/custom/${fileName}`;
        }

        try {
            const saved = await invoke<number>('download_pack_asset', {
                url: track.url,
                relPath,
            });
            succeeded += 1;
            totalBytes += saved;

            // If this is a 'default' track for tartil/tarhim/adzan, also populate prayer slots
            // that don't have a dedicated track in this pack so AudioSettingsForm shows them immediately
            if (
                (safeCategory === 'tartil' || safeCategory === 'tarhim' || safeCategory === 'adzan') &&
                (track.slot || 'default').toLowerCase() === 'default'
            ) {
                const dedicatedSlots = new Set(
                    pack.tracks
                        .filter((t) => (t.category || '').toLowerCase() === safeCategory)
                        .map((t) => (t.slot || '').toLowerCase())
                );
                const prayerSlots = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumat'];
                for (const pSlot of prayerSlots) {
                    if (!dedicatedSlots.has(pSlot)) {
                        await invoke<number>('download_pack_asset', {
                            url: track.url,
                            relPath: `jws-assets/audio/${safeCategory}/${pSlot}.mp3`,
                        }).catch(() => {});
                    }
                }
            }
        } catch (err) {
            failed.push(`${label}: ${err instanceof Error ? err.message : String(err)}`);
        }
    }

    const done: PackDownloadProgress = {
        completed: pack.tracks.length,
        total: pack.tracks.length,
        currentLabel: 'Selesai',
        succeeded,
        failed,
        totalBytes,
    };
    onProgress?.(done);
    return done;
}

export async function downloadImagePack(
    pack: ImagePackItem,
    onProgress?: (progress: PackDownloadProgress) => void
): Promise<PackDownloadProgress & { downloadedAssets: Array<{ target: string; relPath: string; title: string; duration: number }> }> {
    const failed: string[] = [];
    const downloadedAssets: Array<{ target: string; relPath: string; title: string; duration: number }> = [];
    let succeeded = 0;
    let totalBytes = 0;

    for (let i = 0; i < pack.assets.length; i++) {
        const asset = pack.assets[i];
        const target = (asset.target || 'slide_image').toLowerCase();
        const label = asset.title || asset.fileName || `${target}_${i + 1}`;

        onProgress?.({
            completed: i,
            total: pack.assets.length,
            currentLabel: label,
            succeeded,
            failed: [...failed],
            totalBytes,
        });

        const urlTail = asset.url.split('/').pop()?.split('?')[0] || `img_${i + 1}.jpg`;
        const fileName = sanitizeFileName(asset.fileName || urlTail, `img_${i + 1}.jpg`);
        const folder =
            target === 'slide_image'
                ? 'slides'
                : target === 'tartil_image'
                ? 'tartil'
                : target === 'tarhim_image'
                ? 'tarhim'
                : target === 'logo'
                ? 'brand'
                : 'backgrounds';
        const relPath = `jws-assets/images/${folder}/${fileName}`;

        try {
            const saved = await invoke<number>('download_pack_asset', {
                url: asset.url,
                relPath,
            });
            succeeded += 1;
            totalBytes += saved;
            downloadedAssets.push({
                target,
                relPath,
                title: asset.title || fileName,
                duration: asset.duration || 12,
            });
        } catch (err) {
            failed.push(`${label}: ${err instanceof Error ? err.message : String(err)}`);
        }
    }

    const done = {
        completed: pack.assets.length,
        total: pack.assets.length,
        currentLabel: 'Selesai',
        succeeded,
        failed,
        totalBytes,
        downloadedAssets,
    };
    onProgress?.(done);
    return done;
}

export interface DownloadedImageAsset {
    target: string;
    relPath: string;
    title: string;
    duration: number;
}

/**
 * Resolve downloaded pack assets to playable asset:// URLs and map them
 * into AppStateSettings (slides, media slots, and brand logo).
 */
export async function resolveAndApplyImagePackToSettings(
    downloadedAssets: DownloadedImageAsset[],
    setSettings: React.Dispatch<React.SetStateAction<AppStateSettings>>
): Promise<void> {
    if (downloadedAssets.length === 0) return;

    const baseDir = await appDataDir();
    const resolvedList = await Promise.all(
        downloadedAssets.map(async (asset) => {
            const fullPath = await join(baseDir, asset.relPath);
            return {
                ...asset,
                fileName: asset.relPath.split('/').pop() || asset.relPath,
                assetUrl: convertFileSrc(fullPath),
            };
        })
    );

    setSettings((prev) => {
        const nextMedia = { ...prev.media };
        const nextBrand = { ...prev.brand };
        const existingSlides = [...(prev.slides?.slides || [])];
        const tartilImgs = [...(prev.media?.tartilImages || [])];
        const tarhimImgs = [...(prev.media?.tarhimImages || [])];

        for (const asset of resolvedList) {
            switch (asset.target) {
                case 'slide_image':
                    if (!existingSlides.some((s) => s.content === asset.fileName)) {
                        existingSlides.push({
                            id: `cdn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                            type: 'image',
                            content: asset.fileName,
                            duration: asset.duration || 12,
                            enabled: true,
                            title: asset.title,
                        });
                    }
                    break;
                case 'tartil_image':
                    if (!tartilImgs.includes(asset.assetUrl)) tartilImgs.push(asset.assetUrl);
                    nextMedia.tartilImages = tartilImgs;
                    nextMedia.tartilImage = tartilImgs[0];
                    break;
                case 'tarhim_image':
                    if (!tarhimImgs.includes(asset.assetUrl)) tarhimImgs.push(asset.assetUrl);
                    nextMedia.tarhimImages = tarhimImgs;
                    nextMedia.tarhimImage = tarhimImgs[0];
                    break;
                case 'doa_adzan':
                    nextMedia.doaAdzanImage = asset.assetUrl;
                    break;
                case 'khutbah_jumat':
                    nextMedia.khutbahJumatImage = asset.assetUrl;
                    break;
                case 'khutbah_idul_fitri':
                    nextMedia.khutbahIdulFitriImage = asset.assetUrl;
                    break;
                case 'khutbah_idul_adha':
                    nextMedia.khutbahIdulAdhaImage = asset.assetUrl;
                    break;
                case 'ceramah_tarawih':
                    nextMedia.ceramahTarawihImage = asset.assetUrl;
                    break;
                case 'sholat_5_waktu':
                    nextMedia.sholat5WaktuImage = asset.assetUrl;
                    break;
                case 'sholat_jumat':
                    nextMedia.sholatJumatImage = asset.assetUrl;
                    break;
                case 'sholat_idul_fitri':
                    nextMedia.sholatIdulFitriImage = asset.assetUrl;
                    break;
                case 'sholat_idul_adha':
                    nextMedia.sholatIdulAdhaImage = asset.assetUrl;
                    break;
                case 'sholat_tarawih_witir':
                    nextMedia.sholatTarawihWitirImage = asset.assetUrl;
                    break;
                case 'logo':
                    nextBrand.logo = asset.assetUrl;
                    break;
            }
        }
        return {
            ...prev,
            brand: nextBrand,
            media: nextMedia,
            slides: {
                ...prev.slides,
                slides: existingSlides,
            },
        };
    });
}
