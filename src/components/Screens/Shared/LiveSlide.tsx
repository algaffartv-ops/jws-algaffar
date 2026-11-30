/**
 * LiveSlide Component
 * Renders either an HLS (.m3u8) Live Stream or a YouTube Live Stream (Makkah/Madinah/Custom).
 */

import { useEffect, useRef } from 'react';
import { extractYouTubeId } from '../../../utils/youtube';

interface LiveSlideProps {
    videoID: string;
}

const isHlsUrl = (raw: string): boolean =>
    /^https?:\/\/.+\.m3u8(\?.*)?$/i.test((raw || '').trim());

const LiveSlide = ({ videoID }: LiveSlideProps) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const trimmed = (videoID || '').trim();
    const hlsMode = isHlsUrl(trimmed);

    useEffect(() => {
        if (!hlsMode || !videoRef.current) return;
        const video = videoRef.current;

        // Native HLS support (macOS Safari / WebKitGTK with GStreamer)
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = trimmed;
            video.play().catch(() => {});
            return;
        }

        // Chromium / Windows WebView2 fallback via video src (or hls.js if installed)
        let destroyed = false;
        let hlsInstance: { destroy: () => void } | null = null;

        const attachHls = async () => {
            try {
                // Dynamically load hls.js from CDN only when needed on WebView2
                const win = window as unknown as { Hls?: any };
                if (!win.Hls) {
                    await new Promise<void>((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
                        script.async = true;
                        script.onload = () => resolve();
                        script.onerror = () => reject(new Error('Failed to load hls.js'));
                        document.head.appendChild(script);
                    });
                }
                if (destroyed) return;
                if (win.Hls && win.Hls.isSupported()) {
                    const hls = new win.Hls({ enableWorker: true, lowLatencyMode: true });
                    hlsInstance = hls;
                    hls.loadSource(trimmed);
                    hls.attachMedia(video);
                    hls.on(win.Hls.Events.MANIFEST_PARSED, () => {
                        video.play().catch(() => {});
                    });
                    return;
                }
            } catch {
                // Fallback to direct video src
            }
            if (!destroyed) {
                video.src = trimmed;
                video.play().catch(() => {});
            }
        };

        attachHls();

        return () => {
            destroyed = true;
            hlsInstance?.destroy();
        };
    }, [hlsMode, trimmed]);

    if (hlsMode) {
        return (
            <div className="absolute inset-0 w-full h-full bg-black overflow-hidden animate-fade-in">
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover pointer-events-none"
                />
                <div className="absolute inset-0 bg-black/5 pointer-events-none" />
            </div>
        );
    }

    const cleanId = extractYouTubeId(trimmed);
    if (!cleanId) return null;

    return (
        <div className="absolute inset-0 w-full h-full bg-black overflow-hidden animate-fade-in">
            <iframe
                src={`https://www.youtube.com/embed/${cleanId}?rel=0&autoplay=1&mute=1&controls=0&showinfo=0&modestbranding=1&iv_load_policy=3`}
                className="w-full h-full border-0 pointer-events-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="origin"
                title="Live Stream"
                style={{
                    width: '100%',
                    height: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0
                }}
            />
            {/* Overlay to prevent interaction */}
            <div className="absolute inset-0 bg-black/5 pointer-events-none" />
        </div>
    );
};

export default LiveSlide;
