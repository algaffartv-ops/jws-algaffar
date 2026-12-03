/// <reference types="vitest" />
import { describe, it, expect, vi } from 'vitest';
import { isSlideWithinResolutionLimit, filterSlidesByResolution } from '../slideFilter';
import { sanitizeQrFilename, downloadQrSvgAsPng } from '../qrExport';

describe('slideFilter utility', () => {
    it('allows non-media or slides without resolution', () => {
        expect(isSlideWithinResolutionLimit({ type: 'text' }, '720p')).toBe(true);
        expect(isSlideWithinResolutionLimit({ type: 'image' }, '720p')).toBe(true);
    });

    it('filters slides exceeding 720p and 1080p limits with 10% tolerance', () => {
        const slides = [
            { id: 'hd', type: 'video', resolution: { width: 1280, height: 720 } },
            { id: 'fhd', type: 'video', resolution: { width: 1920, height: 1080 } },
            { id: 'uhd', type: 'image', resolution: { width: 3840, height: 2160 } },
        ];

        expect(filterSlidesByResolution(slides, '720p').map((s) => s.id)).toEqual(['hd']);
        expect(filterSlidesByResolution(slides, '1080p').map((s) => s.id)).toEqual(['hd', 'fhd']);
        expect(filterSlidesByResolution(slides, '4k').map((s) => s.id)).toEqual(['hd', 'fhd', 'uhd']);
        expect(filterSlidesByResolution(slides, 'unlimited').map((s) => s.id)).toEqual(['hd', 'fhd', 'uhd']);
    });
});

describe('qrExport utility', () => {
    it('sanitizes filenames cleanly', () => {
        expect(sanitizeQrFilename('QR Infaq / Masjid 2026!')).toBe('QR_Infaq_Masjid_2026');
        expect(sanitizeQrFilename('   ')).toBe('QR_Code');
    });

    it('reports error and returns false when SVG element is missing', () => {
        const onError = vi.fn();
        const ok = downloadQrSvgAsPng({
            elementId: 'non-existent-qr',
            filename: 'test.png',
            title: 'TEST',
            onError,
        });
        expect(ok).toBe(false);
        expect(onError).toHaveBeenCalledTimes(1);
    });
});
