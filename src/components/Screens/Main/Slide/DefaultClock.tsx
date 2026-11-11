import { memo } from 'react';
import { ArtisticClock } from '../../../Utils/ArtisticClocks';
import { useSettings } from '../../../../contexts/AppStateContext';
import { usePrayerTimeTicker } from '../../../../contexts/PrayerTimeContext';

interface DefaultClockProps {
    now?: Date;
}

const DefaultClock = memo(({ now: propNow }: DefaultClockProps) => {
    const { settings } = useSettings();
    const { now: tickerNow } = usePrayerTimeTicker();
    const now = propNow || tickerNow;

    return (
        <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
            <ArtisticClock
                now={now}
                style={settings.clockStyle || 'classic'}
                variant="main"
            />
        </div>
    );
});

export default DefaultClock;
