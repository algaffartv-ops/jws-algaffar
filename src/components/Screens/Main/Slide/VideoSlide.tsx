/**
 * Video Slide Component
 */

import { useEffect, useRef } from 'react';
import { useResolvedAssetUrl } from '../../../../hooks/useResolvedAssetUrl';

interface VideoSlideProps {
    src: string;
    onEnded?: () => void;
    dimensions?: { width: number; height: number };
    isActive?: boolean;
}

const VideoSlide = ({ src, onEnded, dimensions, isActive = true }: VideoSlideProps) => {
    const { url, handleError } = useResolvedAssetUrl('video', 'slides', src);
    const videoRef = useRef<HTMLVideoElement>(null);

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
