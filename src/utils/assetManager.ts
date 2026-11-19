/**
 * Asset Manager for JWS
 * Manages audio, video, and images stored in App Data Directory
 * 
 * Directory Structure:
 * appDataDir/jws-assets/
 *   ├── audio/
 *   │   ├── tartil/{prayerId}.mp3
 *   │   ├── tarhim/{prayerId}.mp3
 *   │   └── adzan/{prayerId}.mp3 or default.mp3
 *   ├── video/
 *   │   ├── slides/*.mp4
 *   │   └── screensaver/*.mp4
 *   └── images/
 *       ├── tartil/{prayerId}.jpg
 *       ├── tarhim/{prayerId}.jpg
 *       ├── slides/*.jpg
 *       └── screensaver/*.jpg
 */

import { appDataDir, join } from '@tauri-apps/api/path';
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { exists, mkdir, readDir, writeFile, remove, readFile, stat } from '@tauri-apps/plugin-fs';
import { PrayerId } from '../types/appState';
import { logger } from './logger';
import { resolvePlayableAudioUrl } from './audioSource';

const ASSETS_FOLDER = 'jws-assets';

// Asset types
export type AssetType = 'audio' | 'video' | 'image';
export type AssetCategory = 'tartil' | 'tarhim' | 'adzan' | 'slides' | 'screensaver' | 'custom';

/**
 * Get media resolution (images/videos)
 */
export const getMediaResolution = async (file: File): Promise<{ width: number, height: number }> => {
    return new Promise((resolve) => {
        if (file.type.startsWith('image/')) {
            const img = new Image();
            const objectUrl = URL.createObjectURL(file);
            img.onload = () => {
                resolve({ width: img.width, height: img.height });
                URL.revokeObjectURL(objectUrl);
            };
            img.onerror = () => {
                resolve({ width: 0, height: 0 });
                URL.revokeObjectURL(objectUrl);
            };
            img.src = objectUrl;
        } else if (file.type.startsWith('video/')) {
            const video = document.createElement('video');
            video.preload = 'metadata';
            const objectUrl = URL.createObjectURL(file);
            video.onloadedmetadata = () => {
                resolve({ width: video.videoWidth, height: video.videoHeight });
                URL.revokeObjectURL(objectUrl);
            };
            video.onerror = () => {
                resolve({ width: 0, height: 0 });
                URL.revokeObjectURL(objectUrl);
            };
            video.src = objectUrl;
        } else {
            resolve({ width: 0, height: 0 });
        }
    });
};

/**
 * Validate media file size and type
 */
export const validateMediaFile = async (file: File, type: 'image' | 'video'): Promise<{ 
    status: 'ok' | 'warning' | 'error', 
    message?: string,
    resolution?: { width: number, height: number }
}> => {
    const MAX_IMG_SIZE = 5 * 1024 * 1024; // Diperbesar ke 5MB karena ada kompresi otomatis nanti
    const MAX_VID_SIZE = 100 * 1024 * 1024; // Diperbesar ke 100MB agar 4K bisa masuk

    let resolution = { width: 0, height: 0 };
    if (type === 'image' || type === 'video') {
        resolution = await getMediaResolution(file);
    }

    if (type === 'image') {
        if (!file.type.startsWith('image/')) return { status: 'error', message: 'File harus berupa gambar' };
        if (file.size > MAX_IMG_SIZE) {
            return {
                status: 'error',
                message: `Ukuran gambar terlalu besar (${(file.size / 1024 / 1024).toFixed(2)} MB). Maksimal 5MB.`
            };
        }
    } else {
        if (!file.type.startsWith('video/')) return { status: 'error', message: 'File harus berupa video' };
        if (file.size > MAX_VID_SIZE) {
            return {
                status: 'error',
                message: `Ukuran video terlalu besar (${(file.size / 1024 / 1024).toFixed(2)} MB). Maksimal 100MB.`
            };
        }
    }
    return { status: 'ok', resolution };
};


/**
 * Get base assets path
 */
