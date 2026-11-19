/**
 * Image Slide Component
 */

import { useState, useEffect, useRef } from 'react';
import { getAssetFileUrl, getCachedAssetFileUrl, loadFallbackBlobUrl } from '../../../../utils/assetManager';
import { useSettings } from '../../../../contexts/AppStateContext';

interface ImageSlideProps {
    src: string;
    dimensions?: { width: number; height: number };
}

const ImageSlide = ({ src, dimensions }: ImageSlideProps) => {
    const [url, setUrl] = useState<string | null>(() => getCachedAssetFileUrl('image', 'slides', src));
    const hasTriedFallbackRef = useRef(false);

    useEffect(() => {
        hasTriedFallbackRef.current = false;
        let active = true;
        const load = async () => {
            if (src.startsWith('http') || src.startsWith('file:') || src.startsWith('asset:') || src.startsWith('blob:')) {
                if (active) setUrl(src);
            } else {
                try {
                    const fileUrl = await getAssetFileUrl('image', 'slides', src);
                    if (active) setUrl(fileUrl);
                } catch (e) {
                    console.error("Failed to get asset url", e);
                }
            }
        };
        load();
        return () => { active = false; };
    }, [src]);

    // Memory Leak Prevention: Revoke blob objects when unmounting or changing URL
    useEffect(() => {
        const currentUrl = url;
        return () => {
            if (currentUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(currentUrl);
            }
        };
    }, [url]);

    const handleError = async () => {
        if (hasTriedFallbackRef.current || !src || src.startsWith('http') || src.startsWith('blob:') || url?.startsWith('blob:')) {
            setUrl(null);
            return;
        }
        hasTriedFallbackRef.current = true;
        const blobUrl = await loadFallbackBlobUrl('image', 'slides', src);
        setUrl(blobUrl);
    };

    const { settings } = useSettings();
    const scaleMode = settings.scaleMode === 'stretch' ? 'fill' : settings.scaleMode || 'cover';

    if (!url) return <div className="w-full h-full bg-slate-950/80" />;

    return (
        <div className="w-full h-full relative overflow-hidden rounded-xl shadow-2xl bg-slate-950 flex items-center justify-center">
            {/* Ambient blurred backdrop for soft contrast */}
            <img
                src={url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none"
            />
            <img
                src={url}
                alt="Slide"
                onError={handleError}
                className="relative z-10 w-full h-full"
                style={{
                    objectFit: scaleMode as any,
                    ...(dimensions ? { width: dimensions.width, height: dimensions.height } : {})
                }}
            />
        </div>
    );
};

export default ImageSlide;
