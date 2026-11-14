import { useState, useEffect, memo } from 'react';
import { useSettings, useRuntimeState } from '../../../contexts/AppStateContext';

interface OverlayTextProps {
    variant?: 'footer' | 'overlay';
}

const OverlayText = ({ variant = 'footer' }: OverlayTextProps) => {
    const { settings } = useSettings();
    const { currentState, activeSlideType } = useRuntimeState();
    // Use overlayTextList for the overlay variant, fallback to overlayText for footer/compatibility
    const overlayTextList = settings.overlayTextList || [];
    const text = settings.overlayText; // Keep for backward compatibility or footer variant

    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);

    // Global Visibility Cycle Logic
    useEffect(() => {
        const visibleTime = (settings.overlayVisibleDuration || 60) * 1000;
        const hiddenTime = (settings.overlayHiddenDuration || 0) * 1000;

        // If hidden duration is 0, always stay visible
        if (hiddenTime <= 0) {
            setIsVisible(true);
            return;
        }

        let timeoutId: ReturnType<typeof setTimeout>;

        const cycle = () => {
            if (isVisible) {
                // Currently showing -> wait visibleTime then hide
                timeoutId = setTimeout(() => {
                    setIsVisible(false);
                    cycle();
                }, visibleTime);
            } else {
                // Currently hidden -> wait hiddenTime then show
                timeoutId = setTimeout(() => {
                    setIsVisible(true);
                    cycle();
                }, hiddenTime);
            }
        };

        cycle();

        return () => clearTimeout(timeoutId);
    }, [settings.overlayVisibleDuration, settings.overlayHiddenDuration, isVisible]);

    // Overlay Slide Logic
    useEffect(() => {
        const enabledMessages = overlayTextList.filter(item => item.enabled);

        // If not overlay variant or only one message, lock at index 0
        if (variant !== 'overlay' || enabledMessages.length <= 1) {
            setCurrentIndex(0);
            return;
        }

        const currentItem = enabledMessages[currentIndex % enabledMessages.length];
        const duration = (currentItem?.duration || 5) * 1000;

        const timer = setTimeout(() => {
            setCurrentIndex((prev) => (prev + 1) % enabledMessages.length);
        }, duration);

        return () => clearTimeout(timer);
    }, [variant, overlayTextList, currentState, currentIndex]);

    // Overlay is always visible in horizontal layout (shown in MainContent slide area)
    // Footer variant has its own visibility logic in App.tsx

    // Global Visibility Toggle
    if (!isVisible && variant === 'overlay') return null;

    // Determine the text to display based on variant and settings
    let currentDisplayMessage: string | null = null;

    if (variant === 'overlay') {
        const enabledMessages = overlayTextList.filter(item => item.enabled);
        if (enabledMessages.length > 0) {
            currentDisplayMessage = enabledMessages[currentIndex % enabledMessages.length].content;
        }
    } else { // 'footer' variant or default
        currentDisplayMessage = text;
    }

    if (!currentDisplayMessage) return null;

    // Overlay Variant: Premium Glass Slideshow
    // Require hiding during tartil/tarhim or when default slides (welcome, analog_clock) or QR slides are active
    const isDefaultSlide = activeSlideType === 'welcome' || activeSlideType === 'analog_clock' || ['qr_infaq', 'qr_finance', 'qr_jumat', 'online_finance'].includes(activeSlideType || '');
    if (variant === 'overlay' && (currentState === 'tartil' || currentState === 'tarhim' || isDefaultSlide)) {
        return null;
    }

    if (variant === 'overlay') {
        return (
            <div className="absolute bottom-0 left-0 z-[60] pointer-events-none">
                {/* Key forces re-render for animation trigger */}
                <div key={currentIndex} className="animate-roll-in max-w-[80%]">
                    <div className="bg-[var(--color-accent)]/100 border-y border-r border-[var(--color-accent)]/30 pl-6 pr-10 py-3 rounded-r-full shadow-2xl flex items-center gap-4">
                        <p className="text-2xl md:text-3xl font-semibold text-[var(--color-accent-content)] tracking-wide text-left leading-none drop-shadow-md font-poppins uppercase tracking-widest">
                            {currentDisplayMessage}
                        </p>
                        <div className="w-4.5 h-4.5 rounded-full bg-[var(--color-accent-content)] animate-pulse shadow-[0_0_10px_var(--color-accent-content)] shrink-0" />
                    </div>
                </div>
            </div>
        );
    }

    // Default Footer Variant: Scrolling Marquee 
    // Dihilangkan sesuai permintaan
    return null;
};

export default memo(OverlayText);
