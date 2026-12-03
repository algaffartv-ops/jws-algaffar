/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useResolvedAssetUrl, isDirectAssetUrl } from '../useResolvedAssetUrl';

const mockGetCachedAssetFileUrl = vi.fn();
const mockGetAssetFileUrl = vi.fn();
const mockLoadFallbackBlobUrl = vi.fn();

vi.mock('../../utils/assetManager', () => ({
    getCachedAssetFileUrl: (...args: unknown[]) => mockGetCachedAssetFileUrl(...args),
    getAssetFileUrl: (...args: unknown[]) => mockGetAssetFileUrl(...args),
    loadFallbackBlobUrl: (...args: unknown[]) => mockLoadFallbackBlobUrl(...args),
}));

describe('useResolvedAssetUrl', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGetCachedAssetFileUrl.mockReturnValue(null);
        mockGetAssetFileUrl.mockResolvedValue('asset://localhost/photo.jpg');
        mockLoadFallbackBlobUrl.mockResolvedValue('blob:mock-fallback-url');
    });

    it('detects direct URLs correctly', () => {
        expect(isDirectAssetUrl('https://example.com/a.jpg')).toBe(true);
        expect(isDirectAssetUrl('asset://localhost/a.jpg')).toBe(true);
        expect(isDirectAssetUrl('blob:http://localhost/123')).toBe(true);
        expect(isDirectAssetUrl('/public/a.jpg', false)).toBe(false);
        expect(isDirectAssetUrl('/public/a.jpg', true)).toBe(true);
        expect(isDirectAssetUrl('photo.jpg')).toBe(false);
    });

    it('returns direct URL without calling assetManager', () => {
        const { result } = renderHook(() =>
            useResolvedAssetUrl('image', 'slides', 'https://example.com/slide.jpg')
        );
        expect(result.current.url).toBe('https://example.com/slide.jpg');
        expect(mockGetAssetFileUrl).not.toHaveBeenCalled();
    });

    it('resolves local filename via getAssetFileUrl', async () => {
        const { result } = renderHook(() =>
            useResolvedAssetUrl('image', 'slides', 'slide-1.jpg')
        );

        await waitFor(() => {
            expect(result.current.url).toBe('asset://localhost/photo.jpg');
        });
        expect(mockGetAssetFileUrl).toHaveBeenCalledWith('image', 'slides', 'slide-1.jpg');
    });

    it('falls back to loadFallbackBlobUrl on error and revokes blob on unmount', async () => {
        const originalRevoke = URL.revokeObjectURL;
        const revokeSpy = vi.fn();
        URL.revokeObjectURL = revokeSpy;

        const { result, unmount } = renderHook(() =>
            useResolvedAssetUrl('video', 'slides', 'clip.mp4')
        );

        await waitFor(() => {
            expect(result.current.url).toBe('asset://localhost/photo.jpg');
        });

        await act(async () => {
            await result.current.handleError();
        });

        expect(mockLoadFallbackBlobUrl).toHaveBeenCalledWith('video', 'slides', 'clip.mp4');
        expect(result.current.url).toBe('blob:mock-fallback-url');

        unmount();
        expect(revokeSpy).toHaveBeenCalledWith('blob:mock-fallback-url');
        URL.revokeObjectURL = originalRevoke;
    });

    it('returns null when disabled', () => {
        const { result } = renderHook(() =>
            useResolvedAssetUrl('image', 'slides', 'slide-1.jpg', { enabled: false })
        );
        expect(result.current.url).toBeNull();
        expect(mockGetAssetFileUrl).not.toHaveBeenCalled();
    });
});
