import { format } from 'date-fns';
import { memo } from 'react';

interface ClockStyleProps {
    now: Date;
    variant?: 'header' | 'main';
}

/**
 * Neon Glow Clock Style (Futuristic Orbitron Sci-Fi Display)
 */
const NeonClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hours = format(now, 'HH');
    const minutes = format(now, 'mm');
    const seconds = format(now, 'ss');

    const containerClass = variant === 'main'
        ? "text-center"
        : "bg-black/45 px-7 py-2.5 mt-2 rounded-3xl border-2 border-[var(--color-accent)]/35 backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)]";

    return (
        <div className={containerClass}>
            <div className={`flex items-baseline gap-2 font-clock-neon tracking-wider ${variant === 'main' ? 'text-[8.5rem]' : 'text-[138px]'} font-extrabold text-white leading-[0.88]`}>
                <span className="drop-shadow-[0_0_20px_var(--color-accent)]">{hours}</span>
                <span className="animate-pulse text-[var(--color-accent)] opacity-70">:</span>
                <span className="drop-shadow-[0_0_20px_var(--color-accent)]">{minutes}</span>
                <span className={`text-[var(--color-accent)] ${variant === 'main' ? 'text-5xl ml-4' : 'text-[64px] ml-5'} opacity-85 drop-shadow-[0_0_12px_var(--color-accent)]`}>
                    {seconds}
                </span>
            </div>
        </div>
    );
});

/**
 * Classic Clock Style (Geometric Poppins — Clean & Balanced)
 */
const ClassicClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const timeFull = format(now, 'HH:mm:ss');
    const parts = timeFull.split(':');
    const hhmm = `${parts[0]}:${parts[1]}`;
    const ss = parts[2];

    if (variant === 'main') {
        return (
            <div className="flex flex-col items-center justify-center">
                <div className="text-[10rem] font-black font-clock-classic leading-none tracking-tight text-[var(--color-accent)] drop-shadow-lg">
                    {hhmm}
                </div>
                <div className="px-8 py-3 bg-[var(--color-accent)] text-white rounded-full text-3xl font-bold tracking-[0.2em] mt-4 uppercase font-clock-classic shadow-lg">
                    {ss} DETIK
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[var(--color-accent)] px-10 pt-3 pb-2 rounded-b-[4.5rem] shadow-[0_25px_50px_rgba(0,0,0,0.4)] animate-slide-down border-x border-b border-white/20 flex items-center gap-6 relative overflow-hidden group">
            {/* Subtle background gloss */}
            <div className="absolute top-0 left-0 w-full h-1/2 bg-white/10 -skew-y-3 transform -translate-y-full group-hover:translate-y-0 transition-transform duration-700"></div>

            <div className="text-[172px] leading-[0.88] font-black font-clock-classic tracking-tight text-[var(--color-accent-content)] drop-shadow-[0_4px_4px_rgba(0,0,0,0.2)]">
                {hhmm}
            </div>

            <div className="flex flex-col items-center justify-center">
                <div className="text-[7rem] leading-[0.88] font-extrabold text-[var(--color-accent-content)] font-clock-classic drop-shadow-lg">
                    {ss}
                </div>
            </div>
        </div>
    );
});

/**
 * Golden Royal Clock Style (Cinzel Regal Serif — Mewah & Islami)
 */
const GoldenClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="flex flex-col items-center">
                <div className="flex items-baseline gap-4 font-clock-golden tracking-wide">
                    <span className="text-[11rem] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF3B0] via-[#FDB931] to-[#C9971C] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">{hh}</span>
                    <span className="text-8xl text-[#FDB931] opacity-70 animate-pulse">:</span>
                    <span className="text-[11rem] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF3B0] via-[#FDB931] to-[#C9971C] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">{mm}</span>
                    <span className="text-5xl font-bold text-[#FDB931]/85 ml-4">{ss}</span>
                </div>
                <div className="h-1 w-56 bg-gradient-to-r from-transparent via-[#FDB931] to-transparent mt-[-16px] shadow-[0_0_15px_#FDB931]"></div>
            </div>
        );
    }

    return (
        <div className="flex items-center bg-gradient-to-br from-[#2D2411] to-[#1A150A] px-9 py-2.5 rounded-full border-2 border-[#D4AF37]/55 shadow-[0_10px_30px_rgba(0,0,0,0.6)] mt-3 font-clock-golden">
            <div className="flex items-baseline gap-2 tracking-wide">
                <span className="text-[132px] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-[0.88]">{hh}</span>
                <span className="text-5xl text-[#FDB931]/60">:</span>
                <span className="text-[132px] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-[0.88]">{mm}</span>
            </div>
            <div className="ml-6 flex items-center justify-center">
                <span className="text-7xl font-bold text-[#FDB931] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] leading-[0.88]">{ss}</span>
            </div>
        </div>
    );
});

