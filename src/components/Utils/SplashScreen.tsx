import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FALLBACK_APP_VERSION, getCurrentAppVersion } from '../../utils/otaUpdater';

interface SplashScreenProps {
    onFinish: () => void;
    onStartExit?: () => void;
    duration?: number;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, onStartExit, duration = 10000 }) => {
    const [isVisible, setIsVisible] = useState(true);
    const [appVersion, setAppVersion] = useState(FALLBACK_APP_VERSION);

    // Versi dinamis: dibaca dari runtime Tauri (fallback ke package.json)
    useEffect(() => {
        let cancelled = false;
        getCurrentAppVersion()
            .then((v) => {
                if (!cancelled && v) setAppVersion(v);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, []);

    const onFinishRef = useRef(onFinish);
    onFinishRef.current = onFinish;

    const onStartExitRef = useRef(onStartExit);
    onStartExitRef.current = onStartExit;

    useEffect(() => {
        const timer = setTimeout(() => {
            onStartExitRef.current?.();
            setIsVisible(false);
            const finishTimer = setTimeout(() => {
                onFinishRef.current();
            }, 800);
            return () => clearTimeout(finishTimer);
        }, duration);

        return () => {
            clearTimeout(timer);
        };
    }, [duration]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={false}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 1.03 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="fixed inset-0 z-[100000] bg-[#030807] text-white flex flex-col justify-between items-center py-8 md:py-12 px-6 overflow-hidden select-none"
                    style={{ willChange: 'opacity, transform' }}
                >
                    {/* =========================================================================
                        1. AMBIENT LUXURY ISLAMIC BACKDROP (Deep Emerald, Obsidian & Gold)
                    ========================================================================= */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                        {/* Radial Deep Atmosphere */}
                        <div
                            className="absolute inset-0"
                            style={{
                                background: 'radial-gradient(ellipse 90% 65% at 50% 40%, #0a211c 0%, #051411 40%, #020706 80%, #010403 100%)',
                            }}
                        />

                        {/* Warm Golden Core Aura */}
                        <motion.div
                            animate={{
                                opacity: [0.2, 0.35, 0.2],
                                scale: [0.95, 1.08, 0.95],
                            }}
                            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vw] h-[70vw] max-w-[700px] max-h-[700px] bg-gradient-to-tr from-amber-600/15 via-yellow-500/10 to-emerald-500/10 blur-[120px] rounded-full pointer-events-none"
                        />

                        {/* Top & Bottom Accent Fog */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-48 bg-emerald-500/10 blur-[100px] rounded-full" />
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60vw] h-40 bg-amber-500/10 blur-[90px] rounded-full" />

                        {/* Subtle Islamic Geometric Arabesque Tile Pattern */}
                        <div
                            className="absolute inset-0 opacity-[0.05]"
                            style={{
                                backgroundImage: `radial-gradient(circle at center, #e6ca65 1px, transparent 1px), radial-gradient(circle at center, #2dd4bf 0.5px, transparent 0.5px)`,
                                backgroundSize: '40px 40px, 20px 20px',
                                backgroundPosition: '0 0, 20px 20px',
                            }}
                        />

                        {/* Decorative Islamic Corner Filigree */}
                        <svg className="absolute top-4 left-4 w-16 h-16 text-amber-400/20" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M5,5 L45,5 M5,5 L5,45 M5,5 L25,25 M5,25 Q25,25 25,5 M15,15 Q35,35 35,5 M5,35 Q35,35 15,15" />
                        </svg>
                        <svg className="absolute top-4 right-4 w-16 h-16 text-amber-400/20 -scale-x-100" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M5,5 L45,5 M5,5 L5,45 M5,5 L25,25 M5,25 Q25,25 25,5 M15,15 Q35,35 35,5 M5,35 Q35,35 15,15" />
                        </svg>
                        <svg className="absolute bottom-4 left-4 w-16 h-16 text-amber-400/20 -scale-y-100" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M5,5 L45,5 M5,5 L5,45 M5,5 L25,25 M5,25 Q25,25 25,5 M15,15 Q35,35 35,5 M5,35 Q35,35 15,15" />
                        </svg>
                        <svg className="absolute bottom-4 right-4 w-16 h-16 text-amber-400/20 -scale-x-100 -scale-y-100" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M5,5 L45,5 M5,5 L5,45 M5,5 L25,25 M5,25 Q25,25 25,5 M15,15 Q35,35 35,5 M5,35 Q35,35 15,15" />
                        </svg>
                    </div>

                    {/* =========================================================================
                        2. TOP SECTION: Bismillah Calligraphy & Sacred Islamic Badge
                    ========================================================================= */}
                    <motion.div
                        initial={{ opacity: 0, y: -15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.0, delay: 0.15 }}
                        className="relative z-10 flex flex-col items-center gap-2 pt-2"
                    >
                        {/* Elegant Bismillah Calligraphy Typography */}
                        <div
                            dir="rtl"
                            lang="ar"
                            className="text-2xl sm:text-[1.8rem] md:text-4xl font-bold tracking-normal leading-[2.1] py-2 px-4 text-amber-200 drop-shadow-[0_2px_12px_rgba(234,179,8,0.35)]"
                            style={{ fontFamily: "'Traditional Arabic', 'Amiri', 'Scheherazade New', 'Lateef', serif" }}
                        >
                            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                        </div>
                    </motion.div>

                    {/* =========================================================================
                        3. CENTERPIECE: Royal Islamic Arch Medallion + Logo + Typography
                    ========================================================================= */}
                    <div className="relative z-10 flex flex-col items-center justify-center my-auto w-full max-w-4xl text-center">
                        {/* Islamic Octagram / Architectural Medallion */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.85, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                            className="relative mb-6 sm:mb-8"
                        >
                            {/* Halo Glow */}
                            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500/25 to-emerald-400/20 blur-3xl scale-125 pointer-events-none" />

                            {/* Rotating Geometric Islamic 8-Point Star Outline */}
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                                className="absolute -inset-4 sm:-inset-5 rounded-3xl border border-amber-400/25 pointer-events-none"
                                style={{ transformOrigin: 'center' }}
                            />
                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                                className="absolute -inset-4 sm:-inset-5 rounded-3xl border border-emerald-400/20 rotate-45 pointer-events-none"
                                style={{ transformOrigin: 'center' }}
                            />

                            {/* Outer Royal Gold Ring */}
                            <div className="relative w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 rounded-full p-2.5 bg-gradient-to-b from-[#e5c07b]/40 via-[#132c25]/80 to-[#996515]/40 backdrop-blur-xl border border-amber-300/30 shadow-[0_0_60px_rgba(212,175,55,0.3)] flex items-center justify-center">
                                {/* Inner Glass Container */}
                                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#061814] via-[#030c0a] to-[#010605] border border-amber-400/20 flex items-center justify-center p-3 overflow-hidden shadow-inner relative group">
                                    {/* Shimmer Light across logo */}
                                    <motion.div
                                        animate={{ x: ['-100%', '200%'] }}
                                        transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }}
                                        className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 pointer-events-none"
                                    />
                                    <img
                                        src="/alGaffar.png"
                                        alt="alGaffar Logo"
                                        className="w-full h-full rounded-full object-cover filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] brightness-105"
                                        onError={(e) => {
                                            (e.currentTarget as HTMLElement).style.display = 'none';
                                        }}
                                    />
                                </div>
                            </div>
                        </motion.div>

                        {/* Grand Islamic Title & Typography */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 1.0, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                            className="flex flex-col items-center gap-1.5 px-4"
                        >
                            {/* Brand Name */}
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-[0.22em] font-serif text-transparent bg-clip-text bg-gradient-to-b from-[#fff6d6] via-[#f3df9b] to-[#b89547] drop-shadow-[0_4px_20px_rgba(212,175,55,0.35)] leading-tight">
                                alGaffar
                            </h1>

                            {/* Luxurious Ornamental Divider (Gold Filigree Star) */}
                            <motion.div
                                initial={{ scaleX: 0, opacity: 0 }}
                                animate={{ scaleX: 1, opacity: 1 }}
                                transition={{ duration: 1.1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                                className="flex items-center gap-3 my-2"
                            >
                                <div className="h-[1px] w-16 sm:w-28 md:w-36 bg-gradient-to-r from-transparent via-amber-400/60 to-amber-300" />
                                <span className="text-amber-300 text-sm drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]">۞</span>
                                <div className="h-[1px] w-16 sm:w-28 md:w-36 bg-gradient-to-l from-transparent via-amber-400/60 to-amber-300" />
                            </motion.div>

                            {/* Tagline */}
                            <p className="text-lg sm:text-[1.3125rem] md:text-2xl font-medium tracking-[0.25em] uppercase text-emerald-200/90 font-sans">
                                Sistem Informasi & Jadwal Waktu Sholat
                            </p>

                            {/* Versi Aplikasi (dinamis - diperbesar 2.5x) */}
                            <span
                                data-testid="splash-version"
                                className="mt-3 text-[1.875rem] sm:text-[2.1875rem] font-semibold tracking-[0.2em] text-emerald-200/75 font-sans leading-none"
                            >
                                v{appVersion.replace(/^v/i, '')}
                            </span>
                        </motion.div>
                    </div>

                    {/* =========================================================================
                        4. BOTTOM-CENTER PERMANENT CREDIT
                    ========================================================================= */}
                    <motion.div
                        data-testid="splash-credit"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.9, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-10 flex items-center justify-center gap-3 pb-1 text-center"
                    >
                        <span className="h-[1px] w-8 sm:w-12 bg-gradient-to-r from-transparent to-amber-300/40" />
                        <span className="text-sm sm:text-base md:text-lg font-medium tracking-[0.18em] text-amber-200/75 drop-shadow-[0_2px_10px_rgba(212,175,55,0.25)] font-sans">
                            by @roesch-alGaffar
                        </span>
                        <span className="h-[1px] w-8 sm:w-12 bg-gradient-to-l from-transparent to-amber-300/40" />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SplashScreen;
