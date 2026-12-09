/**
 * Media Storage Health Inspector & Orphan File Cleaner (Desktop Parity with alGaffar_tv MediaStorageManager.kt)
 *
 * Collects every local media file path actively referenced by AppStateSettings (including bare
 * filenames, `jws-assets/...` relative paths, and percent-encoded `asset://` / `asset.localhost`
 * URLs) and invokes the Rust `inspect_media_storage` / `clean_orphan_media` commands.
 *
 * Audio files under `jws-assets/audio/` are NEVER deleted by the orphan cleaner.
 */

import { invoke } from '@tauri-apps/api/core';
import type { AppStateSettings } from '../types/appState';

export interface OrphanFileEntry {
    relativePath: string;
    sizeBytes: number;
    sizeFormatted: string;
}

export interface StorageHealthSnapshot {
    usableBytes: number;
    totalBytes: number;
    usedPercent: number;
    jwsAssetsBytes: number;
    imagesBytes: number;
    audioBytes: number;
    videosBytes: number;
    otherBytes: number;
    totalFiles: number;
    orphanCount: number;
    orphanBytes: number;
    orphanFiles: OrphanFileEntry[];
    minSafeFreeBytes: number;
    isLowStorage: boolean;
    usableFormatted: string;
    totalFormatted: string;
    assetsFormatted: string;
    orphanFormatted: string;
}

export interface OrphanCleanResult {
    deletedCount: number;
    freedBytes: number;
    freedFormatted: string;
    failedCount: number;
}

const LEGACY_PRAYER_IMAGE_SLOTS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'default'] as const;

export function formatByteSize(bytes: number): string {
    const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
    if (safe >= 1_073_741_824) {
        return `${(safe / 1_073_741_824).toFixed(2)} GB`;
    }
    if (safe >= 1_048_576) {
        return `${(safe / 1_048_576).toFixed(1)} MB`;
    }
    if (safe >= 1024) {
        return `${Math.round(safe / 1024)} KB`;
    }
    return `${Math.round(safe)} B`;
}

function safeDecodeUri(input: string): string {
    try {
        return decodeURIComponent(input);
    } catch {
        return input;
    }
}

/**
 * Normalizes a raw setting media reference into 0 or more candidate relative paths inside `jws-assets/`.
 * Handles:
 * - `jws-assets/images/slides/foo.jpg` -> `['images/slides/foo.jpg']`
 * - `asset://localhost/%2F...%2Fjws-assets%2Fimages%2Fbrand%2Flogo.png` -> `['images/brand/logo.png']`
 * - `http://asset.localhost/C%3A%5C...%5Cjws-assets%5Cimages%5Cslides%5Ca.jpg` -> `['images/slides/a.jpg']`
 * - Bare filename `1733700000_poster.jpg` with `fallbackSubdirs = ['images/slides']` -> `['images/slides/1733700000_poster.jpg']`
 * - Ignores `data:`, `blob:`, external `http(s)://`, and public bundle paths like `/alGaffar.png`.
 */
export function normalizeAssetRelativePaths(
    raw: string | null | undefined,
    fallbackSubdirs: readonly string[] = []
): string[] {
    const trimmed = (raw || '').trim();
    if (!trimmed) return [];

    const lower = trimmed.toLowerCase();
    if (lower.startsWith('data:') || lower.startsWith('blob:')) {
        return [];
    }

    // Strip query string and hash fragment
    const withoutFrag = trimmed.split('#')[0];
    const withoutQuery = withoutFrag.split('?')[0];
    const wqLower = withoutQuery.toLowerCase();

    const isHttp = wqLower.startsWith('http://') || wqLower.startsWith('https://');
    const isTauriAssetHttp =
        wqLower.startsWith('http://asset.localhost/') || wqLower.startsWith('https://asset.localhost/');
    if (isHttp && !isTauriAssetHttp) {
        return [];
    }

    const decoded = safeDecodeUri(withoutQuery).replace(/\\/g, '/');
    const decodedLower = decoded.toLowerCase();
    const marker = 'jws-assets/';
    const markerIdx = decodedLower.indexOf(marker);

    if (markerIdx >= 0) {
        const sub = decoded.slice(markerIdx + marker.length).replace(/^\/+/, '');
        if (!sub || sub.split('/').includes('..')) return [];
        return [sub];
    }

    // Any remaining scheme URL or root-relative public asset path (e.g. '/alGaffar.png') is not inside jws-assets/
    if (
        decodedLower.startsWith('asset://') ||
        decodedLower.startsWith('file://') ||
        isTauriAssetHttp ||
        decoded.startsWith('/')
    ) {
        return [];
    }

    if (decoded.split('/').includes('..')) {
        return [];
    }

    if (decoded.includes('/')) {
        return [decoded];
    }

    // Bare filename stored by SlideEditorCard / assetManager -> map to known category subfolder(s)
    if (fallbackSubdirs.length > 0) {
        return fallbackSubdirs.map((dir) => `${dir.replace(/\/+$/, '')}/${decoded}`);
    }

    return [decoded];
}

/**
 * Collects all normalized relative media paths (under `jws-assets/`) actively referenced in `settings`.
 * Preserves assets for both enabled and disabled slides so toggling visibility never causes data loss.
 */
