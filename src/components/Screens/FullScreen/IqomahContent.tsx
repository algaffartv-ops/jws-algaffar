/**
 * Iqomah Content Component
 * Redesigned for a Premium UI/UX experience.
 */

import { useMemo } from 'react';
import { OctagonX, Timer } from 'lucide-react';
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import FlipCountdown from '../Shared/FlipCountdown';
import { motion, AnimatePresence } from 'framer-motion';
import { DEFAULT_IQOMAH_HADITHS, IqomahHadithItem } from '../../../types/appState';

interface IqomahContentProps {
    countdown: number;
    prayerName: string;
    formatCountdown: (sec: number) => string;
    totalDuration: number;
    hadiths?: IqomahHadithItem[];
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
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#7c2d12] to-[#b45309]', blurColors: ['bg-amber-500/20', 'bg-red-700/15'], accentColor: 'amber' },
        glow: 'rgba(245,158,11,0.3)',
        accent: 'from-amber-300 to-orange-500'
    },
    isya: {
        shell: { gradient: 'bg-gradient-to-br from-[#020617] via-[#1e1b4b] to-[#312e81]', blurColors: ['bg-indigo-500/20', 'bg-blue-600/10'], accentColor: 'indigo' },
        glow: 'rgba(99,102,241,0.3)',
        accent: 'from-indigo-400 to-blue-400'
    }
};

const IqomahContent = ({ countdown, prayerName, formatCountdown, totalDuration, hadiths }: IqomahContentProps) => {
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

    // Warning logic: less than or equal to 120 seconds (2 minutes)
    const showWarning = countdown <= 120;

    // Filter active custom hadiths (fallback to defaults if undefined)
    const activeHadiths = useMemo(
        () => (hadiths ?? DEFAULT_IQOMAH_HADITHS).filter((h) => h.enabled !== false && h.translation.trim().length > 0),
        [hadiths]
    );

    // Rotate hadith every 15 seconds while warning is not active
    const hadithIndex = useMemo(() => {
        if (activeHadiths.length === 0) return 0;
        const elapsed = totalDuration > 0 ? Math.max(0, totalDuration - countdown) : 0;
        return Math.floor(elapsed / 15) % activeHadiths.length;
    }, [countdown, totalDuration, activeHadiths.length]);
    const currentHadith = activeHadiths[hadithIndex];

    const formattedTime = formatCountdown(countdown);

    return (
        <FullscreenShell theme={theme.shell}>
            <div className="relative z-10 text-center w-full h-full max-w-[1800px] px-8 pt-36 md:pt-40 pb-6 flex flex-col items-center justify-start">
                {/* Header Label */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="flex items-center justify-center gap-3 mb-2"
                >
                    <div className={`h-[2px] w-12 bg-gradient-to-r from-transparent to-${theme.shell.accentColor}-400/50`} />
                    <span className={`text-4xl md:text-5xl text-${theme.shell.accentColor}-400 font-black tracking-[0.4em] uppercase opacity-90 flex items-center gap-3`}>
                        <Timer className="w-6 h-6" /> Menunggu
                    </span>
                    <div className={`h-[2px] w-12 bg-gradient-to-l from-transparent to-${theme.shell.accentColor}-400/50`} />
                </motion.div>

                {/* Main Title */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, duration: 1 }}
                    className="mb-3"
                >
                    <h1
                        className="text-7xl md:text-8xl font-black text-white tracking-tighter drop-shadow-2xl flex flex-wrap justify-center items-center gap-x-6 uppercase leading-none"
                        style={{ fontWeight: 950 }}
                    >
                        <span style={{ WebkitTextStroke: '2px rgba(255,255,255,0.92)', paintOrder: 'stroke fill' }}>
                            IQOMAH
                        </span>
                        <span
                            className={`bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent font-black`}
                            style={{ filter: 'drop-shadow(0 0 1px currentColor)' }}
                        >
                            {prayerName}
                        </span>
                    </h1>
                </motion.div>

                {/* Massive Split-Flap (Flip-Flop) Mechanical Countdown Timer */}
                <div className="relative group perspective-1000 my-1">
                    {/* Ambient Radial Glow Backdrop */}
                    <div
                        className="absolute -inset-12 rounded-full blur-3xl opacity-35 pointer-events-none transition-opacity duration-700"
                        style={{
                            background: showWarning
                                ? 'radial-gradient(ellipse at center, rgba(239,68,68,0.45) 0%, transparent 70%)'
                                : `radial-gradient(ellipse at center, ${theme.glow} 0%, transparent 70%)`,
                        }}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={showWarning ? {
                            opacity: [1, 0.92, 1],
                            scale: [1, 1.02, 1],
                        } : {
                            opacity: 1,
                            scale: 1,
                        }}
                        transition={showWarning ? {
                            scale: { repeat: Infinity, duration: 1.8, ease: "easeInOut" },
                            opacity: { repeat: Infinity, duration: 1.8, ease: "easeInOut" },
                        } : {
                            duration: 0.5
                        }}
                        className="relative z-10"
                    >
                        <FlipCountdown
                            formattedTime={formattedTime}
                            isWarning={showWarning}
                            glowColor={theme.glow}
                        />
                    </motion.div>
                </div>

                {/* Hadith Text Underneath Countdown (hidden when Warning appears at <= 120s) */}
                <div className="w-full max-w-7xl mt-5 min-h-[130px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                        {!showWarning && currentHadith && (
                            <motion.div
                                key={currentHadith.id || hadithIndex}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -12 }}
                                transition={{ duration: 0.5 }}
                                className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl px-8 py-6 shadow-2xl space-y-3"
                            >
                                <p className="text-4xl md:text-5xl text-white font-bold leading-snug drop-shadow-md">
                                    {currentHadith.translation}
                                </p>
                                {currentHadith.source.trim() && (
                                    <p className={`text-lg md:text-[1.3125rem] font-extrabold uppercase tracking-widest bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent`}>
                                        — {currentHadith.source}
                                    </p>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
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


