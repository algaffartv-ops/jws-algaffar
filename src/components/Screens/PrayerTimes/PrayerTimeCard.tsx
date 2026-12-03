import { memo } from 'react';
import { format } from 'date-fns';
import { Sunrise, Sun, Sunset, Moon, CloudSun, MoonStar, SunMedium, SunDim } from 'lucide-react';
import { getPrayerLabelWithFriday } from '../../../constants';

export interface PrayerTimeItem {
    id: string;
    name: string;
    time: Date;
}

export interface PrayerTimeCardProps {
    item: PrayerTimeItem;
    isNext: boolean;
    jumatEnabled?: boolean;
    className?: string;
    contentClassName?: string;
}

export const getPrayerIcon = (id: string, isNext: boolean) => {
    const iconClass = `w-12 h-12 ${
        isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-text-secondary)]'
    }`;

    switch (id) {
        case 'imsak':
            return <MoonStar className={iconClass} />;
        case 'fajr':
            return <CloudSun className={iconClass} />;
        case 'sunrise':
        case 'syuruq':
            return <Sunrise className={iconClass} />;
        case 'dhuha':
            return <SunMedium className={iconClass} />;
        case 'dhuhr':
            return <Sun className={iconClass} />;
        case 'asr':
            return <SunDim className={iconClass} />;
        case 'maghrib':
            return <Sunset className={iconClass} />;
        case 'isha':
            return <Moon className={iconClass} />;
        default:
            return <MoonStar className={iconClass} />;
    }
};

/**
 * Reusable single prayer-time card molecule shared by both
 * PrayerTimesList (4-card scrolling carousel) and OneSlidePrayerTime (1-card HUD rotator).
 */
const PrayerTimeCard = memo(({
    item,
    isNext,
    jumatEnabled = true,
    className = '',
    contentClassName = '',
}: PrayerTimeCardProps) => {
    const label = getPrayerLabelWithFriday(item.id, new Date(), jumatEnabled);

    const stateClass = isNext
        ? 'bg-[var(--color-accent)] z-10 border-[var(--color-accent)] animate-pulse-glow shadow-[0_0_20px_rgba(var(--color-accent-rgb),0.3)]'
        : 'bg-[var(--color-panel-bg)] backdrop-blur-[12px] border-[var(--color-border)] opacity-95';

    return (
        <div
            className={`w-full h-full flex flex-col items-center justify-center transition-all duration-500 border relative overflow-hidden rounded-2xl ${stateClass} ${className}`.trim()}
        >
            {/* Icon - Top Left */}
            <div className="absolute top-2 left-3 opacity-80">
                {getPrayerIcon(item.id, isNext)}
            </div>

            {/* Label & Time */}
            <div className={`flex flex-col items-center justify-center h-full w-full ${contentClassName}`.trim()}>
                <div
                    className={`text-5xl font-bold tracking-widest uppercase mb-0 ${
                        isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-accent)]'
                    }`}
                >
                    {label}
                </div>
                <span
                    className={`text-7xl md:text-8xl font-black tabular-nums leading-none mt-1 ${
                        isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-text-primary)]'
                    }`}
                >
                    {format(item.time, 'HH:mm')}
                </span>
            </div>
        </div>
    );
});

PrayerTimeCard.displayName = 'PrayerTimeCard';

export default PrayerTimeCard;
