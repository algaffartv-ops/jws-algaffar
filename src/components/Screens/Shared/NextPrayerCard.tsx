import React, { memo } from 'react';
import { format } from 'date-fns';
import { getPrayerLabelWithFriday } from '../../../constants';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData, usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

export type NextPrayerCardVariant = 'sidebar' | 'floating' | 'compact' | 'hud';

export interface NextPrayerCardProps {
    variant: NextPrayerCardVariant;
    /** Optional overrides (e.g. Main/NextPrayer backwards compatibility or testing) */
    nextPrayer?: { name: string; time: Date } | null;
    countdown?: string;
    /** Compact sizing when used inside an area slideshow HUD */
    isArea?: boolean;
}

/**
 * Unified Next Prayer countdown card supporting 4 display layouts:
 * - 'sidebar': Standby main sidebar widget (Main/NextPrayer)
 * - 'floating': Fullscreen standby floating card (FullScreen/StandbyNextPrayerCard)
 * - 'compact': Top-right Tartil/Tarhim header countdown (TartilTarhimFullscreen)
 * - 'hud': Configurable Slideshow HUD overlay card (FullscreenGroupHudOverlay)
 */
export const NextPrayerCard: React.FC<NextPrayerCardProps> = memo(
    ({ variant, nextPrayer: propNextPrayer, countdown: propCountdown, isArea = false }) => {
        const { settings } = useSettings();
        const { nextPrayer: dataNextPrayer } = usePrayerTimeData();
        const { nextPrayer: tickerNextPrayer, countdown: tickerCountdown, now } = usePrayerTimeTicker();

        const nextPrayer =
            propNextPrayer !== undefined
                ? propNextPrayer
                : tickerNextPrayer ?? dataNextPrayer;
        const countdown = propCountdown !== undefined ? propCountdown : tickerCountdown;
        const isJumatEnabled = settings.jumat?.enabled ?? true;

        const prayerLabel = nextPrayer
            ? getPrayerLabelWithFriday(nextPrayer.name, now, isJumatEnabled)
            : '...';
        const prayerTimeFormatted = nextPrayer ? format(nextPrayer.time, 'HH:mm') : '';

        if (variant === 'sidebar') {
            return (
                <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden p-4">
                    {/* Subtle Ambient Glow */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[var(--color-accent)]/15 blur-[60px] rounded-full pointer-events-none w-56 h-56" />

                    {/* Top Label */}
                    <div className="flex flex-col items-center z-10 mb-6 mt-2">
                        <p className="text-xl md:text-2xl font-bold uppercase tracking-[0.3em] text-[var(--color-text-secondary)] opacity-100 whitespace-nowrap">
                            Menuju Waktu
                        </p>
                    </div>

                    {/* Prayer Name */}
                    <div className="flex flex-col items-center justify-center z-10 w-full flex-1 min-h-0 mb-2">
                        <div className="relative inline-flex flex-col items-center justify-center">
                            <h2 className="text-5xl lg:text-6xl font-black text-[var(--color-accent)] uppercase tracking-wider drop-shadow-lg leading-tight text-center">
                                {prayerLabel}
                            </h2>
                        </div>
                    </div>

                    {/* Countdown Timer */}
                    <div className="relative z-10 flex flex-col items-center mt-4">
                        <div className="text-7xl lg:text-8xl font-black font-poppins tracking-tighter text-white tabular-nums leading-none drop-shadow-2xl font-mono-numbers">
                            {countdown || '--:--:--'}
                        </div>
                    </div>
                </div>
            );
        }

        if (!nextPrayer) return null;

        if (variant === 'compact') {
            return (
                <div className="flex flex-col items-end">
                    <div className="flex items-baseline gap-6">
                        <p className="text-fluid-xl font-bold uppercase tracking-[0.3em] text-white/50 leading-none">
                            Menuju
                        </p>
                        <span className="text-fluid-3xl font-black text-[var(--color-accent)] uppercase tracking-wider drop-shadow-lg leading-none">
                            {prayerLabel}
                        </span>
                    </div>
                    <div
                        className="text-9xl font-black tabular-nums text-white tracking-tighter drop-shadow-2xl leading-none mt-2"
                        style={{ fontSize: 'calc(var(--fs-5xl) * 1.5)' }}
                    >
                        {countdown || '--:--:--'}
                    </div>
                </div>
            );
        }

        if (variant === 'floating') {
            return (
                <div className="bg-black/85 backdrop-blur-md border-2 border-white/20 rounded-3xl px-10 py-7 shadow-2xl flex items-center gap-10 animate-border-shimmer">
                    <div className="flex flex-col items-center">
                        <span className="text-[20px] font-bold uppercase tracking-[0.25em] text-white/60 leading-none mb-2">
                            Menuju
                        </span>
                        <span className="text-4xl font-black uppercase tracking-wider text-[var(--color-accent)] drop-shadow-md leading-tight">
                            {prayerLabel}
                        </span>
                        <span className="text-4xl font-semibold text-white/60 tracking-wider mt-1.5 items-center">
                            {prayerTimeFormatted}
                        </span>
                    </div>

                    <div className="h-20 w-[2px] bg-white/20" />

                    <div className="flex flex-col items-center">
                        <span className="text-[18px] font-bold uppercase tracking-widest text-white/50 leading-none mb-2">
                            Hitung Mundur
                        </span>
                        <span className="text-6xl font-black font-mono text-white tabular-nums tracking-tight drop-shadow-lg leading-none">
                            {countdown || '--:--'}
                        </span>
                    </div>
                </div>
            );
        }

        // variant === 'hud' — lebar w-[420px] sejajar dengan One Slide Prayer Time
        return (
            <div
                data-testid="hud-next-prayer"
                className={`bg-slate-950/90 backdrop-blur-xl border-2 border-[var(--color-accent)]/45 rounded-2xl shadow-2xl flex items-center justify-between overflow-hidden ${
                    isArea ? 'px-4 py-2.5 gap-4' : 'w-[420px] px-5 py-4 gap-4'
                }`}
            >
                <div className="flex-1 min-w-0 flex flex-col items-center">
                    <span
                        className={`${
                            isArea ? 'text-[10px]' : 'text-[11px]'
                        } font-extrabold uppercase tracking-[0.2em] text-white/60 leading-none mb-1 whitespace-nowrap`}
                    >
                        Menuju
                    </span>
                    <span
                        className={`${
                            isArea ? 'text-lg' : 'text-2xl'
                        } font-black uppercase tracking-wide text-[var(--color-accent)] leading-tight whitespace-nowrap`}
                    >
                        {prayerLabel}
                    </span>
                    <span
                        className={`${
                            isArea ? 'text-sm' : 'text-lg'
                        } font-bold text-white/75 tracking-wider mt-0.5 whitespace-nowrap`}
                    >
                        {prayerTimeFormatted}
                    </span>
                </div>
                <div className={`${isArea ? 'h-10' : 'h-14'} w-[2px] bg-white/15 shrink-0`} />
                <div className="flex-[1.2] min-w-0 flex flex-col items-center">
                    <span
                        className={`${
                            isArea ? 'text-[10px]' : 'text-[11px]'
                        } font-bold uppercase tracking-widest text-white/50 leading-none mb-1.5 whitespace-nowrap`}
                    >
                        Hitung Mundur
                    </span>
                    <span
                        className={`${
                            isArea ? 'text-2xl' : 'text-4xl'
                        } font-black font-mono text-white tabular-nums tracking-tight leading-none whitespace-nowrap`}
                    >
                        {countdown || '--:--'}
                    </span>
                </div>
            </div>
        );
    }
);

NextPrayerCard.displayName = 'NextPrayerCard';

export default NextPrayerCard;
