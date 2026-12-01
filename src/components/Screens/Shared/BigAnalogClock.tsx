import { memo, useMemo } from 'react';
import { usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';

interface BigAnalogClockProps {
    now?: Date;
    isSmall?: boolean;
}

const NUMBERS = [
    { num: '12', angle: 0 },
    { num: '1', angle: 30 },
    { num: '2', angle: 60 },
    { num: '3', angle: 90 },
    { num: '4', angle: 120 },
    { num: '5', angle: 150 },
    { num: '6', angle: 180 },
    { num: '7', angle: 210 },
    { num: '8', angle: 240 },
    { num: '9', angle: 270 },
    { num: '10', angle: 300 },
    { num: '11', angle: 330 },
];

const BigAnalogClock = memo(({ now: propNow, isSmall = false }: BigAnalogClockProps) => {
    let tickerNow: Date | undefined;
    try {
        const ticker = usePrayerTimeTicker();
        tickerNow = ticker?.now;
    } catch {
        // Fallback if rendered outside PrayerTimeTickerContext
    }

    const now = propNow || tickerNow || new Date();
    const safeDate = now instanceof Date && !isNaN(now.getTime()) ? now : new Date();

    const hours = safeDate.getHours();
    const minutes = safeDate.getMinutes();
    const seconds = safeDate.getSeconds();

    // Hand angles in degrees
    const secondAngle = seconds * 6; // 360 / 60 = 6 deg
    const minuteAngle = minutes * 6 + seconds * 0.1; // 6 deg per minute + 0.1 deg per second
    const hourAngle = (hours % 12) * 30 + minutes * 0.5; // 30 deg per hour + 0.5 deg per minute

    // Precalculate ticks (Center = 250, 250)
    const ticks = useMemo(() => {
        return Array.from({ length: 60 }).map((_, i) => {
            const isHour = i % 5 === 0;
            const angle = i * 6;
            const rad = (angle * Math.PI) / 180;
            const r1 = isHour ? 194 : 204;
            const r2 = 214;
            const x1 = 250 + r1 * Math.sin(rad);
            const y1 = 250 - r1 * Math.cos(rad);
            const x2 = 250 + r2 * Math.sin(rad);
            const y2 = 250 - r2 * Math.cos(rad);

            return {
                id: i,
                isHour,
                x1,
                y1,
                x2,
                y2,
                stroke: isHour ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                strokeOpacity: isHour ? 1 : 0.45,
                strokeWidth: isHour ? 4.5 : 1.8,
            };
        });
    }, []);

    // Precalculate number positions (Center = 250, 250, r = 166)
    const numberPositions = useMemo(() => {
        return NUMBERS.map(({ num, angle }) => {
            const rad = (angle * Math.PI) / 180;
            const r = 166;
            const x = 250 + r * Math.sin(rad);
            const y = 250 - r * Math.cos(rad);
            return { num, x, y };
        });
    }, []);

    return (
        <div 
            className="w-full h-full flex items-center justify-center select-none overflow-hidden relative"
            style={{
                background: 'radial-gradient(circle at center, var(--color-bg-secondary) 0%, var(--color-bg-primary) 75%, #000000 100%)'
            }}
        >
            {/* Subtle Theme Accent Aura */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[75%] h-[75%] rounded-full bg-[var(--color-accent)]/10 blur-[100px] pointer-events-none" />

            {/* Clock Face Container - 95% height (~1026px on 1080p canvas, 2x previous TV size) */}
            <div 
                className="relative z-10 flex items-center justify-center"
                style={{
                    height: isSmall ? '94%' : '95%',
                    maxHeight: isSmall ? '94%' : '95%',
                    maxWidth: isSmall ? '94%' : '95%',
                    width: 'auto',
                    aspectRatio: '1 / 1',
                }}
            >
                <svg
                    viewBox="0 0 500 500"
                    width="100%"
                    height="100%"
                    style={{ overflow: 'visible' }}
                >
                    <defs>
                        <radialGradient id="bigAnalogDialFace" cx="50%" cy="45%" r="55%">
                            <stop offset="0%" stopColor="var(--color-bg-secondary)" />
                            <stop offset="100%" stopColor="var(--color-bg-primary)" />
                        </radialGradient>
                    </defs>

                    {/* Layer 1: Outer Theme Accent Bezel */}
                    <circle cx="250" cy="250" r="246" fill="var(--color-accent)" />
                    <circle cx="250" cy="250" r="238" fill="var(--color-bg-primary)" />
                    <circle cx="250" cy="250" r="232" fill="var(--color-accent-hover)" />
                    <circle cx="250" cy="250" r="228" fill="var(--color-accent)" />
                    <circle cx="250" cy="250" r="225" fill="var(--color-bg-secondary)" />

                    {/* Layer 2: Dial Face */}
                    <circle cx="250" cy="250" r="222" fill="url(#bigAnalogDialFace)" stroke="var(--color-border)" strokeWidth="2" />

                    {/* Layer 3: Inner Arabesque Motif (Subtle Luxury Watermark) */}
                    <g opacity="0.14" stroke="var(--color-accent)" strokeWidth="1.5" fill="none">
                        <rect x="170" y="170" width="160" height="160" rx="8" transform="rotate(0 250 250)" />
                        <rect x="170" y="170" width="160" height="160" rx="8" transform="rotate(45 250 250)" />
                        <circle cx="250" cy="250" r="105" />
                        <circle cx="250" cy="250" r="145" />
                    </g>

                    {/* Layer 4: 60 Ticks */}
                    {ticks.map(tick => (
                        <line
                            key={tick.id}
                            x1={tick.x1}
                            y1={tick.y1}
                            x2={tick.x2}
                            y2={tick.y2}
                            stroke={tick.stroke}
                            strokeOpacity={tick.strokeOpacity}
                            strokeWidth={tick.strokeWidth}
                            strokeLinecap="round"
                        />
                    ))}

                    {/* Layer 5: Numbers (1 - 12) */}
                    {numberPositions.map(({ num, x, y }) => (
                        <text
                            key={num}
                            x={x}
                            y={y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="var(--color-text-primary)"
                            fontSize="36"
                            fontWeight="800"
                            fontFamily="system-ui, -apple-system, sans-serif"
                        >
                            {num}
                        </text>
                    ))}

                    {/* Layer 6: Mosque Dome Emblem in Upper Dial */}
                    <g transform="translate(250, 142) scale(0.9)">
                        <path
                            d="M 0 -24 C -9 -17, -15 -6, -15 7 L 15 7 C 15 -6, 9 -17, 0 -24 Z"
                            fill="var(--color-accent)"
                            opacity="0.8"
                        />
                        <circle cx="0" cy="-28" r="3" fill="var(--color-text-primary)" />
                    </g>

                    {/* Layer 7: Hour Hand */}
                    <g transform={`rotate(${hourAngle} 250 250)`}>
                        <polygon
                            points="243,265 257,265 254,130 250,110 246,130"
                            fill="var(--color-accent)"
                        />
                        <polygon
                            points="250,260 254,260 252,135 250,115"
                            fill="var(--color-text-primary)"
                            opacity="0.85"
                        />
                    </g>

                    {/* Layer 8: Minute Hand */}
                    <g transform={`rotate(${minuteAngle} 250 250)`}>
                        <polygon
                            points="244,275 256,275 253,65 250,45 247,65"
                            fill="var(--color-text-primary)"
                        />
                        <polygon
                            points="250,270 253,270 252,70 250,50"
                            fill="var(--color-accent)"
                            opacity="0.85"
                        />
                    </g>

                    {/* Layer 9: Second Hand (Sport Red Needle) */}
                    <g transform={`rotate(${secondAngle} 250 250)`}>
                        <circle cx="250" cy="285" r="7" fill="#EF4444" />
                        <line
                            x1="250"
                            y1="295"
                            x2="250"
                            y2="35"
                            stroke="#EF4444"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                        <polygon
                            points="246,45 254,45 250,25"
                            fill="#EF4444"
                        />
                    </g>

                    {/* Layer 10: Center Hub Nut */}
                    <circle cx="250" cy="250" r="14" fill="var(--color-accent)" stroke="var(--color-text-primary)" strokeWidth="2" />
                    <circle cx="250" cy="250" r="7" fill="#EF4444" />
                </svg>
            </div>
        </div>
    );
});

BigAnalogClock.displayName = 'BigAnalogClock';

export default BigAnalogClock;
