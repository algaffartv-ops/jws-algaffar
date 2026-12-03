/**
 * FlipCountdown Component (Split-Flap / Flip-Flop Mechanical Clock UI)
 * Designed for high-visibility Mosque TV countdowns (specifically Iqomah state).
 *
 * Features:
 * - Realistic 3D split-flap mechanical flip animation (GPU-composited rotateX only)
 * - Only digits that actually change animate on each 1Hz tick
 * - Zero flicker on digit transitions via render-phase previous-value tracking
 * - Warning state visual highlight (crimson rim & pulsing separator) when <= 2 minutes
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
        }, 560);
        return () => window.clearTimeout(timer);
    }, [flipState.flipKey, flipState.flipping]);

    const { current, prev, flipKey, flipping } = flipState;

    const rimClass = isWarning
        ? 'border-red-500/65 shadow-[0_24px_64px_rgba(220,38,38,0.38)]'
        : 'border-white/15 shadow-[0_28px_68px_rgba(0,0,0,0.78)]';

    const digitColorClass = isWarning ? 'text-red-50' : 'text-white';
    const textShadowStyle = isWarning
        ? '0 0 34px rgba(239, 68, 68, 0.55), 0 8px 22px rgba(0, 0, 0, 0.85)'
        : `0 0 32px ${glowColor}, 0 8px 22px rgba(0, 0, 0, 0.85)`;

    const renderDigitFace = (value: string, half: 'top' | 'bottom') => (
        <div
            className={`absolute left-0 right-0 h-[200%] flex items-center justify-center ${
                half === 'top' ? 'top-0' : '-top-full'
            }`}
        >
            <span
                className={`${DIGIT_TEXT_CLASS} ${digitColorClass}`}
                style={{ textShadow: textShadowStyle }}
            >
                {value}
            </span>
        </div>
    );

    return (
        <div
            aria-hidden="true"
            data-testid="flip-digit-card"
            data-digit={current}
            className={`relative w-[17.55rem] h-[23.4rem] md:w-[21.45rem] md:h-[27.95rem] rounded-[2.6rem] border-2 bg-[#0a0f1c] overflow-visible select-none transition-colors duration-500 ${rimClass}`}
            style={{ perspective: '1560px' }}
        >
            {/* Outer subtle chassis depth */}
            <div className="relative w-full h-full rounded-[2.4rem] overflow-hidden" style={{ transformStyle: 'preserve-3d' }}>
                {/* 1. STATIC TOP HALF (reveals NEW digit as old top flap falls) */}
                <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#1e293b] via-[#131c2e] to-[#0d1424] border-b border-black/80 shadow-[inset_0_2px_0_rgba(255,255,255,0.12)]">
                    {renderDigitFace(current, 'top')}
                </div>

                {/* 2. STATIC BOTTOM HALF (holds OLD digit underneath incoming bottom flap) */}
                <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#090e1a] via-[#11192b] to-[#172236] border-t border-white/[0.06] shadow-[inset_0_-8px_22px_rgba(0,0,0,0.55)]">
                    {renderDigitFace(flipping ? prev : current, 'bottom')}
                </div>

                {/* 3. ANIMATED TOP FLAP (OLD digit folds downward 0deg -> -90deg) */}
                {flipping && (
                    <motion.div
                        key={`top-${flipKey}`}
                        initial={{ rotateX: 0 }}
                        animate={{ rotateX: -90 }}
                        transition={{ duration: 0.26, ease: [0.55, 0.055, 0.675, 0.19] }}
                        style={{
                            transformOrigin: '50% 100%',
                            backfaceVisibility: 'hidden',
                            willChange: 'transform',
                        }}
                        className="absolute inset-x-0 top-0 h-1/2 z-20 overflow-hidden bg-gradient-to-b from-[#1e293b] via-[#131c2e] to-[#0d1424] border-b border-black/80 shadow-[inset_0_2px_0_rgba(255,255,255,0.12)]"
                    >
                        {renderDigitFace(prev, 'top')}
                        {/* Shadow darkens as flap folds down */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.55 }}
                            transition={{ duration: 0.26, ease: 'easeIn' }}
                            className="absolute inset-0 bg-black pointer-events-none"
                        />
                    </motion.div>
                )}

                {/* 4. ANIMATED BOTTOM FLAP (NEW digit snaps downward 90deg -> 0deg) */}
                {flipping && (
                    <motion.div
                        key={`bottom-${flipKey}`}
                        initial={{ rotateX: 90 }}
                        animate={{ rotateX: 0 }}
                        transition={{
                            delay: 0.25,
                            duration: 0.27,
                            ease: [0.215, 0.61, 0.355, 1],
                        }}
                        style={{
                            transformOrigin: '50% 0%',
                            backfaceVisibility: 'hidden',
                            willChange: 'transform',
                        }}
                        className="absolute inset-x-0 bottom-0 h-1/2 z-30 overflow-hidden bg-gradient-to-b from-[#090e1a] via-[#11192b] to-[#172236] border-t border-white/[0.08] shadow-[inset_0_-8px_22px_rgba(0,0,0,0.55)]"
                    >
                        {renderDigitFace(current, 'bottom')}
                        {/* Highlight sheen settles as flap lands */}
                        <motion.div
                            initial={{ opacity: 0.35 }}
                            animate={{ opacity: 0 }}
                            transition={{ delay: 0.25, duration: 0.27, ease: 'easeOut' }}
                            className="absolute inset-0 bg-gradient-to-b from-black/70 via-white/10 to-transparent pointer-events-none"
                        />
                    </motion.div>
                )}

                {/* Mechanical Center Split Line */}
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[5px] bg-black/95 z-40 pointer-events-none shadow-[0_1px_5px_rgba(0,0,0,0.9)]" />

                {/* Left & Right Mechanical Hinge Pins */}
                <div
                    className={`absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-10 rounded-sm z-50 pointer-events-none border ${
                        isWarning
                            ? 'bg-gradient-to-b from-red-400/70 via-red-800 to-slate-950 border-red-400/40'
                            : 'bg-gradient-to-b from-slate-400/60 via-slate-700 to-slate-950 border-white/20'
                    }`}
                />
                <div
                    className={`absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-10 rounded-sm z-50 pointer-events-none border ${
                        isWarning
                            ? 'bg-gradient-to-b from-red-400/70 via-red-800 to-slate-950 border-red-400/40'
                            : 'bg-gradient-to-b from-slate-400/60 via-slate-700 to-slate-950 border-white/20'
                    }`}
                />
            </div>
        </div>
    );
});

