/**
 * Iqomah Content Component
 * Redesigned for a Premium UI/UX experience.
 */

import { useMemo } from 'react';
import { OctagonX, Timer } from 'lucide-react';
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import { motion, AnimatePresence } from 'framer-motion';

interface IqomahContentProps {
    countdown: number;
    prayerName: string;
    formatCountdown: (sec: number) => string;
    totalDuration: number;
}

interface IqomahThemeConfig {
    shell: FullscreenTheme;
    glow: string;
    accent: string;
}

const IQOMAH_THEMES: Record<string, IqomahThemeConfig> = {
    subuh: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#083344] to-[#164e63]', blurColors: ['bg-cyan-500/20', 'bg-blue-600/10'], accentColor: 'cyan' },
        glow: 'rgba(34,211,238,0.3)',
        accent: 'from-cyan-400 to-blue-400'
    },
    dzuhur: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#422006] to-[#713f12]', blurColors: ['bg-amber-500/20', 'bg-yellow-600/10'], accentColor: 'amber' },
        glow: 'rgba(245,158,11,0.3)',
        accent: 'from-amber-400 to-yellow-400'
    },
    ashar: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#431407] to-[#7c2d12]', blurColors: ['bg-orange-500/20', 'bg-rose-600/10'], accentColor: 'orange' },
        glow: 'rgba(249,115,22,0.3)',
        accent: 'from-orange-400 to-rose-400'
    },
    maghrib: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#4c0519] to-[#881337]', blurColors: ['bg-rose-500/20', 'bg-purple-600/10'], accentColor: 'rose' },
        glow: 'rgba(244,63,94,0.3)',
        accent: 'from-rose-400 to-pink-400'
    },
    isya: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#1e1b4b] to-[#312e81]', blurColors: ['bg-indigo-500/20', 'bg-blue-600/10'], accentColor: 'indigo' },
        glow: 'rgba(99,102,241,0.3)',
        accent: 'from-indigo-400 to-blue-400'
    }
};

