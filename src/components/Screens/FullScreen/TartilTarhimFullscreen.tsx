/**
 * TartilTarhimFullscreen - Shared fullscreen layout for Tartil & Tarhim states
 * 
 * Layout:
 * - Brand logo: top-left
 * - Big Clock (ArtisticClock): center
 * - NextPrayer info: top-right (compact, replaces Tanggal)
 * - Title + AudioVisualizer: above prayer carousel
 * - Prayer Times Carousel: bottom (same as horizontal layout)
 * - Background: Full image with Ken Burns, particles, vignette (from existing components)
 */

import { useState, useEffect, useMemo, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRuntimeState, useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
import { getPrayerAssetPath } from '../../../utils/assetManager';
import ClockHeader from '../Header/ClockHeader';
import AudioVisualizer from '../Main/Slide/AudioVisualizer';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';
import { useAdaptiveClockShift } from '../../../hooks/useAdaptiveClockShift';
import { useResolvedAssetUrl } from '../../../hooks/useResolvedAssetUrl';
import { FloatingParticles, GlowingOrb } from './shared/AmbientParticles';
import NextPrayerCard from '../Shared/NextPrayerCard';

const PRAYER_LABELS: Record<string, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya',
};

// ─── Video Background Component ───────────────────
interface VideoBackgroundProps {
    src: string;
    category: 'tartil' | 'tarhim';
    scaleMode?: string;
    volume: number;
}

const TartilTarhimVideoBackground = memo(({ src, category, scaleMode = 'cover', volume }: VideoBackgroundProps) => {
    const { url: videoUrl, handleError } = useResolvedAssetUrl('video', category, src);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Set volume and play
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        video.volume = Math.min(Math.max(volume, 0), 1);
        video.muted = false;

        video.play().catch(e => {
            if (e.name !== 'AbortError') {
                console.log("Video auto-play blocked", e);
            }
        });
    }, [videoUrl, volume]);

    // Release hardware video decoder on unmount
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

    if (!videoUrl) return null;

    const objectFit = (scaleMode === 'stretch' ? 'fill' : scaleMode || 'cover') as any;

    return (
        <div className="absolute inset-0 overflow-hidden">
            <video
                ref={videoRef}
                src={videoUrl}
                autoPlay
                loop
                playsInline
                onError={handleError}
                className="absolute inset-0 w-full h-full"
                style={{ objectFit }}
            />
        </div>
    );
});

// ─── Main Component ──────────────────────────────
interface TartilTarhimFullscreenProps {
    variant: 'tartil' | 'tarhim';
}

