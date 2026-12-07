/**
 * FlipCountdown Component (3D Mechanical Split-Flap / Flip-Flop UI)
 * Designed for high-visibility Mosque TV countdowns (specifically Iqomah state).
 *
 * Features:
 * - Authentic 3D split-flap (flip-flop) top-to-bottom fold animation
 * - Only digits that actually change flip on each 1Hz tick
 * - Zero flicker on digit transitions via render-phase previous-value tracking
 * - Warning state visual highlight (crimson rim & pulsing separator) when <= 2 minutes
 * - Supports MM:SS and optional HH:MM:SS formats
 * - Accessible screen-reader value + test-friendly data-testid attributes
 */

import React, { memo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export interface FlipDigitCardProps {
    digit: string;
    isWarning?: boolean;
    glowColor?: string;
}

interface DigitFlipState {
    current: string;
    prev: string;
    flipKey: number;
    flipping: boolean;
}

const DIGIT_TEXT_CLASS =
    'font-black tabular-nums leading-none select-none text-[17.55rem] md:text-[21.45rem] tracking-tighter';

export const FlipDigitCard: React.FC<FlipDigitCardProps> = memo(({
    digit,
    isWarning = false,
    glowColor = 'rgba(255, 255, 255, 0.2)',
}) => {
    const [flipState, setFlipState] = useState<DigitFlipState>({
        current: digit,
        prev: digit,
        flipKey: 0,
        flipping: false,
    });

    if (digit !== flipState.current) {
        setFlipState((prevState) => ({
            current: digit,
            prev: prevState.current,
            flipKey: prevState.flipKey + 1,
            flipping: true,
        }));
    }

    useEffect(() => {
        if (!flipState.flipping) return;
        const timer = window.setTimeout(() => {
            setFlipState((prevState) =>
                prevState.flipping ? { ...prevState, prev: prevState.current, flipping: false } : prevState
            );
        }, 460);
        return () => window.clearTimeout(timer);
    }, [flipState.flipKey, flipState.flipping]);

    const { current, prev, flipKey, flipping } = flipState;

    const rimClass = isWarning
        ? 'border-red-500/65 shadow-[0_24px_64px_rgba(220,38,38,0.38)]'
        : 'border-[var(--color-accent)]/45 shadow-[0_28px_68px_var(--color-accent-shadow,rgba(0,0,0,0.78))]';

    const digitColorClass = isWarning ? 'text-red-50' : 'text-[var(--color-text-primary,#ffffff)]';
    const textShadowStyle = isWarning
        ? '0 0 34px rgba(239, 68, 68, 0.55), 0 8px 22px rgba(0, 0, 0, 0.85)'
        : `0 0 32px var(--color-accent-shadow, ${glowColor}), 0 8px 22px rgba(0, 0, 0, 0.85)`;

    const renderDigitFace = (value: string) => (
        <span
            className={`${DIGIT_TEXT_CLASS} ${digitColorClass}`}
            style={{
                textShadow: textShadowStyle,
                fontWeight: 950,
                WebkitTextStroke: '3px currentColor',
                paintOrder: 'stroke fill',
            }}
        >
            {value}
        </span>
    );

    const renderHalf = (value: string, half: 'top' | 'bottom') => (
        <div
            className="relative w-full h-full overflow-hidden"
            style={{
                background: isWarning
                    ? (half === 'top'
                        ? 'linear-gradient(to bottom, #2c1218, #190a0e)'
                        : 'linear-gradient(to bottom, #14080b, #261015)')
                    : (half === 'top'
                        ? 'linear-gradient(to bottom, color-mix(in srgb, var(--color-bg-secondary, #1e293b) 76%, var(--color-accent, #3b82f6) 24%), color-mix(in srgb, var(--color-bg-primary, #0f172a) 88%, var(--color-accent, #3b82f6) 12%))'
                        : 'linear-gradient(to bottom, color-mix(in srgb, var(--color-bg-primary, #0f172a) 88%, var(--color-accent, #3b82f6) 12%), color-mix(in srgb, var(--color-bg-secondary, #1e293b) 76%, var(--color-accent, #3b82f6) 24%))'),
            }}
        >
            <div
                className={`absolute left-0 right-0 h-[200%] flex items-center justify-center ${
                    half === 'top' ? 'top-0' : '-top-full'
                }`}
            >
                {renderDigitFace(value)}
            </div>
        </div>
    );

    return (
        <div
            aria-hidden="true"
            data-testid="flip-digit-card"
            data-digit={current}
            style={{
                perspective: '1200px',
                backgroundColor: isWarning ? '#14080b' : 'var(--color-bg-primary, #0a0f1c)',
                borderColor: isWarning ? undefined : 'color-mix(in srgb, var(--color-accent, #3b82f6) 45%, transparent)',
                boxShadow: isWarning ? undefined : '0 28px 68px var(--color-accent-shadow, rgba(0, 0, 0, 0.78))',
            }}
            className={`relative w-[17.55rem] h-[23.4rem] md:w-[21.45rem] md:h-[27.95rem] rounded-[2.6rem] border-2 overflow-hidden select-none transition-colors duration-500 ${rimClass}`}
        >
            <div
                className="relative w-full h-full rounded-[2.4rem] overflow-hidden"
                style={{ transformStyle: 'preserve-3d' }}
            >
                {/* Static Top Half: shows new digit */}
                <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden">
                    {renderHalf(current, 'top')}
                </div>

                {/* Static Bottom Half: shows old digit while flipping, new digit when idle */}
                <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden">
                    {renderHalf(flipping ? prev : current, 'bottom')}
                </div>

                {/* Animated Top Flap (folds downward 0deg -> -90deg) */}
                {flipping && (
                    <motion.div
                        key={`top-flap-${flipKey}`}
                        initial={{ rotateX: 0 }}
                        animate={{ rotateX: -90 }}
                        transition={{ duration: 0.22, ease: [0.4, 0.0, 1, 1] }}
                        style={{
                            transformOrigin: '50% 100%',
                            backfaceVisibility: 'hidden',
                            willChange: 'transform',
                        }}
                        className="absolute inset-x-0 top-0 h-1/2 overflow-hidden z-10"
                    >
                        {renderHalf(prev, 'top')}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.45 }}
                            transition={{ duration: 0.22, ease: 'easeIn' }}
                            className="absolute inset-0 bg-black pointer-events-none"
                        />
                    </motion.div>
                )}

                {/* Animated Bottom Flap (unfolds downward 90deg -> 0deg) */}
                {flipping && (
                    <motion.div
                        key={`bottom-flap-${flipKey}`}
                        initial={{ rotateX: 90 }}
                        animate={{ rotateX: 0 }}
                        transition={{ delay: 0.22, duration: 0.22, ease: [0.0, 0.0, 0.2, 1] }}
                        style={{
                            transformOrigin: '50% 0%',
                            backfaceVisibility: 'hidden',
                            willChange: 'transform',
                        }}
                        className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden z-20"
                    >
                        {renderHalf(current, 'bottom')}
                        <motion.div
                            initial={{ opacity: 0.35 }}
                            animate={{ opacity: 0 }}
                            transition={{ delay: 0.22, duration: 0.22, ease: 'easeOut' }}
                            className="absolute inset-0 bg-black pointer-events-none"
                        />
                    </motion.div>
                )}

                {/* Mechanical center split line & hinge pins */}
                <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-black/75 shadow-[0_1px_0_rgba(255,255,255,0.08)] pointer-events-none z-30"
                />
                <div
                    aria-hidden="true"
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-6 rounded-sm bg-[var(--color-bg-primary,#020617)] border border-[var(--color-accent)]/30 pointer-events-none z-30"
                />
                <div
                    aria-hidden="true"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-6 rounded-sm bg-[var(--color-bg-primary,#020617)] border border-[var(--color-accent)]/30 pointer-events-none z-30"
                />
            </div>
        </div>
    );
});

FlipDigitCard.displayName = 'FlipDigitCard';

export interface FlipCountdownProps {
    /** Formatted countdown string in MM:SS or HH:MM:SS (e.g. "05:00" or "01:05:00") */
    formattedTime: string;
    isWarning?: boolean;
    glowColor?: string;
}

const FlipCountdown: React.FC<FlipCountdownProps> = memo(({
    formattedTime,
    isWarning = false,
    glowColor = 'rgba(255, 255, 255, 0.2)',
}) => {
    const parts = formattedTime.split(':');
    const hasHours = parts.length >= 3;
    const hours = hasHours ? (parts[0] || '00').padStart(2, '0') : null;
    const mins = (hasHours ? parts[1] : parts[0] || '00').padStart(2, '0');
    const secs = (hasHours ? parts[2] : parts[1] || '00').padStart(2, '0');
    const hDigits = hours ? hours.split('') : [];
    const mDigits = mins.split('');
    const sDigits = secs.split('');

    const dotColorClass = isWarning
        ? 'bg-red-400 shadow-[0_0_24px_rgba(239,68,68,0.9)]'
        : 'bg-[var(--color-accent,#ffffff)] shadow-[0_0_20px_var(--color-accent-shadow,rgba(255,255,255,0.5))]';

    const renderColon = () => (
        <motion.div
            aria-hidden="true"
            animate={{ opacity: isWarning ? [1, 0.25, 1] : [0.95, 0.55, 0.95] }}
            transition={{ repeat: Infinity, duration: isWarning ? 0.9 : 1.6, ease: 'easeInOut' }}
            className="flex flex-col items-center justify-center gap-10 md:gap-[3.25rem] px-1.5"
        >
            <span className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${dotColorClass}`} />
            <span className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${dotColorClass}`} />
        </motion.div>
    );

    return (
        <div
            data-testid="flip-countdown"
            data-warning={isWarning ? 'true' : 'false'}
            className="relative inline-flex items-center justify-center gap-6 md:gap-9"
        >
            {/* Screen-reader & DOM-query friendly clean time string */}
            <span className="sr-only">{hours ? `${hours}:${mins}:${secs}` : `${mins}:${secs}`}</span>

            {/* Optional Hours Pair */}
            {hours && (
                <>
                    <div className="flex items-center gap-4 md:gap-5">
                        {hDigits.map((d, idx) => (
                            <FlipDigitCard
                                key={`h-${idx}`}
                                digit={d}
                                isWarning={isWarning}
                                glowColor={glowColor}
                            />
                        ))}
                    </div>
                    {renderColon()}
                </>
            )}

            {/* Minutes Pair */}
            <div className="flex items-center gap-4 md:gap-5">
                {mDigits.map((d, idx) => (
                    <FlipDigitCard
                        key={`m-${idx}`}
                        digit={d}
                        isWarning={isWarning}
                        glowColor={glowColor}
                    />
                ))}
            </div>

            {renderColon()}

            {/* Seconds Pair */}
            <div className="flex items-center gap-4 md:gap-5">
                {sDigits.map((d, idx) => (
                    <FlipDigitCard
                        key={`s-${idx}`}
                        digit={d}
                        isWarning={isWarning}
                        glowColor={glowColor}
                    />
                ))}
            </div>
        </div>
    );
});

FlipCountdown.displayName = 'FlipCountdown';

export default FlipCountdown;
