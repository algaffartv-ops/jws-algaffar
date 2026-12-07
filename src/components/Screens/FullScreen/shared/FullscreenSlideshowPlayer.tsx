import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { useSlideRotation } from '../../../../hooks/useSlideRotation';
import { SlideshowGroup } from '../../../../types/appState';
import FullscreenShell, { FullscreenTheme } from './FullscreenShell';
import { FullscreenBackground } from './BackgroundDecor';
import FullscreenGroupHudOverlay from '../../Shared/FullscreenGroupHudOverlay';

const DEFAULT_EDGE_TO_EDGE_TYPES = [
    'image',
    'video',
    'text',
    'live',
    'online_finance',
    'qr_infaq',
    'qr_finance',
    'analog_clock',
    'welcome',
];

export interface FullscreenSlideshowPlayerProps<T extends { type?: string; duration?: number }> {
    slides: T[];
    theme: FullscreenTheme;
    background?: FullscreenBackground;
    countdown?: number;
    formatCountdown?: (sec: number) => string;
    countdownLabel?: string;
    countdownIcon?: LucideIcon;
    countdownVariant?: 'top-right' | 'bottom-right';
    showProgress?: boolean;
    onCycleComplete?: (totalCycles: number) => void;
    edgeToEdgeTypes?: string[];
    renderSlide: (slide: T, index: number) => React.ReactNode;
    overlay?: React.ReactNode;
    /** When provided, replaces hardcoded countdown & legacy chrome with Modular HUD Overlay */
    hudGroup?: SlideshowGroup | null;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

/**
 * Unified Fullscreen Slideshow Template replacing 5 duplicated slideshow loops
 * (WaktuJumat, Tarawih, IdulFitri, IdulAdha, StandbySlideshow).
 * Handles useSlideRotation, activeSlideType sync, FullscreenShell, and AnimatePresence transitions.
 */
export function FullscreenSlideshowPlayer<T extends { type?: string; duration?: number }>({
    slides,
    theme,
    background,
    countdown,
    formatCountdown,
    countdownLabel,
    countdownIcon,
    countdownVariant = 'bottom-right',
    showProgress = false,
    onCycleComplete,
    edgeToEdgeTypes = DEFAULT_EDGE_TO_EDGE_TYPES,
    renderSlide,
    overlay,
    hudGroup,
    onOpenSettings,
    onOpenQuickAccess,
}: FullscreenSlideshowPlayerProps<T>) {
    const { setActiveSlideType } = useAppState();
    const { currentSlide, currentIndex } = useSlideRotation(slides as any, onCycleComplete);

    useEffect(() => {
        if (currentSlide) {
            setActiveSlideType((currentSlide as any).type || null);
        } else {
            setActiveSlideType(null);
        }
    }, [currentSlide, setActiveSlideType]);

    const currentType = (currentSlide as any)?.type || '';
    const effectiveHudGroup: SlideshowGroup | null | undefined =
        (currentSlide as any)?._ownerGroup ?? hudGroup;
    const isEdgeToEdge = edgeToEdgeTypes.includes(currentType);

    const stage = (
        <div
            className={`w-full h-full relative overflow-hidden flex items-center justify-center ${
                isEdgeToEdge ? '' : 'p-4'
            }`}
        >
            <AnimatePresence initial={false}>
                <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.99 }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 w-full h-full flex items-center justify-center"
                >
                    {currentSlide ? renderSlide(currentSlide as unknown as T, currentIndex) : null}
                </motion.div>
            </AnimatePresence>
            {overlay}
        </div>
    );

    return (
        <FullscreenShell
            theme={theme}
            background={background}
            countdown={effectiveHudGroup ? undefined : countdown}
            formatCountdown={effectiveHudGroup ? undefined : formatCountdown}
            countdownLabel={effectiveHudGroup ? undefined : countdownLabel}
            countdownIcon={effectiveHudGroup ? undefined : countdownIcon}
            countdownVariant={effectiveHudGroup ? undefined : countdownVariant}
            showProgress={showProgress}
            totalSlides={slides.length}
            currentSlideIndex={currentIndex}
        >
            {effectiveHudGroup ? (
                <FullscreenGroupHudOverlay
                    group={effectiveHudGroup}
                    activeSlideType={currentType}
                    onOpenSettings={onOpenSettings}
                    onOpenQuickAccess={onOpenQuickAccess}
                >
                    {stage}
                </FullscreenGroupHudOverlay>
            ) : (
                stage
            )}
        </FullscreenShell>
    );
}

export default FullscreenSlideshowPlayer;