const TartilTarhimFullscreen = ({ variant }: TartilTarhimFullscreenProps) => {
    const { currentPrayer } = useRuntimeState();
    const { settings } = useSettings();
    const { prayerItems, nextPrayer, dateString } = usePrayerTimeData();
    const isTartil = variant === 'tartil';

    // Video vs Image configuration
    const mediaType = isTartil
        ? (settings.media?.tartilMediaType || 'image')
        : (settings.media?.tarhimMediaType || 'image');
    const configuredVideo = isTartil
        ? settings.media?.tartilVideo
        : settings.media?.tarhimVideo;
    const isVideoMode = mediaType === 'video' && Boolean(configuredVideo);

    // Collect slide images from new multi-slide array with fallback to legacy single image
    const slideImages = useMemo(() => {
        const rawList = isTartil
            ? (settings.media?.tartilImages && settings.media.tartilImages.length > 0
                ? settings.media.tartilImages
                : (settings.media?.tartilImage ? [settings.media.tartilImage] : []))
            : (settings.media?.tarhimImages && settings.media.tarhimImages.length > 0
                ? settings.media.tarhimImages
                : (settings.media?.tarhimImage ? [settings.media.tarhimImage] : []));
        return rawList.filter(Boolean);
    }, [isTartil, settings.media]);

    const slideInterval = isTartil
        ? (settings.media?.tartilSlideInterval || 12)
        : (settings.media?.tarhimSlideInterval || 12);

    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const [fallbackImageUrl, setFallbackImageUrl] = useState<string | null>(null);

    // Fallback load from asset directory if no images uploaded
    useEffect(() => {
        if (isVideoMode) return;
        if (slideImages.length > 0) return;
        if (!currentPrayer) return;

        let isMounted = true;
        const loadImage = async () => {
            try {
                const path = await getPrayerAssetPath('image', variant, currentPrayer);
                if (path && isMounted) setFallbackImageUrl(`file://${path}`);
            } catch (error) {
                console.error(`Error loading ${variant} image:`, error);
            }
        };
        loadImage();
        return () => { isMounted = false; };
    }, [currentPrayer, slideImages.length, variant, isVideoMode]);

    // Slide rotation timer
    useEffect(() => {
        if (isVideoMode || slideImages.length <= 1) return;

        const timer = setInterval(() => {
            setCurrentSlideIndex((prev) => (prev + 1) % slideImages.length);
        }, Math.max(3, slideInterval) * 1000);

        return () => clearInterval(timer);
    }, [slideImages.length, slideInterval, isVideoMode]);

    // Active image to display
    const activeImage = slideImages.length > 0
        ? slideImages[currentSlideIndex % slideImages.length]
        : fallbackImageUrl;

    const title = isTartil ? "Tartilul Qur'an" : 'Tarhim';
    const isFriday = useMemo(() => new Date().getDay() === 5, [dateString]);
    const prayerLabel = currentPrayer
        ? ((isFriday && currentPrayer === 'dhuhr' && settings.jumat?.enabled !== false)
            ? "Jum'at"
            : (PRAYER_LABELS[currentPrayer] || currentPrayer))
        : 'Waktu Sholat';

    const { containerRef, clockRef, rightRef, shiftX } = useAdaptiveClockShift({
        brandSelector: '[data-brand-area="true"]',
        minGap: 28,
        rightGap: 24,
    });

    return (
        <div className="w-full h-full relative overflow-hidden">
            {/* ─── Background Layer (Video or Multi-Slide Image) ─── */}
            {isVideoMode ? (
                <TartilTarhimVideoBackground
                    src={configuredVideo!}
                    category={variant}
                    scaleMode={settings.scaleMode}
                    volume={settings.globalVolume ?? 1.0}
                />
            ) : activeImage ? (
                <div className="absolute inset-0 overflow-hidden">
                    <AnimatePresence initial={false}>
                        <motion.img
                            key={activeImage + currentSlideIndex}
                            src={activeImage}
                            alt={`${variant} slide`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 1.2, ease: 'easeInOut' }}
                            className="absolute inset-0 w-full h-full animate-ken-burns"
                            style={{
                                objectFit: (settings.scaleMode === 'stretch' ? 'fill' : settings.scaleMode || 'fill') as any,
                            }}
                        />
                    </AnimatePresence>
                </div>
            ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black" />
            )}

            {/* ─── Visual Effects (preserved from original) ─── */}
            <FloatingParticles color="var(--color-accent)" />
            {!isTartil && <GlowingOrb />}
            <div className="absolute inset-0 animate-vignette-pulse pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

            {/* ─── Content Overlay ─── */}
            <div className="absolute inset-0 z-20 flex flex-col px-6 py-4">
                {/* Top Row: Brand (left) — Clock (center-top) — NextPrayer (right) */}
                <div ref={containerRef} className="relative flex items-start justify-between flex-shrink-0 min-h-[200px]">
                    {/* Left: Reserved space for Brand (rendered by FullScreen parent) */}
                    <div className="w-[30%] h-full pointer-events-none" />

                    {/* Center: Big Clock (Centered by default, shifts to the right if Brand widens) */}
                    <div
                        ref={clockRef}
                        className="absolute top-0 left-1/2 flex justify-center pointer-events-none z-10 transition-transform duration-300 ease-out"
                        style={{
                            transform: `translateX(calc(-50% + ${shiftX}px))`,
                        }}
                    >
                        <div className="pointer-events-auto">
                            <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3, duration: 0.8 }}
                            >
                                <ClockHeader />
                            </motion.div>
                        </div>
                    </div>

                    {/* Right: Next Prayer (Top Right position) */}
                    <div ref={rightRef} className="w-[30%] flex justify-end z-20">
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5, duration: 0.6 }}
                        >
                            <NextPrayerCard variant="compact" />
                        </motion.div>
                    </div>
                </div>

                {/* Spacer to push bottom content down */}
                <div className="flex-1" />

                {/* Row above carousel: Title+Visualizer and QR Code */}
                <div className={`flex items-end justify-between mb-3 w-full ${isTartil ? 'flex-row' : 'flex-row-reverse'}`}>
                    {/* Title + AudioVisualizer */}
                    <motion.div
                        initial={{ opacity: 0, x: isTartil ? -20 : 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6, duration: 0.6 }}
                    >
                        <div
                            className="inline-flex items-center gap-8 backdrop-blur-md border px-8 py-4 rounded-2xl shadow-2xl animate-border-shimmer"
                            style={{
                                background:
                                    'linear-gradient(135deg, color-mix(in srgb, var(--color-bg-secondary, #1e293b) 74%, var(--color-accent, #3b82f6) 26%) 0%, color-mix(in srgb, var(--color-bg-primary, #0f172a) 84%, var(--color-accent, #3b82f6) 16%) 100%)',
                                borderColor: 'color-mix(in srgb, var(--color-accent, #3b82f6) 45%, transparent)',
                                boxShadow: '0 16px 48px var(--color-accent-shadow, rgba(0, 0, 0, 0.55))',
                            }}
                        >
                            <AudioVisualizer />
                            <div>
                                <p
                                    className="font-black text-4xl tracking-wide font-poppins drop-shadow-lg"
                                    style={{ color: 'var(--color-text-primary, #ffffff)' }}
                                >
                                    {title}
                                </p>
                                <p
                                    className="text-lg font-bold uppercase tracking-widest mt-0.5"
                                    style={{ color: 'var(--color-accent, #fbbf24)' }}
                                >
                                    Menuju {prayerLabel}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Prayer Times Carousel (bottom, same as horizontal layout) */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7, duration: 0.5 }}
                    className="flex-shrink-0"
                    style={{ height: '18%' }}
                >
                    <PrayerTimesList
                        items={prayerItems}
                        nextPrayer={nextPrayer}
                        layout="horizontal"
                    />
                </motion.div>
            </div>
        </div>
    );
};

export default TartilTarhimFullscreen;