FlipDigitCard.displayName = 'FlipDigitCard';

export interface FlipCountdownProps {
    /** Formatted countdown string in MM:SS (e.g. "05:00") */
    formattedTime: string;
    isWarning?: boolean;
    glowColor?: string;
}

const FlipCountdown: React.FC<FlipCountdownProps> = memo(({
    formattedTime,
    isWarning = false,
    glowColor = 'rgba(255, 255, 255, 0.2)',
}) => {
    const [rawMin = '00', rawSec = '00'] = formattedTime.split(':');
    const mins = rawMin.padStart(2, '0');
    const secs = rawSec.padStart(2, '0');
    const mDigits = mins.split('');
    const sDigits = secs.split('');

    const dotColorClass = isWarning
        ? 'bg-red-400 shadow-[0_0_24px_rgba(239,68,68,0.9)]'
        : 'bg-white/90 shadow-[0_0_20px_rgba(255,255,255,0.5)]';

    return (
        <div
            data-testid="flip-countdown"
            data-warning={isWarning ? 'true' : 'false'}
            className="relative inline-flex items-center justify-center gap-6 md:gap-9"
        >
            {/* Screen-reader & DOM-query friendly clean time string */}
            <span className="sr-only">{`${mins}:${secs}`}</span>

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

            {/* Mechanical Pulsing Colon Separator */}
            <motion.div
                aria-hidden="true"
                animate={{ opacity: isWarning ? [1, 0.25, 1] : [0.95, 0.55, 0.95] }}
                transition={{ repeat: Infinity, duration: isWarning ? 0.9 : 1.6, ease: 'easeInOut' }}
                className="flex flex-col items-center justify-center gap-10 md:gap-[3.25rem] px-1.5"
            >
                <span className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${dotColorClass}`} />
                <span className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${dotColorClass}`} />
            </motion.div>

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
