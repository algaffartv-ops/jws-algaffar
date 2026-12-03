import { format } from 'date-fns';
import { memo } from 'react';
import { ClockStyleProps } from './types';
import { SevenSegmentDigit, SevenSegmentColon } from './SevenSegment';

export const WoodClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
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
                    <span className="text-[148px] font-bold text-[#E6CCB2] leading-[0.86] -mt-3 drop-shadow-[4px_4px_0px_#1A120B]">
                        {hh}:{mm}
                    </span>
                </div>
                <div className="w-1 h-24 bg-[#D2B48C]/15 rounded-full mx-2"></div>
                <div className="flex items-center">
                    <span className="text-[94px] font-bold italic text-[#C89F7B] leading-[0.88] -mt-1 drop-shadow-[2px_2px_0px_rgba(0,0,0,0.45)]">
                        {ss}
                    </span>
                </div>
            </div>
        </div>
    );
});
WoodClock.displayName = 'WoodClock';

export const SegmentedClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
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
                    <span className="text-xs font-clock-neon font-bold text-red-400/80 uppercase tracking-[0.25em]">
                        DETIK
                    </span>
                    <span className="sr-only">{ss}</span>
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
                <span className="text-[11px] font-clock-neon font-bold text-red-500/75 tracking-[0.25em] uppercase leading-none">
                    SEC
                </span>
                <span className="sr-only">{ss}</span>
                <div className="flex items-center gap-1.5">
                    <SevenSegmentDigit digit={ss[0]} height={64} color="#ff3b3b" />
                    <SevenSegmentDigit digit={ss[1]} height={64} color="#ff3b3b" />
                </div>
            </div>
        </div>
    );
});
SegmentedClock.displayName = 'SegmentedClock';

export const EmeraldClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
    const hh = format(now, 'HH');
    const mm = format(now, 'mm');
    const ss = format(now, 'ss');

    if (variant === 'main') {
        return (
            <div className="bg-gradient-to-b from-[#064e3b] via-[#033b29] to-[#022218] p-10 rounded-[4rem] border-2 border-[#10b981]/40 shadow-[0_25px_60px_rgba(0,0,0,0.7)] flex flex-col items-center relative overflow-hidden font-clock-emerald">
                <div className="flex items-baseline gap-4">
                    <span className="text-[11.5rem] font-bold text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
                        {hh}
                    </span>
                    <span className="text-8xl text-[#34d399] opacity-80 animate-pulse font-light leading-none">:</span>
                    <span className="text-[11.5rem] font-bold text-[#ecfdf5] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
                        {mm}
                    </span>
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
                <span className="text-[156px] font-bold text-[#ecfdf5] leading-[0.82] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                    {hh}
                </span>
                <span className="text-6xl text-[#34d399] opacity-80 animate-pulse leading-[0.82]">:</span>
                <span className="text-[156px] font-bold text-[#ecfdf5] leading-[0.82] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                    {mm}
                </span>
            </div>
            <div className="flex items-center justify-center">
                <span className="text-[96px] font-bold text-[#34d399] leading-[0.82] drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]">
                    {ss}
                </span>
            </div>
        </div>
    );
});
EmeraldClock.displayName = 'EmeraldClock';

export const MonochromeClock = memo(({ now, variant = 'header' }: ClockStyleProps) => {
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
MonochromeClock.displayName = 'MonochromeClock';
