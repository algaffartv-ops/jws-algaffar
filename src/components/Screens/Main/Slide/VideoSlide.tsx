/**
 * Video Slide Component
 */

import { useState, useEffect, useRef } from 'react';
import { getAssetFileUrl, getAssetPath, getCachedAssetFileUrl } from '../../../../utils/assetManager';
import { readFile } from '@tauri-apps/plugin-fs';

interface VideoSlideProps {
    src: string;
    onEnded?: () => void;
    dimensions?: { width: number; height: number };
    isActive?: boolean;
}

const VideoSlide = ({ src, onEnded, dimensions, isActive = true }: VideoSlideProps) => {
    const [url, setUrl] = useState<string | null>(() => getCachedAssetFileUrl('video', 'slides', src));
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        let active = true;
        const load = async () => {
            if (src.startsWith('http') || src.startsWith('file:') || src.startsWith('asset:') || src.startsWith('blob:')) {
                if (active) setUrl(src);
            } else {
                try {
                    const fileUrl = await getAssetFileUrl('video', 'slides', src);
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
        if (!src || src.startsWith('http') || src.startsWith('blob:')) return;

        console.warn("Video load failed (Stream), attempting fallback...", src);
        try {
            const path = await getAssetPath('video', 'slides', src);
            const data = await readFile(path);
            const blob = new Blob([data], { type: 'video/mp4' });
            const blobUrl = URL.createObjectURL(blob);
            setUrl(blobUrl);
            console.log("Fallback video loaded:", blobUrl);
        } catch (err) {
            console.error("Fallback video failed:", err);
        }
    };

    // Effect to control playback based on isActive using Ref
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        if (isActive) {
            video.play().catch(e => {
                // Ignore AbortError as it's common when toggling quickly
                if (e.name !== 'AbortError') {
                    console.log("Auto-play blocked", e);
                }
            });
        } else {
            video.pause();
        }
    }, [isActive, url]);

    // Release hardware video decoder buffer on unmount
    useEffect(() => {
        return () => {
            const video = videoRef.current;
            if (video) {
                video.pause();
                video.removeAttribute('src');
                video.load();
            }
        };
    }, []);

    if (!url) return <div className="w-full h-full bg-transparent" />;

    return (
        <div className="w-full h-full relative overflow-hidden rounded-xl shadow-2xl">
            <video
                ref={videoRef}
                src={url}
                muted
                onEnded={onEnded}
                onError={handleError}
                className="absolute inset-0 w-full h-full object-fill"
                style={dimensions ? { width: dimensions.width, height: dimensions.height } : {}}
            />
        </div>
    );
};

export default VideoSlide;