/**
 * Glassmorphic Arctic Style (Space Grotesk — Bersih & Futuristik)
 */
const GlassClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    const cardClass = "bg-white/5 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.37)]";

    if (variant === 'main') {
        return (
            <div className={`p-10 rounded-[4rem] ${cardClass} flex flex-col items-center font-clock-glass`}>
                <div className="flex items-center gap-6">
                    <span className="text-[11rem] font-bold tracking-tight text-white/95">{hh}</span>
                    <div className="flex flex-col gap-3">
                        <div className="w-4 h-4 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_15px_#22d3ee]"></div>
                        <div className="w-4 h-4 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_15px_#22d3ee]"></div>
                    </div>
                    <span className="text-[11rem] font-bold tracking-tight text-white/95">{mm}</span>
                </div>
                <div className="mt-4 px-12 py-3 rounded-full bg-cyan-500/20 border border-cyan-400/30">
                    <span className="text-4xl font-bold text-cyan-300 tracking-[0.28em]">{ss} SEC</span>
                </div>
            </div>
        );
    }

    return (
        <div className={`flex items-center gap-1 p-1.5 mt-2 rounded-[2.8rem] ${cardClass} font-clock-glass`}>
            <div className="flex gap-1">
                <div className="bg-white/10 px-5 py-2 rounded-l-[2.4rem] flex items-center">
                    <span className="text-[128px] font-bold tracking-tight text-white leading-[0.88]">{hh}</span>
                </div>
                <div className="bg-white/10 px-5 py-2 rounded-r-[2.4rem] flex items-center border-l border-white/5">
                    <span className="text-[128px] font-bold tracking-tight text-white leading-[0.88]">{mm}</span>
                </div>
            </div>
            <div className="mx-5 flex items-center justify-center">
                <div className="text-[94px] font-bold text-cyan-200 leading-[0.88]">{ss}</div>
            </div>
        </div>
    );
});

/**
 * Vintage Wood Style (Playfair Display Classical Serif — Hangat & Klasik)
 */
const WoodClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-[#3D2B1F] p-8 rounded-[3rem] border-8 border-[#2A1D15] shadow-2xl flex flex-col items-center font-clock-wood">
                <div className="flex gap-4 italic">
                    <div className="bg-[#4D3627] px-7 py-5 rounded-2xl shadow-inner border border-white/5">
                        <span className="text-[10rem] font-bold text-[#E6CCB2] leading-none">{hh}</span>
                    </div>
                    <div className="bg-[#4D3627] px-7 py-5 rounded-2xl shadow-inner border border-white/5">
                        <span className="text-[10rem] font-bold text-[#E6CCB2] leading-none">{mm}</span>
                    </div>
                </div>
                <div className="mt-6 text-6xl font-bold text-[#C89F7B] drop-shadow-[0_2px_2px_rgba(0,0,0,0.4)]">
                    {ss}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gradient-to-br from-[#4D3627] to-[#2A1D15] px-10 pt-1 pb-8 rounded-b-[4.5rem] rounded-t-none border-x-2 border-b-2 border-t-0 border-[#6B4F3B] shadow-2xl font-clock-wood">
            <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                    <span className="text-[148px] font-bold text-[#E6CCB2] leading-[0.86] -mt-3 drop-shadow-[4px_4px_0px_#1A120B]">{hh}:{mm}</span>
                </div>
                <div className="w-1 h-24 bg-[#D2B48C]/15 rounded-full mx-2"></div>
                <div className="flex items-center">
                    <span className="text-[94px] font-bold italic text-[#C89F7B] leading-[0.88] -mt-1 drop-shadow-[2px_2px_0px_rgba(0,0,0,0.45)]">{ss}</span>
                </div>
            </div>
        </div>
    );
});

