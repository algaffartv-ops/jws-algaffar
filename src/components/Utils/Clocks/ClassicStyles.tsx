import { format } from 'date-fns';
import { memo } from 'react';
import { ClockStyleProps } from './types';

export const ClassicClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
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
ClassicClock.displayName = 'ClassicClock';

export const NeonClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hours = format(now, 'HH');
    const minutes = format(now, 'mm');
    const seconds = format(now, 'ss');

    const containerClass =
        variant === 'main'
            ? 'text-center'
            : 'bg-black/45 px-7 py-2.5 mt-2 rounded-3xl border-2 border-[var(--color-accent)]/35 backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)]';

    return (
        <div className={containerClass}>
            <div
                className={`flex items-baseline gap-2 font-clock-neon tracking-wider ${
                    variant === 'main' ? 'text-[8.5rem]' : 'text-[138px]'
                } font-extrabold text-white leading-[0.88]`}
            >
                <span className="drop-shadow-[0_0_20px_var(--color-accent)]">{hours}</span>
                <span className="animate-pulse text-[var(--color-accent)] opacity-70">:</span>
                <span className="drop-shadow-[0_0_20px_var(--color-accent)]">{minutes}</span>
                <span
                    className={`text-[var(--color-accent)] ${
                        variant === 'main' ? 'text-5xl ml-4' : 'text-[64px] ml-5'
                    } opacity-85 drop-shadow-[0_0_12px_var(--color-accent)]`}
                >
                    {seconds}
                </span>
            </div>
        </div>
    );
});
NeonClock.displayName = 'NeonClock';

export const GoldenClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="flex flex-col items-center">
                <div className="flex items-baseline gap-4 font-clock-golden tracking-wide">
                    <span className="text-[11rem] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF3B0] via-[#FDB931] to-[#C9971C] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                        {hh}
                    </span>
                    <span className="text-8xl text-[#FDB931] opacity-70 animate-pulse">:</span>
                    <span className="text-[11rem] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF3B0] via-[#FDB931] to-[#C9971C] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                        {mm}
                    </span>
                    <span className="text-5xl font-bold text-[#FDB931]/85 ml-4">{ss}</span>
                </div>
                <div className="h-1 w-56 bg-gradient-to-r from-transparent via-[#FDB931] to-transparent mt-[-16px] shadow-[0_0_15px_#FDB931]"></div>
            </div>
        );
    }

    return (
        <div className="flex items-center bg-gradient-to-br from-[#2D2411] to-[#1A150A] px-9 py-2.5 rounded-full border-2 border-[#D4AF37]/55 shadow-[0_10px_30px_rgba(0,0,0,0.6)] mt-3 font-clock-golden">
            <div className="flex items-baseline gap-2 tracking-wide">
                <span className="text-[132px] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-[0.88]">
                    {hh}
                </span>
                <span className="text-5xl text-[#FDB931]/60">:</span>
                <span className="text-[132px] font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C3] to-[#D4AF37] leading-[0.88]">
                    {mm}
                </span>
            </div>
            <div className="ml-6 flex items-center justify-center">
                <span className="text-7xl font-bold text-[#FDB931] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] leading-[0.88]">
                    {ss}
                </span>
            </div>
        </div>
    );
});
GoldenClock.displayName = 'GoldenClock';

export const GlassClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');
    const cardClass = 'bg-white/5 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.37)]';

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
GlassClock.displayName = 'GlassClock';
