import { memo } from 'react';
import NextPrayerCard from '../Shared/NextPrayerCard';

interface NextPrayerProps {
    nextPrayer?: { name: string; time: Date } | null;
    countdown?: string;
}

const NextPrayer = memo(({ nextPrayer, countdown }: NextPrayerProps) => (
    <NextPrayerCard
        variant="sidebar"
        nextPrayer={nextPrayer}
        countdown={countdown}
    />
));

NextPrayer.displayName = 'NextPrayer';

export default NextPrayer;