export const getAssetsBasePath = async (): Promise<string> => {
    const appData = await appDataDir();
    return await join(appData, ASSETS_FOLDER);
};

/**
 * Initialize assets directory structure
 */
export const initializeAssetsDirectory = async (): Promise<void> => {
    try {
        const basePath = await getAssetsBasePath();
        if (!(await exists(basePath))) {
            await mkdir(basePath, { recursive: true });
        }

        // Create subdirectories
        const dirs = [
            'audio/tartil', 'audio/tarhim', 'audio/adzan', 'audio/custom',
            'video/slides', 'video/screensaver', 'video/tartil', 'video/tarhim',
            'images/tartil', 'images/tarhim', 'images/slides', 'images/screensaver', 'images/custom'
        ];

        for (const dir of dirs) {
            const dirPath = await join(basePath, dir);
            if (!(await exists(dirPath))) {
                await mkdir(dirPath, { recursive: true });
            }
        }
    } catch (error) {
        logger.error('Failed to initialize assets directory', error instanceof Error ? error : new Error(String(error)));
    }
};

/**
 * Get specific asset path
 */
export const getAssetPath = async (
    type: AssetType,
    category: AssetCategory,
    filename: string
): Promise<string> => {
    const basePath = await getAssetsBasePath();
    const typeFolder = type === 'image' ? 'images' : type;
    return await join(basePath, typeFolder, category, filename);
};

// In-memory caches with bounded size
const assetUrlCache = new Map<string, string>();
const audioDurationCache = new Map<string, number>();
const videoDurationCache = new Map<string, number>();
const MAX_ASSET_CACHE_SIZE = 150;

export const invalidateAssetCaches = (type: AssetType, category: AssetCategory, filename: string, fullPath?: string) => {
    assetUrlCache.delete(`${type}:${category}:${filename}`);
    videoDurationCache.delete(`${category}:${filename}`);
    if (fullPath) {
        audioDurationCache.delete(fullPath);
    }
};

export const clearCategoryCache = (type: AssetType, category: AssetCategory) => {
    const prefix = `${type}:${category}:`;
    for (const key of Array.from(assetUrlCache.keys())) {
        if (key.startsWith(prefix)) {
            assetUrlCache.delete(key);
        }
    }
    const vidPrefix = `${category}:`;
    for (const key of Array.from(videoDurationCache.keys())) {
        if (key.startsWith(vidPrefix)) {
            videoDurationCache.delete(key);
        }
    }
    audioDurationCache.clear();
};

const CHUNK_SIZE = 256 * 1024; // 256 KB per IPC chunk

const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
        const sub = bytes.subarray(i, Math.min(i + step, bytes.length));
        binary += String.fromCharCode.apply(null, Array.from(sub));
    }
    return btoa(binary);
};

/**
 * Save a File/Blob in 256 KB Base64 chunks directly via Rust `save_asset_chunk`.
 * Prevents multi-megabyte JSON array serialization over Android WebView IPC.
 */
export const saveFileAsset = async (
    type: AssetType,
    category: AssetCategory,
    filename: string,
    file: Blob,
    onProgress?: (percent: number) => void
): Promise<void> => {
    const total = file.size;
    if (total === 0) {
        throw new Error('File kosong (0 byte)');
    }

    let offset = 0;
    let savedPath = '';

    while (offset < total) {
        const end = Math.min(offset + CHUNK_SIZE, total);
        const sliceBuffer = await file.slice(offset, end).arrayBuffer();
        const chunkBytes = new Uint8Array(sliceBuffer);
        const chunkBase64 = uint8ArrayToBase64(chunkBytes);

        savedPath = await invoke<string>('save_asset_chunk', {
            assetType: type,
            category,
            filename,
            chunkBase64,
            append: offset > 0
        });

        offset = end;
        if (onProgress) {
            onProgress(Math.round((offset / total) * 100));
        }
    }

    invalidateAssetCaches(type, category, filename, savedPath || undefined);
};

