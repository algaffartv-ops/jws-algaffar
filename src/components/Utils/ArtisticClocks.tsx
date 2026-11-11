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

export type ClockStyle = 'classic' | 'golden' | 'glass' | 'wood' | 'neon';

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
        case 'classic': default: return <ClassicClock now={now} variant={variant} />;
    }
});

ArtisticClock.displayName = 'ArtisticClock';
NeonClock.displayName = 'NeonClock';
ClassicClock.displayName = 'ClassicClock';
GoldenClock.displayName = 'GoldenClock';
GlassClock.displayName = 'GlassClock';
WoodClock.displayName = 'WoodClock';
