/**
 * Slide Component
 * 
 * State-aware slide display:
 * - tartil/tarhim state: Shows corresponding image
 * - standby: Shows slideshow (text/image/video)
 */

import { useState, useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { useSettings, useRuntimeState } from '../../../../contexts/AppStateContext';
import {
    DEFAULT_TEXT_STYLE,
    DEFAULT_SLIDE_SETTINGS,
    SlideshowGroup,
    buildGroupedSlidePlaylist,
    resolveActiveSlideshowGroups,
} from '../../../../types/appState';
import { preloadAssets } from '../../../../utils/assetManager';

import TextSlide from './TextSlide';
import ImageSlide from './ImageSlide';
import VideoSlide from './VideoSlide';
import DefaultClock from './DefaultClock';
import LiveSlide from '../../Shared/LiveSlide';
import BigAnalogClock from '../../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../../Shared/WelcomeMasjidSlide';
import InfaqQrSlide from '../../FullScreen/shared/InfaqQrSlide';
import FinanceQrSlide from '../../FullScreen/shared/FinanceQrSlide';
import OnlineFinanceSlide from '../../FullScreen/shared/OnlineFinanceSlide';
import OverlayText from '../../OverlayText/OverlayText';
import { motion, AnimatePresence } from 'framer-motion';

interface SlideProps {
    now?: Date;
}

// Internal Memoized Component for rendering slides
// We define it here to prevent re-creation on every render
const MemoizedSlideshow = memo(({ slides, currentIndex, dimensions, onVideoEnded }: {
    slides: any[],
    currentIndex: number,
    dimensions: { width: number, height: number },
    onVideoEnded: () => void
}) => {
    return (
        <AnimatePresence initial={false}>
            {slides.map((slide, index) => {
                const isActive = index === currentIndex;
                if (!isActive) return null;

                return (
                    <motion.div
                        key={`${slide.id}_${index}`}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.99 }}
                        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 w-full h-full"
                        style={{ zIndex: isActive ? 10 : 0 }}
                    >
                        {slide.type === 'text' && (
                            <div className="size-full p-4">
                                <TextSlide
                                    content={slide.content}
                                    style={slide.textStyle || DEFAULT_TEXT_STYLE}
                                />
                            </div>
                        )}
                        {slide.type === 'image' && (
                            <ImageSlide src={slide.content} dimensions={dimensions} />
                        )}
                        {slide.type === 'video' && (
                            <VideoSlide
                                src={slide.content}
                                dimensions={dimensions}
                                isActive={isActive}
                                onEnded={() => {
                                    if (isActive) onVideoEnded();
                                }}
                            />
                        )}
                        {slide.type === 'live' && (
                            <LiveSlide videoID={slide.content} />
                        )}
                        {slide.type === 'analog_clock' && (
                            <BigAnalogClock isSmall />
                        )}
                        {slide.type === 'welcome' && (
                            <WelcomeMasjidSlide slide={slide} isSmall />
                        )}
                        {slide.type === 'qr_infaq' && (
                            <InfaqQrSlide isSmall />
                        )}
                        {slide.type === 'qr_finance' && (
                            <FinanceQrSlide isSmall />
                        )}
                        {slide.type === 'online_finance' && (
                            <div className="size-full overflow-hidden">
                                <OnlineFinanceSlide />
                            </div>
                        )}
                    </motion.div>
                );
            })}
        </AnimatePresence>
    );
});

