import { format } from 'date-fns';
import { memo } from 'react';

interface ClockStyleProps {
    now: Date;
    variant?: 'header' | 'main';
}

/**
 * Neon Glow Clock Style
 */
const NeonClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hours = format(now, 'HH');
    const minutes = format(now, 'mm');
    const seconds = format(now, 'ss');

    const containerClass = variant === 'main'
        ? "text-center"
        : "bg-black/40 px-4 py-0 mt-2 mb-4 rounded-3xl border-2 border-[var(--color-accent)]/30 backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)]";

    return (
        <div className={containerClass}>
            <div className={`flex items-baseline gap-2 ${variant === 'main' ? 'text-[10rem]' : 'text-[180px]'} font-black text-white leading-none`}>
                <span className="drop-shadow-[0_0_20px_var(--color-accent)] font-poppins">{hours}</span>
                <span className="animate-pulse text-[var(--color-accent)] opacity-50">:</span>
                <span className="drop-shadow-[0_0_20px_var(--color-accent)] font-poppins">{minutes}</span>
                <span className={`text-[var(--color-accent)] font-mono ${variant === 'main' ? 'text-6xl ml-4' : 'text-[80px] ml-6'} italic opacity-80 drop-shadow-[0_0_10px_var(--color-accent)]`}>
                    {seconds}
                </span>
            </div>
        </div>
    );
});

/**
 * Classic Clock Style (Original Design Restored & Optimized)
 */
const ClassicClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const timeFull = format(now, 'HH:mm:ss');
    const parts = timeFull.split(':');
    const hhmm = `${parts[0]}:${parts[1]}`;
    const ss = parts[2];

    if (variant === 'main') {
        return (
            <div className="flex flex-col items-center justify-center">
                <div className="text-[10rem] font-black font-poppins leading-none tracking-tighter text-[var(--color-accent)] drop-shadow-lg">
                    {hhmm}
                </div>
                <div className="px-8 py-3 bg-[var(--color-accent)] text-white rounded-full text-3xl font-bold tracking-[0.2em] mt-4 uppercase font-poppins shadow-lg">
                    {ss} DETIK
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[var(--color-accent)] pl-10 pr-10 py-2 rounded-b-[4.5rem] shadow-[0_25px_50px_rgba(0,0,0,0.4)] animate-slide-down border-x border-b border-white/20 flex items-center gap-6 relative overflow-hidden group">
            {/* Subtle background gloss */}
            <div className="absolute top-0 left-0 w-full h-1/2 bg-white/10 -skew-y-3 transform -translate-y-full group-hover:translate-y-0 transition-transform duration-700"></div>

            <div className="text-[180px] leading-none font-black font-poppins tracking-tighter text-[var(--color-accent-content)] drop-shadow-[0_4px_4px_rgba(0,0,0,0.2)]">
                {hhmm}
            </div>

            <div className="flex flex-col items-center justify-center">
                <div className="text-[7.5rem] leading-none font-black text-[var(--color-accent-content)] font-mono drop-shadow-lg">
                    {ss}
                </div>
            </div>
        </div>
    );
});

/**
 * Golden Royal Clock Style (Mewah & Islami)
 */
const GoldenClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="flex flex-col items-center">
                <div className="flex items-baseline gap-4 font-outfit">
                    <span className="text-[12rem] font-bold text-transparent bg-clip-text bg-gradient-to-b from-[#FFD700] via-[#FDB931] to-[#D4AF37] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">{hh}</span>
                    <span className="text-8xl text-[#FDB931] opacity-70 animate-pulse">:</span>
                    <span className="text-[12rem] font-bold text-transparent bg-clip-text bg-gradient-to-b from-[#FFD700] via-[#FDB931] to-[#D4AF37] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">{mm}</span>
                    <span className="text-5xl font-black text-[#FDB931]/80 ml-4 italic">{ss}</span>
                </div>
                <div className="h-1 w-48 bg-gradient-to-r from-transparent via-[#FDB931] to-transparent mt-[-20px] shadow-[0_0_15px_#FDB931]"></div>
            </div>
        );
    }

    return (
        <div className="flex items-center bg-gradient-to-br from-[#2D2411] to-[#1A150A] pl-8 pr-8 py-3 rounded-full border-2 border-[#D4AF37]/50 shadow-[0_10px_30px_rgba(0,0,0,0.6)] mt-8">
            <div className="flex items-baseline gap-2">
                <span className="text-[140px] font-bold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-none font-outfit">{hh}</span>
                <span className="text-5xl text-[#FDB931]/50">:</span>
                <span className="text-[140px] font-bold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-none font-outfit">{mm}</span>
            </div>
            <div className="ml-6 flex items-center justify-center">
                <span className="text-8xl font-black text-[#FDB931] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] leading-none">{ss}</span>
            </div>
        </div>
    );
});