/**
 * Save asset file (standard) using chunked Base64 IPC to avoid OOM on Android TV
 */
export const saveAsset = async (
    type: AssetType,
    category: AssetCategory,
    filename: string,
    data: Uint8Array
): Promise<void> => {
    try {
        let offset = 0;
        let savedPath = '';
        const total = data.byteLength;

        if (total === 0) {
            throw new Error('Data file kosong (0 byte)');
        }

        while (offset < total) {
            const end = Math.min(offset + CHUNK_SIZE, total);
            const chunkBytes = data.subarray(offset, end);
            const chunkBase64 = uint8ArrayToBase64(chunkBytes);

            savedPath = await invoke<string>('save_asset_chunk', {
                assetType: type,
                category,
                filename,
                chunkBase64,
                append: offset > 0
            });
            offset = end;
        }

        invalidateAssetCaches(type, category, filename, savedPath || undefined);
        return;
    } catch (chunkErr) {
        logger.warn('save_asset_chunk fallback to writeFile', {
            error: chunkErr instanceof Error ? chunkErr.message : String(chunkErr)
        });
    }

    const basePath = await getAssetsBasePath();
    const typeFolder = type === 'image' ? 'images' : type;
    const categoryDir = await join(basePath, typeFolder, category);
    if (!(await exists(categoryDir))) {
        await mkdir(categoryDir, { recursive: true });
    }
    const path = await join(categoryDir, filename);
    await writeFile(path, data);
    invalidateAssetCaches(type, category, filename, path);
};

/**
 * Save asset file with optimization (Resizing & Compression)
 * Only affects images. Videos and other types fall back to standard save.
 */
export const saveOptimizedAsset = async (
    type: AssetType,
    category: AssetCategory,
    filename: string,
    data: Uint8Array,
    options: { maxWidth?: number, maxHeight?: number, quality?: number } = {}
): Promise<void> => {
    if (type !== 'image') {
        return saveAsset(type, category, filename, data);
    }

    const { maxWidth = 1920, maxHeight = 1080, quality = 80 } = options;
    const basePath = await getAssetsBasePath();
    const typeFolder = 'images';
    const categoryDir = await join(basePath, typeFolder, category);
    if (!(await exists(categoryDir))) {
        await mkdir(categoryDir, { recursive: true });
    }
    const path = await join(categoryDir, filename);

    try {
        await invoke('optimize_and_save_image', {
            bytes: Array.from(data), // Convert Uint8Array to number array for Tauri
            path,
            maxWidth,
            maxHeight,
            quality
        });
        invalidateAssetCaches(type, category, filename, path);
    } catch (error) {
        logger.error('Failed to save optimized asset, falling back to standard save', error instanceof Error ? error : new Error(String(error)));
        // Fallback to standard save if optimization fails
        await saveAsset(type, category, filename, data);
    }
};

/**
 * Get prayer asset path
 * returns null if not found
 */
export const getPrayerAssetPath = async (
    type: AssetType,
    category: AssetCategory, // 'tartil' | 'tarhim' | 'adzan'
    prayerId: PrayerId
): Promise<string | null> => {
    const basePath = await getAssetsBasePath();
    const typeFolder = type === 'image' ? 'images' : type;
    const ext = type === 'audio' ? '.mp3' : type === 'video' ? '.mp4' : '.jpg';

    // Try prayer-specific file first
    const specificPath = await join(basePath, typeFolder, category, `${prayerId}${ext}`);
    if (await exists(specificPath)) {
        return specificPath;
    }

    // Fall back to default file
    const defaultPath = await join(basePath, typeFolder, category, `default${ext}`);
    if (await exists(defaultPath)) {
        return defaultPath;
    }

    return null;
};

/**
 * Get audio duration in seconds
 * Streams metadata via convertFileSrc without loading full MP3 into JS heap.
 */