const Slide = ({ now }: SlideProps) => {
    const { settings } = useSettings();
    const { currentState, setActiveSlideType, setActiveSlideGroupId } = useRuntimeState();
    const slideSettings = settings.slides || DEFAULT_SLIDE_SETTINGS;

    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<number | null>(null);

    // Track container dimensions
    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                setDimensions(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
            }
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    const activeStandbyGroups = useMemo(
        () => resolveActiveSlideshowGroups(settings.slideshowGroups, currentState),
        [settings.slideshowGroups, currentState]
    );

    const playlistEntries = useMemo(() => {
        const supportedTypes = new Set(['text', 'image', 'video', 'live', 'analog_clock', 'welcome', 'qr_infaq', 'qr_finance', 'online_finance']);
        return buildGroupedSlidePlaylist(activeStandbyGroups, slideSettings.slides || [], {
            perGroupFilter: (s) => Boolean(s.enabled && supportedTypes.has(s.type)),
            fallbackFilter: (s) => Boolean(s.enabled && s.showInArea !== false && supportedTypes.has(s.type)),
        });
    }, [slideSettings.slides, activeStandbyGroups]);

    const enabledSlides = useMemo(() => playlistEntries.map((e) => e.slide), [playlistEntries]);

    // Sync index if slides change
    useEffect(() => {
        if (enabledSlides.length === 0) {
            setCurrentSlideIndex(0);
        } else if (currentSlideIndex >= enabledSlides.length) {
            setCurrentSlideIndex(0);
        }
    }, [enabledSlides.length, currentSlideIndex]);

    // Auto-advance slideshow
    useEffect(() => {
        if (!slideSettings.autoPlay || enabledSlides.length <= 1 || currentState !== 'standby') {
            if (timerRef.current) clearTimeout(timerRef.current);
            return;
        }

        const currentSlide = enabledSlides[currentSlideIndex];
        const duration = (currentSlide?.duration || slideSettings.defaultDuration || 10) * 1000;

        timerRef.current = window.setTimeout(() => {
            setCurrentSlideIndex((prev) => (prev + 1) % enabledSlides.length);
        }, duration);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [currentSlideIndex, slideSettings.autoPlay, slideSettings.defaultDuration, enabledSlides, currentState]);

    // Reset slide index when entering standby
    useEffect(() => {
        if (currentState === 'standby') {
            setCurrentSlideIndex(0);
        }
    }, [currentState]);

    // Sync active slide type & owner group to global state for UI adaptation (like per-group HUD, QR position & Clock hiding)
    useEffect(() => {
        const entry = playlistEntries[currentSlideIndex];
        if (entry) {
            setActiveSlideType(entry.slide.type);
            setActiveSlideGroupId(entry.ownerGroup?.id ?? null);
        } else {
            setActiveSlideType(null);
            setActiveSlideGroupId(null);
        }
    }, [currentSlideIndex, playlistEntries, setActiveSlideType, setActiveSlideGroupId]);

    // Preload media assets for enabled slides into cache/memory
    useEffect(() => {
        const mediaSlides = enabledSlides.filter(s => s.type === 'image' || s.type === 'video');
        if (mediaSlides.length > 0) {
            preloadAssets(mediaSlides.map(s => ({
                type: s.type as 'image' | 'video',
                category: 'slides',
                filename: s.content
            }))).catch(() => {});
        }
    }, [enabledSlides]);

    const handleVideoEnded = useCallback(() => {
        setCurrentSlideIndex((prev) => (prev + 1) % Math.max(1, enabledSlides.length));
    }, [enabledSlides.length]);

    const currentEntry = playlistEntries[currentSlideIndex];
    const currentSlide = currentEntry?.slide;
    const currentOwnerGroup: SlideshowGroup | null = currentEntry?.ownerGroup ?? null;
    const isDefaultSlide = currentSlide?.type === 'welcome' || currentSlide?.type === 'analog_clock' || ['qr_infaq', 'qr_finance', 'online_finance'].includes(currentSlide?.type || '');
    const showOverlayText = currentState !== 'tartil' && currentState !== 'tarhim' && !isDefaultSlide;

    return (
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-slate-950">
            {/* Tartil/Tarhim are now rendered fullscreen by FullScreen component */}

            {/* Slideshow */}
            {enabledSlides.length === 0 ? (
                <div className="absolute inset-0 z-0">
                    <DefaultClock now={now} />
                </div>
            ) : (
                <MemoizedSlideshow
                    slides={enabledSlides}
                    currentIndex={currentSlideIndex}
                    dimensions={dimensions}
                    onVideoEnded={handleVideoEnded}
                />
            )}

            {/* Running Overlay Text (Pill badge) - Dikelola oleh HUD Layar Utama jika aktif */}
            {showOverlayText && !currentOwnerGroup?.hudItems && (
                <OverlayText variant="overlay" />
            )}

            {/* Edge Blur Overlay */}
            <div
                className="absolute inset-0 z-40 pointer-events-none backdrop-blur-xl"
                style={{
                    maskImage: 'radial-gradient(ellipse at center, transparent 70%, black 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 70%, black 100%)'
                }}
            />

            {/* Premium Vignette / Edge Gradient Overlay */}
            <div className="absolute inset-0 z-40 pointer-events-none shadow-[inset_0_0_80px_30px_rgba(0,0,0,0.6)] rounded-none" />
        </div>
    );
};

export default memo(Slide);
