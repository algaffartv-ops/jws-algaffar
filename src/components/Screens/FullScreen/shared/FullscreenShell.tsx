/**
 * FullscreenShell Component
 * The primary container for all fullscreen modes, providing a consistent 
 * background, branding, and UI elements.
 */

import React from 'react';
import BackgroundDecor from './BackgroundDecor';
import CountdownBadge from './CountdownBadge';
import ProgressDots from './ProgressDots';
import { LucideIcon } from 'lucide-react';
import { FullscreenBackground } from './BackgroundDecor';

export interface FullscreenTheme {
    gradient: string;
    blurColors: string[];
    accentColor: string;
}

interface FullscreenShellProps {
    theme: FullscreenTheme;
    countdown?: number;
    formatCountdown?: (sec: number) => string;
    countdownLabel?: string;
    countdownIcon?: LucideIcon;
    background?: FullscreenBackground;
    countdownVariant?: 'top-right' | 'bottom-right';

    showProgress?: boolean;
    totalSlides?: number;
    currentSlideIndex?: number;

    children: React.ReactNode;
}

const FullscreenShell: React.FC<FullscreenShellProps> = ({
    theme,
    countdown,
    formatCountdown,
    countdownLabel,
    countdownIcon,
    countdownVariant,
    showProgress = false,
    background,
    totalSlides = 0,
    currentSlideIndex = 0,
    children
}) => {
    return (
        <div className="w-full h-full relative overflow-hidden font-sans">
            {/* Unified Background */}
            <BackgroundDecor
                background={background}
                gradient={theme.gradient}
                blurColors={theme.blurColors}
            />

            {/* Optional Countdown */}
            {countdown !== undefined && formatCountdown && (
                <CountdownBadge
                    countdown={countdown}
                    formatCountdown={formatCountdown}
                    label={countdownLabel}
                    icon={countdownIcon}
                    variant={countdownVariant}
                    accentColor={theme.accentColor}
                />
            )}

            {/* Content Area */}
            <div className="relative z-10 w-full h-full flex items-center justify-center">
                {children}
            </div>

            {/* Optional Progress Dots */}
            {showProgress && totalSlides > 1 && (
                <ProgressDots
                    total={totalSlides}
                    current={currentSlideIndex}
                    accentColor={theme.accentColor}
                />
            )}
        </div>
    );
};

export default FullscreenShell;
