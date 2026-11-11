import { memo } from 'react';
import { format } from 'date-fns';
import { usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

interface SmallClockProps {
    now?: Date;
}

const SmallClock = memo(({ now: propNow }: SmallClockProps) => {
    const { now: tickerNow } = usePrayerTimeTicker();
    const now = propNow || tickerNow;
    const timeFull = format(now, 'HH:mm:ss');
    const parts = timeFull.split(':');
    const hhmm = `${parts[0]}:${parts[1]}`;
    const ss = parts[2];

    return (
        <div className="fixed top-0 right-0 z-50 bg-[var(--color-accent)] px-12 pt-6 pb-3 rounded-bl-[4rem] shadow-lg border-b border-l border-white/10 flex items-center justify-center gap-6 transform transition-transform duration-300">
            <div className="text-fluid-5xl leading-none font-black font-montserrat tracking-tighter text-[var(--color-accent-content)] drop-shadow-md font-mono flex items-end">
                {hhmm}
            </div>
            <div className="text-fluid-3xl leading-none font-bold text-[var(--color-accent-content)]/80 font-mono flex items-start">
                {ss}
            </div>
        </div>
    );
});

export default SmallClock;
