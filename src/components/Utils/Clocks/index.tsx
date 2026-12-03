import { memo } from 'react';
import { ClockStyle } from './types';
import { ClassicClock, NeonClock, GoldenClock, GlassClock } from './ClassicStyles';
import { WoodClock, SegmentedClock, EmeraldClock, MonochromeClock } from './SpecialtyStyles';

export type { ClockStyle, ClockStyleProps } from './types';
export { SevenSegmentDigit, SevenSegmentColon } from './SevenSegment';
export { ClassicClock, NeonClock, GoldenClock, GlassClock } from './ClassicStyles';
export { WoodClock, SegmentedClock, EmeraldClock, MonochromeClock } from './SpecialtyStyles';

export const ArtisticClock = memo(
    ({
        now,
        style,
        variant = 'header',
    }: {
        now: Date;
        style: ClockStyle | string;
        variant?: 'header' | 'main';
    }) => {
        switch (style) {
            case 'golden':
                return <GoldenClock now={now} variant={variant} />;
            case 'glass':
                return <GlassClock now={now} variant={variant} />;
            case 'wood':
                return <WoodClock now={now} variant={variant} />;
            case 'neon':
                return <NeonClock now={now} variant={variant} />;
            case 'segmented':
                return <SegmentedClock now={now} variant={variant} />;
            case 'emerald':
                return <EmeraldClock now={now} variant={variant} />;
            case 'monochrome':
                return <MonochromeClock now={now} variant={variant} />;
            case 'classic':
            default:
                return <ClassicClock now={now} variant={variant} />;
        }
    }
);

ArtisticClock.displayName = 'ArtisticClock';
