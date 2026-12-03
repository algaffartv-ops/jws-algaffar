import { memo } from 'react';
import { ArtisticClock, ClockStyle } from '../../Utils/ArtisticClocks';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

export interface ClockHeaderProps {
    now?: Date;
    /** Optional clock style override; defaults to settings.clockStyle */
    style?: ClockStyle;
    /** Optional CSS zoom factor (e.g. 0.56 for compact Fullscreen HUD slot) */
    zoom?: number;
    className?: string;
}

/**
 * Isolated 1Hz Header Clock HUD component.
 * Reused across Main Header, Fullscreen HUD Overlay, Tartil/Tarhim, and ScreenSaver
 * so the 1Hz ticker never re-renders surrounding layouts.
 */
const ClockHeader = memo(({ now: propNow, style, zoom, className }: ClockHeaderProps) => {
    const { now: tickerNow } = usePrayerTimeTicker();
    const { settings } = useSettings();
    const now = propNow || tickerNow;
    const resolvedStyle = style || settings.clockStyle || 'classic';

    const clockNode = (
        <ArtisticClock
            now={now}
            style={resolvedStyle}
            variant="header"
        />
    );

    if (zoom !== undefined || className) {
        return (
            <div
                className={className || 'flex items-center justify-center origin-center shrink-0'}
                style={zoom !== undefined ? { zoom } : undefined}
            >
                {clockNode}
            </div>
        );
    }

    return clockNode;
});

ClockHeader.displayName = 'ClockHeader';

export default ClockHeader;
