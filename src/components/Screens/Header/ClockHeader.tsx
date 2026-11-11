import { memo } from 'react';
import { ArtisticClock } from '../../Utils/ArtisticClocks';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

interface ClockHeaderProps {
    now?: Date;
}

const ClockHeader = memo(({ now: propNow }: ClockHeaderProps) => {
    const { now: tickerNow } = usePrayerTimeTicker();
    const { settings } = useSettings();
    const now = propNow || tickerNow;

    return (
        <ArtisticClock
            now={now}
            style={settings.clockStyle || 'classic'}
            variant="header"
        />
    );
});

export default ClockHeader;
