import React from 'react';
import { Slide } from '../../../types/appState';
import { useResolvedAssetUrl } from '../../../hooks/useResolvedAssetUrl';

export interface SlideMediaPreviewProps {
    slide: Slide;
}

/**
 * Thumbnail preview for image/video slides using shared useResolvedAssetUrl hook
 * with automatic fallback to blob URL and memory-safe revocation.
 */
export const SlideMediaPreview: React.FC<SlideMediaPreviewProps> = ({ slide }) => {
    const assetType = slide.type === 'image' ? 'image' : 'video';
    const { url, handleError } = useResolvedAssetUrl(assetType, 'slides', slide.content || undefined);
    const isFallback = Boolean(url?.startsWith('blob:'));

    if (!slide.content || !url) return null;

    return (
        <div className="p-2 bg-[var(--color-bg-secondary)]/50 rounded-lg">
            {slide.type === 'image' ? (
                <img
                    src={url}
                    alt="Preview"
                    className="max-h-32 rounded border border-[var(--color-border)]"
                    onError={handleError}
                />
            ) : (
                <video
                    src={url}
                    className="max-h-32 rounded border border-[var(--color-border)]"
                    controls
                    onError={handleError}
                />
            )}
            {isFallback && <span className="text-[10px] text-yellow-500">Mode Kompatibilitas (Blob)</span>}
        </div>
    );
};
