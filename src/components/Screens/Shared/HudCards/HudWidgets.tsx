import { forwardRef, memo } from 'react';
import ClockHeader from '../../Header/ClockHeader';
import PrayerTimesList from '../../PrayerTimes/PrayerTimesList';
import { PrayerTimeItem } from '../../PrayerTimes/PrayerTimeCard';
import NextPrayerCard from '../NextPrayerCard';
import FloatingQrBadge from '../FloatingQrBadge';

/** Isolated 1Hz Clock HUD widget delegating directly to reusable ClockHeader (100% Main Screen scale) */
export const HudClockCard = memo(({ flushTop = false }: { flushTop?: boolean }) => (
    <div
        data-testid="hud-clock-card"
        className={`flex items-center justify-center shrink-0 ${flushTop ? '-mt-6' : ''}`.trim()}
    >
        <ClockHeader />
    </div>
));

/** Isolated 1Hz Next Prayer HUD widget delegating directly to reusable NextPrayerCard */
export const HudNextPrayerCard = memo(({ nextPrayer }: { nextPrayer: { name: string; time: Date } }) => (
    <div className="shrink-0">
        <NextPrayerCard variant="hud" nextPrayer={nextPrayer} />
    </div>
));

interface HudQrCardProps {
    qrValue: string;
    qrLabel: string;
    testId?: string;
}

/** Animated floating QR badge delegating directly to reusable FloatingQrBadge */
export const HudQrCard = memo(
    forwardRef<HTMLDivElement, HudQrCardProps>(({ qrValue, qrLabel, testId }, ref) => (
        <FloatingQrBadge ref={ref} value={qrValue} label={qrLabel} testId={testId} />
    ))
);

interface HudPrayerCarouselStripProps {
    prayerItems: PrayerTimeItem[];
    nextPrayer: { name: string; time: Date } | null;
}

/** Transparent horizontal Prayer Times carousel floating over the full-bleed slide (~224px) */
export const HudPrayerCarouselStrip = memo(({ prayerItems, nextPrayer }: HudPrayerCarouselStripProps) => (
    <div
        data-testid="hud-prayer-carousel"
        className="shrink-0 w-full px-4 py-1.5 z-30 pointer-events-none bg-transparent h-[224px]"
    >
        <div className="w-full h-full bg-transparent">
            <PrayerTimesList
                items={prayerItems}
                nextPrayer={nextPrayer}
                layout="horizontal"
            />
        </div>
    </div>
));