export const getAudioDuration = async (path: string): Promise<number> => {
    const cachedDuration = audioDurationCache.get(path);
    if (cachedDuration !== undefined) {
        return cachedDuration;
    }

    let resolvedUrl = '';
    let isBlobUrl = false;
    try {
        const res = await resolvePlayableAudioUrl(path);
        resolvedUrl = res.url;
        isBlobUrl = res.isBlob;
    } catch (error) {
        logger.error('Error resolving audio URL for duration', error instanceof Error ? error : new Error(String(error)), { path });
        return 240;
    }

    return new Promise((resolve) => {
        const audio = new Audio();
        audio.preload = 'metadata';

        const cleanupAudio = () => {
            audio.onloadedmetadata = null;
            audio.onerror = null;
            audio.removeAttribute('src');
            audio.load();
            if (isBlobUrl && resolvedUrl) {
                URL.revokeObjectURL(resolvedUrl);
                resolvedUrl = '';
            }
        };

        const finish = (duration: number) => {
            clearTimeout(timeout);
            cleanupAudio();
            if (audioDurationCache.size >= MAX_ASSET_CACHE_SIZE) {
                const firstKey = audioDurationCache.keys().next().value;
                if (firstKey !== undefined) audioDurationCache.delete(firstKey);
            }
            audioDurationCache.set(path, duration);
            resolve(duration);
        };

        const timeout = setTimeout(() => {
            logger.warn('Audio duration timeout, using fallback', { path });
            finish(240);
        }, 8000);

        audio.onloadedmetadata = () => {
            const duration = audio.duration;
            if (duration && isFinite(duration) && duration > 0) {
                finish(duration);
            } else {
                finish(240);
            }
        };

        audio.onerror = () => {
            logger.warn('Audio duration metadata load fallback', { path });
            finish(240);
        };

        try {
            audio.src = resolvedUrl;
            audio.load();
        } catch (error) {
            logger.error('Error getting audio duration', error instanceof Error ? error : new Error(String(error)), { path });
            finish(240);
        }
    });
};

/**
 * Get video duration in seconds
 * Streams metadata via convertFileSrc / getAssetFileUrl
 */
export const getVideoDuration = async (
    category: AssetCategory,
    filename: string
): Promise<number> => {
    if (!filename) return 0;
    const cacheKey = `${category}:${filename}`;
    const cached = videoDurationCache.get(cacheKey);
    if (cached !== undefined) {
        return cached;
    }

    try {
        const fileUrl = await getAssetFileUrl('video', category, filename);
        if (!fileUrl) return 0;

        return new Promise((resolve) => {
            const video = document.createElement('video');
            video.preload = 'metadata';

            const cleanup = () => {
                video.onloadedmetadata = null;
                video.onerror = null;
                video.removeAttribute('src');
                video.load();
            };

            const timer = setTimeout(() => {
                cleanup();
                logger.warn('Video duration timeout, defaulting to 0', { category, filename });
                resolve(0);
            }, 8000);

            video.onloadedmetadata = () => {
                clearTimeout(timer);
                const duration = video.duration;
                cleanup();
                if (duration && isFinite(duration) && duration > 0) {
                    if (videoDurationCache.size >= MAX_ASSET_CACHE_SIZE) {
                        const firstKey = videoDurationCache.keys().next().value;
                        if (firstKey !== undefined) videoDurationCache.delete(firstKey);
                    }
                    videoDurationCache.set(cacheKey, duration);
                    resolve(duration);
                } else {
                    resolve(0);
                }
            };

            video.onerror = () => {
                clearTimeout(timer);
                cleanup();
                logger.warn('Video duration metadata load failed', { category, filename });
                resolve(0);
            };

            video.src = fileUrl;
        });
    } catch (error) {
        logger.error('Error getting video duration', error instanceof Error ? error : new Error(String(error)), { category, filename });
        return 0;
    }
};

/**
 * List all assets in a category
 */
