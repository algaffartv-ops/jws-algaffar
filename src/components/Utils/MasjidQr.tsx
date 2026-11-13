import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../contexts/AppStateContext';
import { motion } from 'framer-motion';
import { HeartHandshake, BarChart3, Landmark, Smartphone } from 'lucide-react';

interface MasjidQrProps {
    variant?: 'main' | 'fullscreen';
}

interface QrDisplayBoxProps {
    qrLink: string;
    qrLabel: string;
    isInfaq: boolean;
}

export const QrDisplayBox: React.FC<QrDisplayBoxProps> = ({ qrLink, qrLabel, isInfaq }) => {
    const { settings } = useAppState();
    const brandName = settings.brand?.name || 'Masjid Babul Gaffar';
    const rek = settings.onlineFinance?.rekening;
    const an = settings.onlineFinance?.atasNama;

    return (
        <motion.div
            key={qrLink}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-row items-center gap-14 lg:gap-20 bg-slate-950/40 backdrop-blur-3xl p-10 lg:p-14 rounded-[3.5rem] shadow-[0_30px_90px_rgba(0,0,0,0.7)] max-w-[94%] border border-white/10 text-white pointer-events-auto overflow-hidden"
        >
            {/* Ambient Accent Glows blending into background */}
            <div className="absolute -top-32 -left-32 w-96 h-96 bg-[var(--color-accent)]/20 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-500/15 rounded-full blur-[140px] pointer-events-none" />

            {/* Left Column: QR Code Floating Plaque */}
            <div className="relative flex flex-col items-center gap-5 flex-shrink-0 z-10">
                {/* Glowing Halo Aura */}
                <div className="absolute -inset-4 bg-gradient-to-tr from-[var(--color-accent)]/35 to-emerald-400/20 rounded-[3rem] blur-2xl opacity-75 pointer-events-none" />

                {/* Floating QR Plaque */}
                <div className="relative p-7 bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/30 flex items-center justify-center">
                    <QRCode
                        value={qrLink}
                        size={360}
                        viewBox={`0 0 256 256`}
                        style={{ height: "auto", maxWidth: "100%", width: "350px" }}
                        level="H"
                    />
                </div>

                {/* Modern Pill Badge */}
                <div className="flex items-center gap-2.5 px-6 py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/15 text-white shadow-md">
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent)] animate-ping" />
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-white/90">
                        {isInfaq ? 'Scan QRIS / Infaq' : 'Scan Rincian Keuangan'}
                    </span>
                </div>
            </div>

            {/* Right Column: High-Contrast Content */}
            <div className="flex flex-col gap-6 flex-1 z-10 min-w-0">
                {/* Category Pill Badge */}
                <div className="space-y-2">
                    <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[var(--color-accent)]/15 border border-[var(--color-accent)]/30 text-[var(--color-accent)] shadow-sm">
                        {isInfaq ? <HeartHandshake className="w-4 h-4" /> : <BarChart3 className="w-4 h-4" />}
                        <span className="text-xs font-black uppercase tracking-[0.25em]">
                            {isInfaq ? 'Infaq & Sedekah Digital' : 'Transparansi Keuangan'}
                        </span>
                    </div>

                    <h3 className="text-5xl lg:text-6xl font-black uppercase tracking-tight text-white leading-tight drop-shadow-md">
                        {qrLabel}
                    </h3>

                    <p className="text-xl font-bold uppercase tracking-widest text-[var(--color-accent)] opacity-90">
                        {brandName}
                    </p>
                </div>

                {/* Bank Account Pill (if available) */}
                {(rek || an) && (
                    <div className="flex flex-wrap items-center gap-3 py-1">
                        {rek && (
                            <div className="px-5 py-2.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15 text-white flex items-center gap-3 shadow-sm">
                                <Landmark className="w-5 h-5 text-[var(--color-accent)]" />
                                <span className="text-lg font-bold font-mono tracking-wider">{rek}</span>
                            </div>
                        )}
                        {an && (
                            <span className="text-white/70 text-base font-medium">
                                a.n. <strong className="text-white font-bold">{an}</strong>
                            </span>
                        )}
                    </div>
                )}

                {/* Primary Message */}
                <p className="text-2xl lg:text-3xl font-extrabold text-white/95 leading-snug drop-shadow-sm">
                    {isInfaq
                        ? 'Salurkan infaq & sedekah terbaik Anda untuk kemakmuran dan operasional masjid secara mudah dan aman.'
                        : 'Lihat rincian pembukuan kas, penerimaan, dan pengeluaran masjid secara terbuka dan transparan.'}
                </p>

                {/* Scan Instruction Banner */}
                <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/10 text-white/90">
                    <div className="p-2.5 rounded-xl bg-[var(--color-accent)]/20 text-[var(--color-accent)] flex-shrink-0">
                        <Smartphone className="w-6 h-6" />
                    </div>
                    <p className="text-base text-white/85 font-medium leading-relaxed drop-shadow-sm">
                        {isInfaq
                            ? 'Buka aplikasi m-Banking (BCA, Mandiri, BRI, BSI, dll) atau e-Wallet (GoPay, OVO, Dana) lalu arahkan kamera ke QR Code di samping.'
                            : 'Arahkan kamera smartphone ke QR Code di samping untuk membuka laporan keuangan lengkap di browser HP Anda.'}
                    </p>
                </div>
            </div>
        </motion.div>
    );
};

