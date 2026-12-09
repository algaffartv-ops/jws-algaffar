import { describe, it, expect, vi, beforeEach } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { DEFAULT_APP_STATE_SETTINGS, type AppStateSettings } from '../../types/appState';
import {
    cleanOrphanMedia,
    collectReferencedMediaPaths,
    formatByteSize,
    inspectMediaStorage,
    normalizeAssetRelativePaths,
} from '../mediaStorageCleaner';

vi.mock('@tauri-apps/api/core', () => ({
    invoke: vi.fn(),
}));

describe('mediaStorageCleaner', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('normalizes jws-assets relative paths, asset:// URLs, Windows asset.localhost URLs, and bare filenames', () => {
        expect(normalizeAssetRelativePaths('jws-assets/images/slides/poster.jpg')).toEqual([
            'images/slides/poster.jpg',
        ]);

        expect(
            normalizeAssetRelativePaths(
                'asset://localhost/%2Fhome%2Frus%2F.local%2Fshare%2Fid.algaffar.jwsdesktop%2Fjws-assets%2Fimages%2Fbackgrounds%2Fkhutbah%20jumat.jpg'
            )
        ).toEqual(['images/backgrounds/khutbah jumat.jpg']);

        expect(
            normalizeAssetRelativePaths(
                'http://asset.localhost/C%3A%5CUsers%5Cmasjid%5Cjws-assets%5Cimages%5Cbrand%5Clogo.png?t=123'
            )
        ).toEqual(['images/brand/logo.png']);

        expect(normalizeAssetRelativePaths('1733700000_poster.jpg', ['images/slides'])).toEqual([
            'images/slides/1733700000_poster.jpg',
        ]);

        expect(normalizeAssetRelativePaths('1733700000_profil.mp4', ['video/slides', 'videos'])).toEqual([
            'video/slides/1733700000_profil.mp4',
            'videos/1733700000_profil.mp4',
        ]);

        // Public bundle paths, data URIs, external HTTP URLs, and traversal paths are ignored
        expect(normalizeAssetRelativePaths('/alGaffar.png')).toEqual([]);
        expect(normalizeAssetRelativePaths('data:image/png;base64,iVBOR')).toEqual([]);
        expect(normalizeAssetRelativePaths('https://example.com/banner.jpg')).toEqual([]);
        expect(normalizeAssetRelativePaths('jws-assets/../secret.txt')).toEqual([]);
    });

    it('collects all referenced local media paths across brand, slides, media, and Android backup fields', () => {
        const settings: AppStateSettings = {
            ...DEFAULT_APP_STATE_SETTINGS,
            brand: {
                ...DEFAULT_APP_STATE_SETTINGS.brand,
                logo: 'asset://localhost/%2Fapp%2Fjws-assets%2Fimages%2Fbrand%2Fmasjid_logo.png',
            },
            slides: {
                ...DEFAULT_APP_STATE_SETTINGS.slides,
                slides: [
                    {
                        id: 's-img',
                        type: 'image',
                        content: '1700000001_kajian.jpg',
                        duration: 15,
                        enabled: true,
                    },
                    {
                        id: 's-disabled',
                        type: 'image',
                        content: '1700000002_paused.jpg',
                        duration: 15,
                        enabled: false,
                    },
                    {
                        id: 's-vid',
                        type: 'video',
                        content: '1700000003_profil.mp4',
                        duration: 30,
                        enabled: true,
                    },
                    {
                        id: 's-txt',
                        type: 'text',
                        content: 'Pengumuman rapat DKM',
                        duration: 10,
                        enabled: true,
                    },
                ],
            },
            media: {
                ...DEFAULT_APP_STATE_SETTINGS.media,
                tartilVideo: 'tilawah.mp4',
                tartilImages: ['jws-assets/images/tartil/slide_1.jpg'],
                khutbahJumatImage: 'asset://localhost/%2Fapp%2Fjws-assets%2Fimages%2Fbackgrounds%2Fkhutbah.jpg',
                doaAdzanImage: 'data:image/jpeg;base64,/9j/4AAQ',
            },
        };

        const refs = collectReferencedMediaPaths(settings);

        expect(refs).toContain('images/brand/masjid_logo.png');
        expect(refs).toContain('images/slides/1700000001_kajian.jpg');
        // Disabled slides must still be preserved so re-enabling does not break
        expect(refs).toContain('images/slides/1700000002_paused.jpg');
        expect(refs).toContain('video/slides/1700000003_profil.mp4');
        expect(refs).toContain('videos/1700000003_profil.mp4');
        expect(refs).toContain('video/tartil/tilawah.mp4');
        expect(refs).toContain('images/tartil/slide_1.jpg');
        expect(refs).toContain('images/backgrounds/khutbah.jpg');
        // Text slide content must NOT be treated as a media file
        expect(refs.some((r) => r.includes('Pengumuman'))).toBe(false);
        // Tarhim has no explicit images -> legacy prayer fallback slots are protected
        expect(refs).toContain('images/tarhim/fajr.jpg');
        expect(refs).toContain('images/tarhim/default.jpg');
        // Tartil HAS explicit images -> legacy prayer fallback slots are NOT auto-protected
        expect(refs).not.toContain('images/tartil/fajr.jpg');
    });

    it('invokes Rust inspect_media_storage and clean_orphan_media commands with referencedPaths', async () => {
        const mockSnapshot = {
            usableBytes: 5_000_000_000,
            totalBytes: 20_000_000_000,
            usedPercent: 75,
            jwsAssetsBytes: 12_000_000,
            imagesBytes: 4_000_000,
            audioBytes: 6_000_000,
            videosBytes: 2_000_000,
            otherBytes: 0,
            totalFiles: 8,
            orphanCount: 2,
            orphanBytes: 1_500_000,
            orphanFiles: [
                { relativePath: 'images/slides/old.jpg', sizeBytes: 1_500_000, sizeFormatted: '1.4 MB' },
            ],
            minSafeFreeBytes: 314_572_800,
            isLowStorage: false,
            usableFormatted: '4.66 GB',
            totalFormatted: '18.63 GB',
            assetsFormatted: '11.4 MB',
            orphanFormatted: '1.4 MB',
        };
        const mockClean = {
            deletedCount: 2,
            freedBytes: 1_500_000,
            freedFormatted: '1.4 MB',
            failedCount: 0,
        };

        vi.mocked(invoke)
            .mockResolvedValueOnce(mockSnapshot)
            .mockResolvedValueOnce(mockClean);

        const snap = await inspectMediaStorage(DEFAULT_APP_STATE_SETTINGS);
        expect(snap.orphanCount).toBe(2);
        expect(invoke).toHaveBeenCalledWith('inspect_media_storage', {
            referencedPaths: expect.any(Array),
        });

        const cleaned = await cleanOrphanMedia(DEFAULT_APP_STATE_SETTINGS);
        expect(cleaned.deletedCount).toBe(2);
        expect(invoke).toHaveBeenCalledWith('clean_orphan_media', {
            referencedPaths: expect.any(Array),
        });
    });

    it('formats byte sizes consistently', () => {
        expect(formatByteSize(0)).toBe('0 B');
        expect(formatByteSize(512)).toBe('512 B');
        expect(formatByteSize(2048)).toBe('2 KB');
        expect(formatByteSize(5 * 1024 * 1024)).toBe('5.0 MB');
        expect(formatByteSize(2 * 1024 * 1024 * 1024)).toBe('2.00 GB');
    });
});