const IqomahContent = ({ countdown, prayerName, formatCountdown, totalDuration }: IqomahContentProps) => {
    // 1. Detect Theme Key based on prayerName
    const themeKey = useMemo(() => {
        const name = prayerName.toLowerCase();
        if (name.includes('subuh') || name.includes('fajr')) return 'subuh';
        if (name.includes('dzuhur') || name.includes('dhuhr')) return 'dzuhur';
        if (name.includes('ashar') || name.includes('asr')) return 'ashar';
        if (name.includes('maghrib')) return 'maghrib';
        if (name.includes('isya') || name.includes('isha')) return 'isya';
        return 'isya'; // Default to a dark theme
    }, [prayerName]);

    const theme = IQOMAH_THEMES[themeKey];

    // Calculate progress percentage (0 to 100)
    const progress = totalDuration > 0 ? (countdown / totalDuration) * 100 : 0;

    // Warning logic: less than or equal to 120 seconds (2 minutes)
    const showWarning = countdown <= 120;

    return (
        <FullscreenShell theme={theme.shell}>
            <div className="relative z-10 text-center w-full max-w-7xl px-8 flex flex-col items-center">
                {/* Header Label */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="flex items-center justify-center gap-3 mb-4"
                >
                    <div className={`h-[2px] w-12 bg-gradient-to-r from-transparent to-${theme.shell.accentColor}-400/50`} />
                    <span className={`text-4xl md:text-5xl text-${theme.shell.accentColor}-400 font-bold tracking-[0.4em] uppercase opacity-80 flex items-center gap-3`}>
                        <Timer className="w-6 h-6" /> Menunggu
                    </span>
                    <div className={`h-[2px] w-12 bg-gradient-to-l from-transparent to-${theme.shell.accentColor}-400/50`} />
                </motion.div>

                {/* Main Title */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, duration: 1 }}
                    className="mb-6"
                >
                    <h1 className="text-7xl md:text-9xl font-black text-white tracking-tighter drop-shadow-2xl flex flex-wrap justify-center items-center gap-x-6 uppercase">
                        IQOMAH <span className={`bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent`}>{prayerName}</span>
                    </h1>
                </motion.div>

                {/* Massive Countdown Timer */}
                <div className="relative group perspective-1000 mb-4">
                    {/* Glass Circle Backdrop */}
                    <div className="absolute inset-0 bg-white/5 rounded-full blur-3xl scale-110 opacity-30 group-hover:opacity-50 transition-opacity duration-1000" />

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={showWarning ? {
                            opacity: [1, 0.85, 1],
                            scale: [1, 1.05, 1], // GPU-composited pulsing
                        } : {
                            opacity: 1,
                            scale: 1,
                        }}
                        transition={showWarning ? {
                            scale: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                            opacity: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                        } : {
                            duration: 0.5
                        }}
                        style={{ textShadow: `0 0 30px ${theme.glow}` }}
                        className="relative flex items-center justify-center font-black leading-none tabular-nums tracking-tighter text-white"
                    >
                        {/* THE MASSIVE TIMER WITH SPACING */}
                        <div className="text-[20rem] md:text-[26rem] flex items-center">
                            <span>{formatCountdown(countdown).split(':')[0]}</span>
                            <span className="mx-8 md:mx-16 opacity-80">:</span>
                            <span>{formatCountdown(countdown).split(':')[1]}</span>
                        </div>
                    </motion.div>
                </div>

                {/* Premium Progress Bar */}
                <div className="w-full max-w-8xl relative mt-2 group">
                    {/* The Bar */}
                    <div className="h-8 w-full bg-white/5 rounded-full overflow-hidden backdrop-blur-xl border border-white/10 p-[2px] shadow-2xl">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className={`h-full rounded-full relative overflow-hidden bg-gradient-to-r ${theme.accent}`}
                        >
                            <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                        </motion.div>
                    </div>

                    {/* Decorative Dots Underneath */}
                    <div className="flex justify-center mt-10 gap-6">
                        {[0, 1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className={`w-3 h-3 rounded-full transition-all duration-1000 ${i < Math.ceil((progress / 100) * 5)
                                    ? `bg-${theme.shell.accentColor}-400 shadow-[0_0_15px_${theme.glow}] scale-125`
                                    : 'bg-white/10'
                                    }`}
                                style={{ transitionDelay: `${i * 100}ms` }}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Warning Section Layout - Redesigned to be floating and elegant */}
            <AnimatePresence>
                {showWarning && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 50, scale: 0.9 }}
                        transition={{ type: "spring", stiffness: 100 }}
                        className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-8xl px-4 z-50"
                    >
                        <div className="bg-red-950/40 backdrop-blur-3xl border border-red-500/40 rounded-[40px] p-4 flex items-center gap-10 shadow-[0_20px_50px_rgba(220,38,38,0.2)]">
                            <div className="relative">
                                <div className="absolute inset-0 bg-red-500 blur-2xl opacity-20 animate-pulse" />
                                <OctagonX className="w-20 h-20 text-red-500 relative z-10 animate-pulse" strokeWidth={2} />
                            </div>

                            <div className="flex-1 text-center">
                                <p className="text-5xl text-red-200/90 font-medium leading-relaxed">
                                    Iqomah segera tiba... <span className="text-white font-black underline underline-offset-8 decoration-red-500">HARAP TIDAK MEMULAI SHOLAT SUNNAT</span>.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <style>{`
                @keyframes shimmer {
                    0% { background-position: -200% 0; }
                    100% { background-position: 200% 0; }
                }
                .animate-shimmer {
                    animation: shimmer 3s infinite linear;
                }
                .perspective-1000 {
                    perspective: 1000px;
                }
            `}</style>
        </FullscreenShell>
    );
};

export default IqomahContent;