const MasjidQr: React.FC<MasjidQrProps> = ({ variant = 'main' }) => {
    const { settings } = useAppState();
    const qrSettings = settings.masjidQr;
    const onlineFinance = settings.onlineFinance;

    const [showReport, setShowReport] = useState(false);

    // Toggle alternating QR whenever online finance is enabled
    useEffect(() => {
        if (onlineFinance.enabled && onlineFinance.reportUrl) {
            const interval = setInterval(() => {
                setShowReport(prev => !prev);
            }, 8000); // Ganti setiap 8 detik
            return () => clearInterval(interval);
        } else {
            setShowReport(false);
        }
    }, [onlineFinance.enabled, onlineFinance.reportUrl]);

    // Determine link and label
    let qrLink = qrSettings?.link;
    let qrLabel = qrSettings?.label;

    if (showReport && onlineFinance.reportUrl) {
        qrLink = onlineFinance.reportUrl;
        qrLabel = 'INFO KEUANGAN DETAIL';
    }

    // If it's fullscreen variant, we always show it (used in Quick Actions)
    if (variant === 'fullscreen') {
        if (!qrLink) {
            return (
                <div className="flex flex-col items-center justify-center p-12 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 text-white text-center gap-4">
                    <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center">
                        <span className="text-4xl">⚠️</span>
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold">QR Belum Diatur</h3>
                        <p className="opacity-70 mt-1">Silakan masukkan Link QR Masjid di Pengaturan.</p>
                    </div>
                </div>
            );
        }

        const isInfaq = qrLabel === qrSettings?.label;
        return <QrDisplayBox qrLink={qrLink} qrLabel={qrLabel} isInfaq={isInfaq} />;
    } else {
        // Main variant (overlay) - only show if enabled and has link
        if (!qrSettings?.enabled || !qrLink) return null;
    }

    // Default variant for main screen area (bottom corner usually)
    return (
        <motion.div
            key={qrLink}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 1.1 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center gap-1.5 pointer-events-auto"
        >
            <div className="relative group">
                {/* Decorative glow */}
                <div className="absolute inset-[-2px] bg-[var(--color-accent)]/20 blur-md rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

                <div className="relative w-32 h-32 bg-white p-1.5 rounded-xl shadow-xl border border-white/10 flex items-center justify-center">
                    <QRCode
                        value={qrLink}
                        size={116}
                        viewBox={`0 0 256 256`}
                        style={{ height: "100%", maxWidth: "100%", width: "100%" }}
                        level="M"
                    />
                </div>
            </div>
            <div className="bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 shadow-lg max-w-[220px] text-center">
                <span className="text-[10px] font-black text-white uppercase tracking-[0.05em] whitespace-nowrap drop-shadow-sm truncate block">
                    {qrLabel}
                </span>
            </div>
        </motion.div>
    );
};

export default MasjidQr;
