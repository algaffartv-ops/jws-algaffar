import { memo } from 'react';
import { getPrayerLabelWithFriday } from '../../../constants';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

interface NextPrayerProps {
    nextPrayer?: { name: string; time: Date } | null;
    countdown?: string;
}

const NextPrayer = memo(({ nextPrayer: propNextPrayer, countdown: propCountdown }: NextPrayerProps) => {
    const { settings } = useSettings();
    const { nextPrayer: tickerNextPrayer, countdown: tickerCountdown } = usePrayerTimeTicker();
    const nextPrayer = propNextPrayer !== undefined ? propNextPrayer : tickerNextPrayer;
    const countdown = propCountdown !== undefined ? propCountdown : tickerCountdown;
    const isJumatEnabled = settings.jumat?.enabled ?? true;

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

            {/* Prayer Name & Time */}
            <div className="flex flex-col items-center justify-center z-10 w-full flex-1 min-h-0 mb-2">
                <div className="relative inline-flex flex-col items-center justify-center">
                    <h2 className="text-5xl lg:text-6xl font-black text-[var(--color-accent)] uppercase tracking-wider drop-shadow-lg leading-tight text-center">
                        {nextPrayer ? getPrayerLabelWithFriday(nextPrayer.name, new Date(), isJumatEnabled) : '...'}
                    </h2>
                </div>
            </div>

            {/* Countdown Timer */}
            <div className="relative z-10 flex flex-col items-center mt-4">
                <div className="text-7xl lg:text-8xl font-black font-poppins tracking-tighter text-white tabular-nums leading-none drop-shadow-2xl font-mono-numbers">
                    {countdown || "--:--:--"}
                </div>
            </div>
        </div>
    );
});

export default NextPrayer;