/**
 * Glassmorphic Arctic Style (Bersih & Futuristik)
 */
const GlassClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    const cardClass = "bg-white/5 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.37)]";

    if (variant === 'main') {
        return (
            <div className={`p-10 rounded-[4rem] ${cardClass} flex flex-col items-center`}>
                <div className="flex items-center gap-6">
                    <span className="text-[11rem] font-black text-white/90 font-poppins">{hh}</span>
                    <div className="flex flex-col gap-3">
                        <div className="w-4 h-4 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_15px_#22d3ee]"></div>
                        <div className="w-4 h-4 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_15px_#22d3ee]"></div>
                    </div>
                    <span className="text-[11rem] font-black text-white/90 font-poppins">{mm}</span>
                </div>
                <div className="mt-4 px-12 py-3 rounded-full bg-cyan-500/20 border border-cyan-400/30">
                    <span className="text-4xl font-mono font-bold text-cyan-300 tracking-[0.3em]">{ss} SEC</span>
                </div>
            </div>
        );
    }

    return (
        <div className={`flex items-center gap-1 p-2 rounded-[3.5rem] ${cardClass}`}>
            <div className="flex gap-1">
                <div className="bg-white/10 px-6 py-4 rounded-l-[3.1rem] flex items-center">
                    <span className="text-[140px] font-extrabold text-white leading-none font-poppins">{hh}</span>
                </div>
                <div className="bg-white/10 px-6 py-4 rounded-r-[3.1rem] flex items-center border-l border-white/5">
                    <span className="text-[140px] font-extrabold text-white leading-none font-poppins">{mm}</span>
                </div>
            </div>
            <div className="mx-6 flex items-center justify-center">
                <div className="text-[110px] font-black text-cyan-200 font-mono leading-none">{ss}</div>
            </div>
        </div>
    );
});

/**
 * Vintage Wood Style (Hangat & Klasik)
 */
const WoodClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-[#3D2B1F] p-8 rounded-[3rem] border-8 border-[#2A1D15] shadow-2xl flex flex-col items-center">
                <div className="flex gap-4 font-serif italic">
                    <div className="bg-[#4D3627] p-6 rounded-2xl shadow-inner border border-white/5">
                        <span className="text-[10rem] font-bold text-[#D2B48C]">{hh}</span>
                    </div>
                    <div className="bg-[#4D3627] p-6 rounded-2xl shadow-inner border border-white/5">
                        <span className="text-[10rem] font-bold text-[#D2B48C]">{mm}</span>
                    </div>
                </div>
                <div className="mt-6 text-6xl font-mono text-[#A0522D] drop-shadow-[0_2px_2px_rgba(255,255,255,0.1)]">
                    {ss}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gradient-to-br from-[#4D3627] to-[#2A1D15] px-8 py-3 rounded-[3rem] border-2 border-[#5D4433] shadow-2xl scale-95">
            <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                    <span className="text-[160px] font-black text-[#E6CCB2] leading-none drop-shadow-[4px_4px_0px_#1A120B] font-outfit">{hh}:{mm}</span>
                </div>
                <div className="w-1 h-24 bg-[#D2B48C]/10 rounded-full mx-2"></div>
                <div className="flex items-center">
                    <span className="text-[100px] font-black text-[#A0522D] leading-none drop-shadow-[2px_2px_0px_rgba(255,255,255,0.05)] font-mono">{ss}</span>
                </div>
            </div>
        </div>
    );
});

/**
 * Retro Seven-Segment LED Style (Hardware Jam Digital Masjid)
 */
const SegmentedClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-[#0b0c10] p-10 rounded-[3rem] border-4 border-[#1f293d] shadow-[inset_0_4px_25px_rgba(0,0,0,0.9),0_20px_50px_rgba(0,0,0,0.7)] flex flex-col items-center">
                <div className="flex items-center gap-3 font-mono">
                    <span className="text-[10.5rem] font-black text-[#ff2e2e] tracking-wider drop-shadow-[0_0_25px_rgba(255,46,46,0.85)] leading-none">{hh}</span>
                    <span className="text-[8.5rem] font-black text-[#ff2e2e] animate-pulse drop-shadow-[0_0_25px_rgba(255,46,46,0.85)] leading-none -mt-4">:</span>
                    <span className="text-[10.5rem] font-black text-[#ff2e2e] tracking-wider drop-shadow-[0_0_25px_rgba(255,46,46,0.85)] leading-none">{mm}</span>
                </div>
                <div className="mt-6 px-8 py-3 bg-[#1e0707] border-2 border-red-600/50 rounded-2xl flex items-center gap-3 shadow-inner">
                    <span className="text-xs font-mono font-bold text-red-400/80 uppercase tracking-widest">DETIK</span>
                    <span className="text-4xl font-mono font-black text-[#ff4d4d] tracking-widest drop-shadow-[0_0_12px_rgba(255,77,77,0.9)]">{ss}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#0b0c10] px-7 py-2.5 rounded-2xl border-2 border-[#1f293d] shadow-[inset_0_2px_10px_rgba(0,0,0,0.9),0_12px_24px_rgba(0,0,0,0.6)] flex items-center gap-4">
            <div className="flex items-center font-mono leading-none">
                <span className="text-[150px] font-black text-[#ff2e2e] tracking-wider drop-shadow-[0_0_18px_rgba(255,46,46,0.85)]">{hh}</span>
                <span className="text-[120px] font-black text-[#ff2e2e] animate-pulse drop-shadow-[0_0_18px_rgba(255,46,46,0.85)] mx-1 -mt-2">:</span>
                <span className="text-[150px] font-black text-[#ff2e2e] tracking-wider drop-shadow-[0_0_18px_rgba(255,46,46,0.85)]">{mm}</span>
            </div>
            <div className="h-16 w-0.5 bg-red-950/80 mx-1"></div>
            <div className="flex flex-col items-center justify-center font-mono">
                <span className="text-[11px] font-bold text-red-500/70 tracking-widest uppercase leading-none mb-1">SEC</span>
                <span className="text-[75px] font-black text-[#ff3838] leading-none drop-shadow-[0_0_12px_rgba(255,56,56,0.8)]">{ss}</span>
            </div>
        </div>
    );
});

/**
 * Emerald Nabawi Style (Nuansa Hijau Kubah Madinah yang Teduh & Agung)
 */
const EmeraldClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-gradient-to-b from-[#064e3b] via-[#033b29] to-[#022218] p-10 rounded-[4rem] border-2 border-[#10b981]/40 shadow-[0_25px_60px_rgba(0,0,0,0.7)] flex flex-col items-center relative overflow-hidden">
                <div className="flex items-baseline gap-4 font-poppins">
                    <span className="text-[11rem] font-black text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">{hh}</span>
                    <span className="text-8xl text-[#34d399] opacity-80 animate-pulse font-light leading-none">:</span>
                    <span className="text-[11rem] font-black text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">{mm}</span>
                </div>
                <div className="mt-6 px-9 py-3 bg-[#022c22]/90 border border-[#10b981]/50 rounded-full flex items-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                    <span className="text-3xl font-mono font-bold text-[#6ee7b7] tracking-[0.25em]">{ss} DETIK</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gradient-to-r from-[#022c22] via-[#064e3b] to-[#022c22] px-8 py-2.5 rounded-b-[4rem] border-x-2 border-b-2 border-[#10b981]/50 shadow-[0_20px_40px_rgba(2,44,34,0.6)] flex items-center gap-6 relative overflow-hidden">
            <div className="flex items-baseline gap-2 font-poppins">
                <span className="text-[160px] font-black text-[#ecfdf5] leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">{hh}</span>
                <span className="text-6xl text-[#34d399] opacity-80 animate-pulse leading-none">:</span>
                <span className="text-[160px] font-black text-[#ecfdf5] leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">{mm}</span>
            </div>
            <div className="flex items-center justify-center">
                <span className="text-[100px] font-black text-[#34d399] font-mono leading-none drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]">{ss}</span>
            </div>
        </div>
    );
});

/**
 * OLED Ultra Contrast Style (Kontras Tinggi Hitam-Putih-Amber, Tajam Maksimal)
 */
const MonochromeClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-black p-10 rounded-[3.5rem] border-2 border-neutral-700 shadow-2xl flex flex-col items-center">
                <div className="flex items-center gap-4 font-poppins">
                    <span className="text-[11.5rem] font-black text-white tracking-tighter leading-none">{hh}</span>
                    <span className="text-8xl font-black text-neutral-400 animate-pulse leading-none">:</span>
                    <span className="text-[11.5rem] font-black text-white tracking-tighter leading-none">{mm}</span>
                </div>
                <div className="mt-6 px-10 py-3 bg-[#f59e0b] text-black rounded-2xl shadow-lg">
                    <span className="text-4xl font-black font-mono tracking-[0.25em] uppercase">{ss} DETIK</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-black px-8 py-2 rounded-2xl border-2 border-neutral-700 shadow-[0_15px_30px_rgba(0,0,0,0.9)] flex items-center gap-5">
            <div className="flex items-baseline gap-2 font-poppins">
                <span className="text-[165px] font-black text-white tracking-tighter leading-none">{hh}</span>
                <span className="text-6xl font-black text-neutral-400 animate-pulse leading-none">:</span>
                <span className="text-[165px] font-black text-white tracking-tighter leading-none">{mm}</span>
            </div>
            <div className="w-1 h-20 bg-neutral-800 rounded-full mx-1"></div>
            <div className="bg-[#f59e0b] text-black px-4 py-2 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-[72px] font-black font-mono leading-none tracking-tight">{ss}</span>
            </div>
        </div>
    );
});

/**
 * Big Analog Mosque Clock (SVG Presisi Tinggi)
 * Mirrors BigAnalogClock in alGaffar_tv
 */
const BigAnalogClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const hourAngle = hours * 30 + minutes * 0.5;
    const minuteAngle = minutes * 6 + seconds * 0.1;
    const secondAngle = seconds * 6;
    const size = variant === 'main' ? 320 : 196;

    return (
        <div className={`flex items-center gap-4 ${variant === 'main' ? 'flex-col' : 'flex-row px-4 py-1'}`}>
            <div className="relative flex items-center justify-center rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 200 200"
                    className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                >
                    <defs>
                        <radialGradient id="jwsClockDial" cx="50%" cy="45%" r="55%">
                            <stop offset="0%" stopColor="#1e293b" />
                            <stop offset="100%" stopColor="#090d16" />
                        </radialGradient>
                    </defs>
                    <circle cx="100" cy="100" r="95" fill="url(#jwsClockDial)" stroke="var(--color-accent)" strokeWidth="4" />
                    <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />

                    {Array.from({ length: 60 }).map((_, idx) => {
                        const isMajor = idx % 5 === 0;
                        const angle = (idx * 6 * Math.PI) / 180;
                        const rOuter = 84;
                        const rInner = isMajor ? 72 : 79;
                        const x1 = 100 + rInner * Math.sin(angle);
                        const y1 = 100 - rInner * Math.cos(angle);
                        const x2 = 100 + rOuter * Math.sin(angle);
                        const y2 = 100 - rOuter * Math.cos(angle);
                        return (
                            <line
                                key={idx}
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={isMajor ? 'var(--color-accent)' : 'rgba(255,255,255,0.35)'}
                                strokeWidth={isMajor ? 3 : 1}
                                strokeLinecap="round"
                            />
                        );
                    })}

                    {/* Hour Hand */}
                    <line
                        x1="100"
                        y1="106"
                        x2="100"
                        y2="52"
                        stroke="#ffffff"
                        strokeWidth="6"
                        strokeLinecap="round"
                        transform={`rotate(${hourAngle} 100 100)`}
                    />

                    {/* Minute Hand */}
                    <line
                        x1="100"
                        y1="110"
                        x2="100"
                        y2="32"
                        stroke="#e2e8f0"
                        strokeWidth="4"
                        strokeLinecap="round"
                        transform={`rotate(${minuteAngle} 100 100)`}
                    />

                    {/* Second Hand */}
                    <line
                        x1="100"
                        y1="116"
                        x2="100"
                        y2="24"
                        stroke="var(--color-accent)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        transform={`rotate(${secondAngle} 100 100)`}
                    />
                    <circle cx="100" cy="100" r="6" fill="var(--color-accent)" stroke="#0f172a" strokeWidth="2" />
                </svg>
            </div>
            <div className={`${variant === 'main' ? 'text-center mt-2' : 'flex flex-col justify-center'}`}>
                <span className={`${variant === 'main' ? 'text-5xl' : 'text-5xl'} font-mono font-black text-white tracking-wider drop-shadow`}>
                    {format(now, 'HH:mm')}
                </span>
                <span className="text-xl font-mono font-bold text-[var(--color-accent)] tracking-widest">
                    :{format(now, 'ss')} WIB/LOKAL
                </span>
            </div>
        </div>
    );
});

export type ClockStyle = 'classic' | 'golden' | 'glass' | 'wood' | 'neon' | 'segmented' | 'emerald' | 'monochrome' | 'analog';

export const ArtisticClock = memo(({ now, style, variant = 'header' }: {
    now: Date,
    style: ClockStyle,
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
        case 'analog': return <BigAnalogClock now={now} variant={variant} />;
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
BigAnalogClock.displayName = 'BigAnalogClock';