/**
 * True Hardware Seven-Segment LED SVG Renderer (100% Offline, Crisp at 1080p/4K)
 */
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
    '11,5 49,5 42,13 18,13',         // a (top)
    '51,7 55,11 55,46 50,49 45,44 45,15', // b (top-right)
    '50,51 55,54 55,89 51,93 45,85 45,56', // c (bottom-right)
    '18,87 42,87 49,95 11,95',       // d (bottom)
    '10,51 15,56 15,85 9,93 5,89 5,54', // e (bottom-left)
    '9,7 15,15 15,44 10,49 5,46 5,11',  // f (top-left)
    '12,50 17,45 43,45 48,50 43,55 17,55', // g (middle)
];

const SevenSegmentDigit = memo(({ digit, height, color = '#ff2a2a', ghostColor = 'rgba(255, 42, 42, 0.11)' }: {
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
});
SevenSegmentDigit.displayName = 'SevenSegmentDigit';

const SevenSegmentColon = memo(({ height, color = '#ff2a2a' }: { height: number; color?: string }) => {
    const width = Math.round(height * 0.22);
    return (
        <svg width={width} height={height} viewBox="0 0 22 100" className="overflow-visible shrink-0 animate-pulse">
            <circle cx="12" cy="31" r="5.5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
            <circle cx="9" cy="69" r="5.5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        </svg>
    );
});
SevenSegmentColon.displayName = 'SevenSegmentColon';

/**
 * Retro Seven-Segment LED Style (Authentic Hardware Jam Digital Masjid)
 */
const SegmentedClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-[#08090d] px-12 py-10 rounded-[3rem] border-4 border-[#1f293d] shadow-[inset_0_4px_25px_rgba(0,0,0,0.95),0_20px_50px_rgba(0,0,0,0.75)] flex flex-col items-center">
                <div className="flex items-center gap-3">
                    <SevenSegmentDigit digit={hh[0]} height={150} />
                    <SevenSegmentDigit digit={hh[1]} height={150} />
                    <SevenSegmentColon height={150} />
                    <SevenSegmentDigit digit={mm[0]} height={150} />
                    <SevenSegmentDigit digit={mm[1]} height={150} />
                </div>
                <div className="mt-7 px-8 py-3 bg-[#180505] border-2 border-red-600/45 rounded-2xl flex items-center gap-4 shadow-inner">
                    <span className="text-xs font-clock-neon font-bold text-red-400/80 uppercase tracking-[0.25em]">DETIK</span>
                    <div className="flex items-center gap-1.5">
                        <SevenSegmentDigit digit={ss[0]} height={42} color="#ff4747" />
                        <SevenSegmentDigit digit={ss[1]} height={42} color="#ff4747" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#08090d] px-8 py-5 rounded-3xl border-2 border-[#232f46] shadow-[inset_0_3px_14px_rgba(0,0,0,0.95),0_14px_28px_rgba(0,0,0,0.65)] flex items-center gap-4">
            <div className="flex items-center gap-2">
                <SevenSegmentDigit digit={hh[0]} height={122} />
                <SevenSegmentDigit digit={hh[1]} height={122} />
                <SevenSegmentColon height={122} />
                <SevenSegmentDigit digit={mm[0]} height={122} />
                <SevenSegmentDigit digit={mm[1]} height={122} />
            </div>
            <div className="h-20 w-0.5 bg-red-950/80 mx-1"></div>
            <div className="flex flex-col items-center justify-center gap-2">
                <span className="text-[11px] font-clock-neon font-bold text-red-500/75 tracking-[0.25em] uppercase leading-none">SEC</span>
                <div className="flex items-center gap-1.5">
                    <SevenSegmentDigit digit={ss[0]} height={64} color="#ff3b3b" />
                    <SevenSegmentDigit digit={ss[1]} height={64} color="#ff3b3b" />
                </div>
            </div>
        </div>
    );
});

/**
 * Emerald Nabawi Style (El Messiri Islamic-Modern — Nuansa Hijau Kubah Madinah)
 */
const EmeraldClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-gradient-to-b from-[#064e3b] via-[#033b29] to-[#022218] p-10 rounded-[4rem] border-2 border-[#10b981]/40 shadow-[0_25px_60px_rgba(0,0,0,0.7)] flex flex-col items-center relative overflow-hidden font-clock-emerald">
                <div className="flex items-baseline gap-4">
                    <span className="text-[11.5rem] font-bold text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">{hh}</span>
                    <span className="text-8xl text-[#34d399] opacity-80 animate-pulse font-light leading-none">:</span>
                    <span className="text-[11.5rem] font-bold text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">{mm}</span>
                </div>
                <div className="mt-6 px-9 py-3 bg-[#022c22]/90 border border-[#10b981]/50 rounded-full flex items-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                    <span className="text-3xl font-bold text-[#6ee7b7] tracking-[0.25em]">{ss} DETIK</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gradient-to-r from-[#022c22] via-[#064e3b] to-[#022c22] px-10 pt-5 pb-1 rounded-b-[4.5rem] border-x-2 border-b-2 border-t-0 border-[#10b981]/50 shadow-[0_20px_40px_rgba(2,44,34,0.6)] flex items-center gap-6 relative overflow-hidden font-clock-emerald">
            <div className="flex items-baseline gap-2">
                <span className="text-[156px] font-bold text-[#ecfdf5] leading-[0.82] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">{hh}</span>
                <span className="text-6xl text-[#34d399] opacity-80 animate-pulse leading-[0.82]">:</span>
                <span className="text-[156px] font-bold text-[#ecfdf5] leading-[0.82] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">{mm}</span>
            </div>
            <div className="flex items-center justify-center">
                <span className="text-[96px] font-bold text-[#34d399] leading-[0.82] drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]">{ss}</span>
            </div>
        </div>
    );
});

/**
 * OLED Ultra Contrast Style (JetBrains Mono — Kontras Tinggi Hitam-Putih-Amber, Tajam Maksimal)
 */
const MonochromeClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-black p-10 rounded-[3.5rem] border-2 border-neutral-700 shadow-2xl flex flex-col items-center font-clock-mono">
                <div className="flex items-center gap-4">
                    <span className="text-[10.5rem] font-extrabold text-white tracking-tight leading-none">{hh}</span>
                    <span className="text-8xl font-extrabold text-neutral-400 animate-pulse leading-none">:</span>
                    <span className="text-[10.5rem] font-extrabold text-white tracking-tight leading-none">{mm}</span>
                </div>
                <div className="mt-6 px-10 py-3 bg-[#f59e0b] text-black rounded-2xl shadow-lg">
                    <span className="text-4xl font-extrabold tracking-[0.22em] uppercase">{ss} DETIK</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-black px-8 py-3 rounded-2xl border-2 border-neutral-700 shadow-[0_15px_30px_rgba(0,0,0,0.9)] flex items-center gap-5 font-clock-mono">
            <div className="flex items-baseline gap-2">
                <span className="text-[148px] font-extrabold text-white tracking-tight leading-none">{hh}</span>
                <span className="text-6xl font-extrabold text-neutral-400 animate-pulse leading-none">:</span>
                <span className="text-[148px] font-extrabold text-white tracking-tight leading-none">{mm}</span>
            </div>
            <div className="w-1 h-20 bg-neutral-800 rounded-full mx-1"></div>
            <div className="bg-[#f59e0b] text-black px-4 py-2 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-[68px] font-extrabold leading-none tracking-tight">{ss}</span>
            </div>
        </div>
    );
});

export type ClockStyle = 'classic' | 'golden' | 'glass' | 'wood' | 'neon' | 'segmented' | 'emerald' | 'monochrome';

export const ArtisticClock = memo(({ now, style, variant = 'header' }: {
    now: Date,
    style: ClockStyle | string,
    variant?: 'header' | 'main'
}) => {
    switch (style) {
        case 'golden': return <GoldenClock now={now} variant={variant} />;
        case 'glass': return <GlassClock now={now} variant={variant} />;
        case 'wood': return <WoodClock now={now} variant={variant} />;
        case 'neon': return <NeonClock now={now} variant={variant} />;
        case 'segmented': return <SegmentedClock now={now} variant={variant} />;
        case 'emerald': return <EmeraldClock now={now} variant={variant} />;
        case 'monochrome': return <MonochromeClock now={now} variant={variant} />;
        case 'classic': default: return <ClassicClock now={now} variant={variant} />;
    }
});

ArtisticClock.displayName = 'ArtisticClock';
NeonClock.displayName = 'NeonClock';
ClassicClock.displayName = 'ClassicClock';
GoldenClock.displayName = 'GoldenClock';
GlassClock.displayName = 'GlassClock';
WoodClock.displayName = 'WoodClock';
SegmentedClock.displayName = 'SegmentedClock';
EmeraldClock.displayName = 'EmeraldClock';
MonochromeClock.displayName = 'MonochromeClock';
