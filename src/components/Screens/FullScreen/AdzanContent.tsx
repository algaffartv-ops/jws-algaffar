/**
 * Adzan Content Component - Mosque Horizon Theme (Multi-Theme Support)
 */

import { useMemo, useRef } from 'react';
import { Volume2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../../../contexts/AppStateContext';
import { DEFAULT_ADZAN_HADITHS, PrayerId } from '../../../types/appState';
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import { MosqueSilhouette as SharedMosqueSilhouette } from './shared/MosqueSilhouette';

interface AdzanContentProps {
    countdown: number;
    prayerName: string;
    prayerTime: Date | null | undefined;
    formatCountdown: (sec: number) => string;
}

// ==================== THEME DEFINITIONS ====================

interface AdzanTheme {
    shell: FullscreenTheme;
    horizon: string;
    glow: string;
    accent: string;
    textColor: string;
    tagline: string;
    particles: string;
    silhouette: string;
    desc: string;
}

const ADZAN_THEMES: Record<string, AdzanTheme> = {
    subuh: {
        shell: { gradient: 'bg-[#020617]', blurColors: ['bg-cyan-500/10'], accentColor: 'cyan' },
        horizon: 'bg-[radial-gradient(circle_at_bottom,#7dd3fc_-20%,#38bdf8_20%,#1e40af_60%,#020617_100%)]',
        glow: 'rgba(56, 189, 248, 0.25)',
        accent: 'from-cyan-100 via-cyan-300 to-blue-400',
        textColor: 'text-cyan-300',
        tagline: 'text-cyan-300/80',
        particles: 'bg-cyan-100/40',
        silhouette: 'fill-[#020617]',
        desc: 'Fajar Menyingsing, Saatnya Bersujud'
    },
    dzuhur: {
        shell: { gradient: 'bg-[#0f172a]', blurColors: ['bg-amber-500/10'], accentColor: 'amber' },
        horizon: 'bg-[radial-gradient(circle_at_bottom,#fef08a_-30%,#eab308_20%,#3b82f6_60%,#0f172a_100%)]',
        glow: 'rgba(234, 179, 8, 0.25)',
        accent: 'from-amber-100 via-yellow-300 to-amber-500',
        textColor: 'text-amber-300',
        tagline: 'text-amber-200/80',
        particles: 'bg-white/40',
        silhouette: 'fill-[#0f172a]',
        desc: 'Cahaya Terang, Hati Tenang Dalam Shalat'
    },
    ashar: {
        shell: { gradient: 'bg-[#0f172a]', blurColors: ['bg-orange-500/10'], accentColor: 'orange' },
        horizon: 'bg-[radial-gradient(circle_at_bottom,#fdba74_-20%,#f97316_20%,#1e3a8a_60%,#0f172a_100%)]',
        glow: 'rgba(249, 115, 22, 0.25)',
        accent: 'from-orange-100 via-orange-300 to-rose-500',
        textColor: 'text-orange-300',
        tagline: 'text-orange-200/80',
        particles: 'bg-orange-100/40',
        silhouette: 'fill-[#0f172a]',
        desc: 'Sore Berkah, Langkah Menuju Kemenangan'
    },
    maghrib: {
        shell: { gradient: 'bg-[#020617]', blurColors: ['bg-rose-500/10', 'bg-emerald-800/10'], accentColor: 'amber' },
        horizon: 'bg-[radial-gradient(circle_at_bottom,#fbbf24_-20%,#ef4444_20%,#14532d_60%,#020617_100%)]',
        glow: 'rgba(251, 191, 36, 0.25)',
        accent: 'from-amber-100 via-amber-300 to-orange-400',
        textColor: 'text-amber-300',
        tagline: 'text-amber-300/80',
        particles: 'bg-amber-100/40',
        silhouette: 'fill-[#020617]',
        desc: 'Tenggelam Mentari, Terbitlah Kedamaian Hati'
    },
    isya: {
        shell: { gradient: 'bg-black', blurColors: ['bg-indigo-500/10', 'bg-blue-900/10'], accentColor: 'indigo' },
        horizon: 'bg-[radial-gradient(circle_at_bottom,#1e293b_-20%,#111827_20%,#020617_60%,#000000_100%)]',
        glow: 'rgba(129, 140, 248, 0.25)',
        accent: 'from-indigo-100 via-indigo-300 to-blue-400',
        textColor: 'text-indigo-300',
        tagline: 'text-indigo-200/60',
        particles: 'bg-indigo-100/60',
        silhouette: 'fill-black',
        desc: 'Malam Menjemput, Mengadu Di Depan Sang Pencipta'
    }
};

const MosqueSilhouette = ({ color }: { color: string }) => (
    <div className="absolute inset-x-0 bottom-0 flex justify-center items-end opacity-20 pointer-events-none select-none z-0 blur-[2px]">
        <SharedMosqueSilhouette
            variant="detailed"
            className={`w-[70vw] h-auto drop-shadow-[0_-5px_20px_rgba(0,0,0,0.3)] ${color}`}
        />
    </div>
);

const AdzanContent = ({ countdown, prayerName, formatCountdown }: AdzanContentProps) => {
    const { settings } = useSettings();

    const themeToPrayerId = (key: string): PrayerId => {
        switch (key) {
            case 'subuh': return 'fajr';
            case 'dzuhur': return 'dhuhr';
            case 'ashar': return 'asr';
            case 'maghrib': return 'maghrib';
            case 'isya': return 'isha';
            default: return 'maghrib';
        }
    };

    // 1. Detect Theme Key based on prayerName
    const themeKey = useMemo(() => {
        const name = (prayerName || '').toLowerCase();
        if (name.includes('subuh') || name.includes('fajr')) return 'subuh';
        if (name.includes('dzuhur') || name.includes('dhuhr')) return 'dzuhur';
        if (name.includes('ashar') || name.includes('asr')) return 'ashar';
        if (name.includes('maghrib')) return 'maghrib';
        if (name.includes('isya') || name.includes('isha')) return 'isya';
        return 'isya'; // Fallback to current prayer theme
    }, [prayerName]);

    const theme = ADZAN_THEMES[themeKey];

    // Ensure resolved prayer label is never empty
    const resolvedPrayerName = useMemo(() => {
        if (prayerName && prayerName.trim()) return prayerName.trim();
        switch (themeKey) {
            case 'subuh': return 'Subuh';
            case 'dzuhur': return 'Dzuhur';
            case 'ashar': return 'Ashar';
            case 'maghrib': return 'Maghrib';
            case 'isya': return 'Isya';
            default: return 'Sholat';
        }
    }, [prayerName, themeKey]);

    // 1.1 Get dynamic text from settings
    const prayerId = themeToPrayerId(themeKey);
    const prayerSettings = settings.prayerSettings[prayerId];
    const displayTagline = prayerSettings?.adzanTagline || 'Panggilan Suci';
    const muadzinName = (prayerSettings?.muadzinName || prayerSettings?.muadzin || '').trim();
    const showMuadzinCard = Boolean(muadzinName && !prayerSettings?.isAdzan);

    // Filter active adzan hadiths (fallback to defaults if undefined)
    const activeHadiths = useMemo(
        () => (settings.adzanHadiths ?? DEFAULT_ADZAN_HADITHS).filter((h) => h.enabled !== false && h.translation.trim().length > 0),
        [settings.adzanHadiths]
    );

    // Track initial countdown so slide rotation always starts at index 0 and advances every 15s
    const startCountdownRef = useRef<number>(countdown);
    if (countdown > startCountdownRef.current) {
        startCountdownRef.current = countdown;
    }
    const totalDuration = Math.max(startCountdownRef.current, (prayerSettings?.adzanDuration || 0) * 60);
    const hadithIndex = useMemo(() => {
        if (activeHadiths.length === 0) return 0;
        const elapsed = totalDuration > 0 ? Math.max(0, totalDuration - countdown) : 0;
        return Math.floor(elapsed / 15) % activeHadiths.length;
    }, [countdown, totalDuration, activeHadiths.length]);
    const currentHadith = activeHadiths[hadithIndex];

    // 2. Memoize random particles per theme so they are not regenerated on every countdown tick
    const particles = useMemo(() => {
        const count = themeKey === 'isya' ? 40 : 20;
        const sizeMax = themeKey === 'isya' ? 3 : 5;
        const durationSpan = themeKey === 'isya' ? 4 : 8;
        return Array.from({ length: count }, (_, i) => ({
            id: i,
            width: `${Math.random() * sizeMax + 1}px`,
            height: `${Math.random() * sizeMax + 1}px`,
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${Math.random() * durationSpan + 4}s`
        }));
    }, [themeKey]);

    return (
        <FullscreenShell
            theme={theme.shell}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel="DURASI ADZAN"
            countdownIcon={Volume2}
            countdownVariant="bottom-right"
        >
            {/* Horizon Background */}
            <div className={`absolute inset-0 z-0 ${theme.horizon} opacity-80`} />
            
            {/* Particles */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                {particles.map((p) => (
                    <div 
                        key={p.id}
                        className={`absolute ${theme.particles} rounded-full blur-[1.5px] animate-pulse`}
                        style={{
                            width: p.width,
                            height: p.height,
                            top: p.top,
                            left: p.left,
                            animationDelay: p.animationDelay,
                            animationDuration: p.animationDuration
                        }}
                    />
                ))}
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center w-full h-full px-6 max-w-7xl mx-auto animate-fade-in">
                {/* Tagline */}
                <div className="flex items-center justify-center gap-4 mb-6">
                    <div className="h-[2px] w-12 md:w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                    <span className={`text-2xl md:text-3xl font-extrabold ${theme.tagline} tracking-[0.4em] uppercase text-center`}>
                        {displayTagline}
                    </span>
                    <div className="h-[2px] w-12 md:w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                </div>

                {/* Main Heading: ADZAN [SHOLAT] */}
                <div className="relative my-4 flex flex-col items-center justify-center">
                    {/* Natural feathered radial glow without harsh borders */}
                    <div 
                        className="absolute -inset-16 rounded-full pointer-events-none opacity-40 animate-pulse"
                        style={{
                            background: `radial-gradient(ellipse at center, ${theme.glow} 0%, transparent 70%)`
                        }}
                    />

                    <h1 
                        className="relative z-10 text-7xl md:text-8xl lg:text-9xl font-black tracking-tight uppercase flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-center"
                        style={{ textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}
                    >
                        <span className="text-white">
                            ADZAN
                        </span>
                        <span className={`bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent ${theme.textColor}`}>
                            {resolvedPrayerName}
                        </span>
                    </h1>
                </div>

                {/* Rotating Hadith Slide (every 15 seconds, matching IqomahContent) */}
                <div className="w-full max-w-6xl mt-8 min-h-[140px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                        {currentHadith && (
                            <motion.div
                                key={currentHadith.id || hadithIndex}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -12 }}
                                transition={{ duration: 0.5 }}
                                className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl px-8 py-6 shadow-2xl space-y-3 text-center"
                            >
                                <p className="text-3xl md:text-4xl lg:text-5xl text-white/90 font-medium leading-snug">
                                    {currentHadith.translation}
                                </p>
                                {currentHadith.source.trim() && (
                                    <p className={`text-lg md:text-[1.3125rem] font-bold uppercase tracking-widest bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent`}>
                                        — {currentHadith.source}
                                    </p>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Bottom-Left Muadzin Info (transparent card, bordered icon; shown when muadzinName is filled & manual adzan) */}
            {showMuadzinCard && (
                <div className="absolute bottom-8 left-8 z-20 flex items-center gap-6 max-w-[calc(100%-24rem)] bg-transparent animate-fade-in">
                    <div className="p-4 rounded-2xl border-2 border-white/25 bg-transparent shrink-0">
                        <User className={`w-14 h-14 ${theme.textColor} drop-shadow-[0_4px_16px_rgba(0,0,0,0.75)]`} />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0" style={{ textShadow: '0 4px 20px rgba(0,0,0,0.75)' }}>
                        <span className={`text-2xl font-extrabold uppercase tracking-[0.25em] ${theme.tagline}`}>
                            MUADZIN
                        </span>
                        <span className="text-5xl md:text-6xl font-black text-white tracking-tight leading-tight truncate">
                            {muadzinName}
                        </span>
                    </div>
                </div>
            )}

            <MosqueSilhouette color={theme.silhouette} />

            <style>{`
                @keyframes fade-in {
                    0% { opacity: 0; transform: translateY(20px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 1.2s ease-out forwards;
                }
            `}</style>
        </FullscreenShell>
    );
};

export default AdzanContent;
