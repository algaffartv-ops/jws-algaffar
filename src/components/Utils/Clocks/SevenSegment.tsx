import { memo } from 'react';

const SEVEN_SEG_MAP: Record<string, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
    '0': [true, true, true, true, true, true, false],
    '1': [false, true, true, false, false, false, false],
    '2': [true, true, false, true, true, false, true],
    '3': [true, true, true, true, false, false, true],
    '4': [false, true, true, false, false, true, true],
    '5': [true, false, true, true, false, true, true],
    '6': [true, false, true, true, true, true, true],
    '7': [true, true, true, false, false, false, false],
    '8': [true, true, true, true, true, true, true],
    '9': [true, true, true, true, false, true, true],
};

const SEVEN_SEG_POLYGONS = [
    '11,5 49,5 42,13 18,13',
    '51,7 55,11 55,46 50,49 45,44 45,15',
    '50,51 55,54 55,89 51,93 45,85 45,56',
    '18,87 42,87 49,95 11,95',
    '10,51 15,56 15,85 9,93 5,89 5,54',
    '9,7 15,15 15,44 10,49 5,46 5,11',
    '12,50 17,45 43,45 48,50 43,55 17,55',
];

export const SevenSegmentDigit = memo(
    ({
        digit,
        height,
        color = '#ff2a2a',
        ghostColor = 'rgba(255, 42, 42, 0.11)',
    }: {
        digit: string;
        height: number;
        color?: string;
        ghostColor?: string;
    }) => {
        const active = SEVEN_SEG_MAP[digit] || SEVEN_SEG_MAP['0'];
        const width = Math.round(height * 0.64);
        return (
            <svg
                width={width}
                height={height}
                viewBox="0 0 66 100"
                className="overflow-visible shrink-0"
                aria-label={digit}
            >
                <g transform="translate(5, 0) skewX(-5)">
                    {SEVEN_SEG_POLYGONS.map((pts, idx) => (
                        <polygon
                            key={idx}
                            points={pts}
                            fill={active[idx] ? color : ghostColor}
                            style={active[idx] ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined}
                        />
                    ))}
                </g>
            </svg>
        );
    }
);
SevenSegmentDigit.displayName = 'SevenSegmentDigit';

export const SevenSegmentColon = memo(
    ({ height, color = '#ff2a2a' }: { height: number; color?: string }) => {
        const width = Math.round(height * 0.22);
        return (
            <svg width={width} height={height} viewBox="0 0 22 100" className="overflow-visible shrink-0 animate-pulse">
                <circle cx="12" cy="31" r="5.5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
                <circle cx="9" cy="69" r="5.5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
            </svg>
        );
    }
);
SevenSegmentColon.displayName = 'SevenSegmentColon';