export const listAssets = async (
    type: AssetType,
    category: AssetCategory
): Promise<string[]> => {
    try {
        const basePath = await getAssetsBasePath();
        const typeFolder = type === 'image' ? 'images' : type;
        const categoryPath = await join(basePath, typeFolder, category);

        if (!(await exists(categoryPath))) {
            return [];
        }

        const entries = await readDir(categoryPath);
        return entries
            .filter(entry => entry.isFile)
            .map(entry => entry.name);
    } catch (error) {
        logger.error(`Error listing assets for ${type}/${category}`, error instanceof Error ? error : new Error(String(error)), {
            type,
            category
        });
        return [];
    }
};

/**
 * Delete asset
 */
export const deleteAsset = async (
    type: AssetType,
    category: AssetCategory,
    filename: string
): Promise<boolean> => {
    try {
        const path = await getAssetPath(type, category, filename);
        invalidateAssetCaches(type, category, filename, path);
        if (await exists(path)) {
            await remove(path);
            return true;
        }
        return false;
    } catch (error) {
        logger.error(`Error deleting asset ${type}/${category}/${filename}`, error instanceof Error ? error : new Error(String(error)), {
            type,
            category,
            filename
        });
        return false;
    }
};

/**
 * Get synchronously cached asset file URL if already resolved.
 * Returns null if not yet cached or if it's an async local path.
 */
export const getCachedAssetFileUrl = (
    type: AssetType,
    category: AssetCategory,
    filename: string
): string | null => {
    if (!filename) return null;
    if (filename.startsWith('http') || filename.startsWith('file:') || filename.startsWith('asset:') || filename.startsWith('blob:')) {
        return filename;
    }
    const key = `${type}:${category}:${filename}`;
    return assetUrlCache.get(key) || null;
};

/**
 * Preload a single asset URL into cache without forcing mass uncompressed bitmap decoding in RAM.
 */
export const preloadAsset = async (
    type: AssetType,
    category: AssetCategory,
    filename: string
): Promise<string> => {
    return await getAssetFileUrl(type, category, filename);
};

/**
 * Preload multiple asset URLs concurrently.
 */
export const preloadAssets = async (
    items: Array<{ type: AssetType; category: AssetCategory; filename: string }>
): Promise<void> => {
    await Promise.allSettled(
        items.map(item => preloadAsset(item.type, item.category, item.filename))
    );
};

/**
 * Get asset file URL (for <img>, <video>, <audio>)
 * using Tauri's convertFileSrc with bounded memory caching
 */
export const getAssetFileUrl = async (
    type: AssetType,
    category: AssetCategory,
    filename: string
): Promise<string> => {
    if (!filename) return '';
    if (filename.startsWith('http') || filename.startsWith('file:') || filename.startsWith('asset:') || filename.startsWith('blob:')) {
        return filename;
    }
    const key = `${type}:${category}:${filename}`;
    const cached = assetUrlCache.get(key);
    if (cached) return cached;

    const path = await getAssetPath(type, category, filename);
    const fileUrl = convertFileSrc(path);
    if (assetUrlCache.size >= MAX_ASSET_CACHE_SIZE) {
        const firstKey = assetUrlCache.keys().next().value;
        if (firstKey !== undefined) assetUrlCache.delete(firstKey);
    }
    assetUrlCache.set(key, fileUrl);
    return fileUrl;
};

/**
 * Check if an asset exists and return its URL for preview.
 * This is used for "Re-hydration" logic from SSD to UI.
 */
export const getAssetUrlIfExists = async (
    type: AssetType,
    category: AssetCategory,
    filename: string
): Promise<string | null> => {
    try {
        const path = await getAssetPath(type, category, filename);
        if (await exists(path)) {
            return convertFileSrc(path);
        }
        return null;
    } catch (e) {
        return null;
    }
};

const MAX_IMAGE_FALLBACK_BYTES_ANDROID = 5 * 1024 * 1024;
const MAX_IMAGE_FALLBACK_BYTES_DESKTOP = 10 * 1024 * 1024;
const MAX_VIDEO_FALLBACK_BYTES_DESKTOP = 25 * 1024 * 1024;

