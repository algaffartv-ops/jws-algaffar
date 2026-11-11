/**
 * GenericMessageContent Component
 * A highly reusable component for fullscreen states that only need 
 * a title, subtitle, countdown, and optional message.
 */

import React from 'react';
import FullscreenShell, { FullscreenTheme } from './FullscreenShell';
import SlideHeader from './SlideHeader';
import { LucideIcon } from 'lucide-react';

interface GenericMessageContentProps {
    theme: FullscreenTheme;
    title: string;
    subtitle?: string;
    icon: LucideIcon;
    countdown?: number;
    formatCountdown?: (sec: number) => string;
    countdownLabel?: string;
    message?: string;
    accentColor?: string;
}

const GenericMessageContent: React.FC<GenericMessageContentProps> = ({
    theme,
    title,
    subtitle,
    icon,
    countdown,
    formatCountdown,
    countdownLabel,
    message,
    accentColor
}) => {
    return (
        <FullscreenShell
            theme={theme}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel={countdownLabel}
            countdownVariant="bottom-right"
        >
            <div className="relative z-10 text-center px-8 flex flex-col items-center animate-fade-in">
                {/* Status Indicator */}
                <div className="flex items-center gap-4 mb-10">
                    <div className="w-4 h-4 rounded-full bg-white/40 animate-pulse" />
                    <span className="text-3xl text-white/60 font-bold uppercase tracking-[0.4em]">
                        Sedang Berlangsung
                    </span>
                    <div className="w-4 h-4 rounded-full bg-white/40 animate-pulse" />
                </div>

                {/* Header */}
                <SlideHeader
                    icon={icon}
                    title={title}
                    subtitle={subtitle}
                    accentColor={accentColor || theme.accentColor}
                />

                {/* Message Box */}
                {message && (
                    <div className="max-w-4xl mx-auto mt-12 p-12 bg-white/5 backdrop-blur-2xl rounded-[40px] border border-white/10 shadow-2xl">
                        <p className="text-5xl md:text-6xl text-white font-bold leading-relaxed opacity-90">
                            {message}
                        </p>
                    </div>
                )}
            </div>
        </FullscreenShell>
    );
};

export default GenericMessageContent;
