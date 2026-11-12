/**
 * DoaAdzanContent Component
 * Screen Do'a Setelah Adzan with smooth bottom-to-top slide transition.
 * Supports custom uploaded image from Media Umum or majestic built-in Arabic text + meaning.
 */

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Volume2, BookOpen } from 'lucide-react';
import { useSettings } from '../../../contexts/AppStateContext';

interface DoaAdzanContentProps {
    countdown: number;
    formatCountdown: (sec: number) => string;
}

const DoaAdzanContent: React.FC<DoaAdzanContentProps> = ({ countdown, formatCountdown }) => {
    const { settings } = useSettings();
    const uploadedImage = settings.media?.doaAdzanImage;

    // Floating particles for rich Islamic background atmosphere
    const particles = useMemo(() => {
        return Array.from({ length: 24 }, (_, i) => ({
            id: i,
            width: `${Math.random() * 4 + 2}px`,
            height: `${Math.random() * 4 + 2}px`,
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${Math.random() * 6 + 4}s`
        }));
    }, []);

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ opacity: 0, y: '-10%' }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 z-30 overflow-hidden bg-slate-950 flex flex-col justify-between"
        >
            {/* If user uploaded an image in Media Umum */}
            {uploadedImage ? (
                <div className="absolute inset-0 overflow-hidden">
                    <img
                        src={uploadedImage}
                        alt="Doa Setelah Adzan"
                        className="absolute inset-0 w-full h-full animate-ken-burns"
                        style={{
                            objectFit: (settings.scaleMode === 'stretch' ? 'fill' : settings.scaleMode || 'contain') as any,
                        }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />
                </div>
            ) : (
                /* Built-in Majestic Typography & Islamic Artwork */
                <>
                    {/* Background Gradients & Glow */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/40 via-slate-950 to-black z-0 pointer-events-none" />
                    <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[50vh] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />

                    {/* Ambient Particles */}
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                        {particles.map((p) => (
                            <div
                                key={p.id}
                                className="absolute bg-emerald-300/30 rounded-full blur-[1px] animate-pulse"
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

                    {/* Mosque Silhouette / Dome vector at bottom */}
                    <div className="absolute inset-x-0 bottom-0 flex justify-center items-end opacity-15 pointer-events-none select-none z-0">
                        <svg
                            viewBox="0 0 1000 240"
                            className="w-[85vw] h-auto fill-emerald-400"
                            preserveAspectRatio="xMidYMax meet"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path d="M400,240 C400,130 600,130 600,240 Z" />
                            <path d="M220,240 C220,160 380,160 380,240 Z" />
                            <path d="M620,240 C620,160 780,160 780,240 Z" />
                            <rect x="180" y="70" width="22" height="170" />
                            <polygon points="191,20 180,70 202,70" />
                            <rect x="798" y="70" width="22" height="170" />
                            <polygon points="809,20 798,70 820,70" />
                        </svg>
                    </div>

                    {/* Central Content */}
                    <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-10 max-w-7xl mx-auto w-full text-center py-6">
                        {/* Header Badge */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2, duration: 0.6 }}
                            className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm md:text-base font-bold tracking-[0.25em] uppercase mb-6 shadow-lg shadow-emerald-950/40"
                        >
                            <BookOpen className="w-5 h-5 text-emerald-400" />
                            <span>DO'A SETELAH ADZAN</span>
                        </motion.div>

                        {/* Arabic Text */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35, duration: 0.7 }}
                            className="my-3 max-w-6xl"
                        >
                            <p
                                dir="rtl"
                                lang="ar"
                                className="text-3xl md:text-5xl lg:text-6xl font-bold text-amber-200/95 leading-[1.8] md:leading-[1.9] tracking-wide drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]"
                                style={{ fontFamily: "'Traditional Arabic', 'Amiri', 'Scheherazade New', 'Lateef', serif" }}
                            >
                                اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ
                            </p>
                        </motion.div>

                        {/* Subtle Divider */}
                        <div className="w-48 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent my-4" />

                        {/* Indonesian Translation & Transliteration */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.7 }}
                            className="max-w-4xl space-y-3 px-4"
                        >
                            <p className="text-base md:text-lg lg:text-xl text-emerald-100/75 italic font-light tracking-wide leading-relaxed">
                                "Allāhumma rabba hāżihid-da'watit-tāmmati, waṣ-ṣalātil-qā'imah, āti muḥammadanil-wasīlata wal-faḍīlah, wab'aṡhu maqāmam maḥmūdanil-lażī wa'adtah."
                            </p>
                            <p className="text-lg md:text-2xl text-white font-medium leading-relaxed drop-shadow-md">
                                "Ya Allah, Tuhan Pemilik seruan yang sempurna ini dan sholat yang akan didirikan, berikanlah kepada Nabi Muhammad wasilah dan keutamaan, serta tempatkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan."
                            </p>
                            <p className="text-xs md:text-sm text-emerald-400/70 font-semibold uppercase tracking-widest pt-1">
                                — HR. Bukhari
                            </p>
                        </motion.div>
                    </div>
                </>
            )}

            {/* Bottom Floating Bar / Countdown Pill */}
            <div className="relative z-20 flex items-center justify-between px-8 py-5 pointer-events-none">
                <div className="flex items-center gap-2 text-white/60 text-xs md:text-sm tracking-wider uppercase font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>Menuju Waktu Menunggu Iqomah</span>
                </div>

                <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-black/60 border border-emerald-500/30 backdrop-blur-md shadow-2xl">
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-200">
                        Sisa Waktu
                    </span>
                    <span className="text-xl md:text-2xl font-black tabular-nums text-white tracking-wider">
                        {formatCountdown(countdown)}
                    </span>
                </div>
            </div>
        </motion.div>
    );
};

export default DoaAdzanContent;