/**
 * Safe fallback loader when asset:// streaming fails.
 * Prevents OOM crashes on low-RAM Android TVs by blocking video Blob fallbacks
 * on Android and enforcing strict file-size caps via stat() before readFile().
 */
export const loadFallbackBlobUrl = async (
    type: 'image' | 'video',
    category: AssetCategory,
    filename: string
): Promise<string | null> => {
    if (!filename || filename.startsWith('http') || filename.startsWith('blob:') || filename.startsWith('data:')) {
        return null;
    }

    const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent || '');
    if (isAndroid && type === 'video') {
        logger.warn('Skipping video Blob fallback on Android to prevent OOM', { category, filename });
        return null;
    }

    try {
        const path = await getAssetPath(type, category, filename);
        const fileInfo = await stat(path);
        const maxBytes = type === 'image'
            ? (isAndroid ? MAX_IMAGE_FALLBACK_BYTES_ANDROID : MAX_IMAGE_FALLBACK_BYTES_DESKTOP)
            : MAX_VIDEO_FALLBACK_BYTES_DESKTOP;

        if (fileInfo.size > maxBytes) {
            logger.warn('Skipping Blob fallback: file exceeds safe memory limit', {
                type,
                category,
                filename,
                sizeBytes: fileInfo.size,
                maxBytes,
            });
            return null;
        }

        const data = await readFile(path);
        const lower = filename.toLowerCase();
        const mimeType = type === 'image'
            ? (lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : 'image/jpeg')
            : 'video/mp4';
        return URL.createObjectURL(new Blob([data], { type: mimeType }));
    } catch (error) {
        logger.error('Fallback Blob load failed', error instanceof Error ? error : new Error(String(error)), {
            type,
            category,
            filename,
        });
        return null;
    }
};



/**
 * Get audio playlist (list of file paths)
 * Checks for:
 * 1. Specific folder: audio/{category}/{prayerId}/*.mp3
 * 2. Specific file: audio/{category}/{prayerId}.mp3
 * 3. Default folder: audio/{category}/default/*.mp3
 * 4. Default file: audio/{category}/default.mp3
 */
export const getAudioPlaylist = async (
    category: AssetCategory,
    prayerId: PrayerId
): Promise<string[]> => {
    const basePath = await getAssetsBasePath();
    const typeFolder = 'audio';

    // 1. Check specific folder
    const specificFolder = await join(basePath, typeFolder, category, prayerId);
    if (await exists(specificFolder)) {
        // It's a directory? Read all mp3 files
        try {
            const entries = await readDir(specificFolder);
            const files = entries
                .filter(e => e.isFile && e.name.toLowerCase().endsWith('.mp3'))
                .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

            if (files.length > 0) {
                const resolvedFiles = await Promise.all(files.map(e => join(specificFolder, e.name)));
                return resolvedFiles;
            }
        } catch (e) {
            logger.warn(`Failed to read specific folder ${specificFolder}`, { error: e instanceof Error ? e.message : String(e) });
        }
    }

    // 2. Check specific file
    const specificFile = await join(basePath, typeFolder, category, `${prayerId}.mp3`);
    if (await exists(specificFile)) {
        return [specificFile];
    }

    // 3. Check default folder
    const defaultFolder = await join(basePath, typeFolder, category, 'default');
    if (await exists(defaultFolder)) {
        try {
            const entries = await readDir(defaultFolder);
            const files = entries
                .filter(e => e.isFile && e.name.toLowerCase().endsWith('.mp3'))
                .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

            if (files.length > 0) {
                const resolvedFiles = await Promise.all(files.map(e => join(defaultFolder, e.name)));
                return resolvedFiles;
            }
        } catch (e) {
            logger.warn(`Failed to read default folder ${defaultFolder}`, { error: e instanceof Error ? e.message : String(e) });
        }
    }

    // 4. Check default file
    const defaultFile = await join(basePath, typeFolder, category, 'default.mp3');
    if (await exists(defaultFile)) {
        return [defaultFile];
    }

    return [];
};