export function collectReferencedMediaPaths(settings: AppStateSettings): string[] {
    const refs = new Set<string>();
    const addRef = (raw: string | null | undefined, fallbackSubdirs: readonly string[] = []) => {
        for (const p of normalizeAssetRelativePaths(raw, fallbackSubdirs)) {
            refs.add(p);
        }
    };

    // 1. Brand logo
    addRef(settings.brand?.logo, ['images/brand', 'images/logo', 'images/custom']);

    // 2. Masjid QR custom image (Android TV backup compatibility)
    const qrWithCustom = settings.masjidQr as (AppStateSettings['masjidQr'] & { customQrImage?: string }) | undefined;
    addRef(qrWithCustom?.customQrImage, ['images/custom', 'images/media']);

    // 3. Slides (Desktop Slide.content + Android TV SlideItem imageUrl/videoUrl compatibility)
    const slides = settings.slides?.slides || [];
    for (const slide of slides) {
        const compatSlide = slide as typeof slide & { imageUrl?: string; videoUrl?: string };
        if (slide.type === 'image') {
            addRef(slide.content, ['images/slides']);
        } else if (slide.type === 'video') {
            addRef(slide.content, ['video/slides', 'videos']);
        }
        addRef(compatSlide.imageUrl, ['images/slides']);
        addRef(compatSlide.videoUrl, ['video/slides', 'videos']);
    }

    // 4. Android TV slideGroups compatibility (if imported via cross-platform restore)
    const compatSettings = settings as AppStateSettings & {
        slideGroups?: Array<{
            slides?: Array<{ type?: string; content?: string; imageUrl?: string; videoUrl?: string }>;
        }>;
    };
    if (Array.isArray(compatSettings.slideGroups)) {
        for (const group of compatSettings.slideGroups) {
            for (const s of group.slides || []) {
                if (s.type === 'image') addRef(s.content, ['images/slides']);
                if (s.type === 'video') addRef(s.content, ['video/slides', 'videos']);
                addRef(s.imageUrl, ['images/slides']);
                addRef(s.videoUrl, ['video/slides', 'videos']);
            }
        }
    }

    // 5. Media settings (Tartil/Tarhim videos & images + Khutbah/Sholat/Doa Adzan backgrounds)
    const media = settings.media;
    if (media) {
        addRef(media.tartilVideo, ['video/tartil', 'videos', 'media/tartil']);
        addRef(media.tarhimVideo, ['video/tarhim', 'videos', 'media/tarhim']);

        addRef(media.tartilImage, ['images/tartil', 'media/tartil']);
        for (const img of media.tartilImages || []) {
            addRef(img, ['images/tartil', 'media/tartil']);
        }
        addRef(media.tarhimImage, ['images/tarhim', 'media/tarhim']);
        for (const img of media.tarhimImages || []) {
            addRef(img, ['images/tarhim', 'media/tarhim']);
        }

        const bgFallback = ['images/custom', 'images/backgrounds', 'images/media'] as const;
        addRef(media.doaAdzanImage, bgFallback);
        addRef(media.khutbahJumatImage, bgFallback);
        addRef(media.khutbahIdulFitriImage, bgFallback);
        addRef(media.khutbahIdulAdhaImage, bgFallback);
        addRef(media.ceramahTarawihImage, bgFallback);
        addRef(media.sholat5WaktuImage, bgFallback);
        addRef(media.sholatJumatImage, bgFallback);
        addRef(media.sholatIdulFitriImage, bgFallback);
        addRef(media.sholatIdulAdhaImage, bgFallback);
        addRef(media.sholatTarawihWitirImage, bgFallback);
    }

    // 6. Protect legacy prayer-slot fallback images (TartilTarhimFullscreen getPrayerAssetPath)
    // when no explicit multi-slide tartil/tarhim images are configured
    const hasExplicitTartilImgs = Boolean(media?.tartilImage || (media?.tartilImages && media.tartilImages.length > 0));
    if (!hasExplicitTartilImgs) {
        for (const slot of LEGACY_PRAYER_IMAGE_SLOTS) {
            refs.add(`images/tartil/${slot}.jpg`);
        }
    }
    const hasExplicitTarhimImgs = Boolean(media?.tarhimImage || (media?.tarhimImages && media.tarhimImages.length > 0));
    if (!hasExplicitTarhimImgs) {
        for (const slot of LEGACY_PRAYER_IMAGE_SLOTS) {
            refs.add(`images/tarhim/${slot}.jpg`);
        }
    }

    return Array.from(refs).sort();
}

export async function inspectMediaStorage(settings: AppStateSettings): Promise<StorageHealthSnapshot> {
    const referencedPaths = collectReferencedMediaPaths(settings);
    return invoke<StorageHealthSnapshot>('inspect_media_storage', { referencedPaths });
}

export async function cleanOrphanMedia(settings: AppStateSettings): Promise<OrphanCleanResult> {
    const referencedPaths = collectReferencedMediaPaths(settings);
    return invoke<OrphanCleanResult>('clean_orphan_media', { referencedPaths });
}
