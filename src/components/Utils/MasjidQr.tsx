import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../contexts/AppStateContext';
import { motion } from 'framer-motion';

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
    const rek = settings.onlineFinance?.rekening || 'Bank Muamalat 86776543';
    const an = settings.onlineFinance?.atasNama || 'DKM Masjid';

    return (
        <motion.div
            key={qrLink}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex flex-row items-center gap-20 bg-white p-20 rounded-[4rem] shadow-2xl max-w-[90%] border-4 border-[var(--color-accent)]/20 pointer-events-auto"
        >
            {/* Left Column: QR Code */}
            <div className="p-6 bg-white rounded-3xl border-2 border-zinc-100 shadow-inner">
                <QRCode
                    value={qrLink}
                    size={500}
                    viewBox={`0 0 256 256`}
                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                    level="H"
                />
            </div>

            {/* Right Column: Descriptions */}
            <div className="flex flex-col gap-8 flex-1">
                <div className="space-y-4 text-zinc-900 text-left">
                    <h3 className="text-7xl font-black uppercase tracking-tight leading-none text-[var(--color-accent)]">
                        {qrLabel}
                    </h3>
                    <div className="h-2 w-32 bg-zinc-200 rounded-full"></div>
                </div>

                <div className="text-zinc-700 text-left">
                    {isInfaq ? (
                        <div className="space-y-6">
                            <p className="text-4xl font-bold leading-tight uppercase italic opacity-40">
                                {brandName} ({rek}{an ? ` a.n. ${an}` : ''})
                            </p>
                            <p className="text-6xl font-black leading-tight">
                                Mari Berinfaq untuk Kemakmuran Masjid Kita
                            </p>
                            <p className="text-3xl font-medium leading-relaxed opacity-70">
                                Scan QR ini untuk menyalurkan sedekah terbaik Anda secara langsung dan aman.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <p className="text-4xl font-bold leading-tight uppercase italic opacity-40">
                                {brandName} ({rek}{an ? ` a.n. ${an}` : ''})
                            </p>
                            <p className="text-6xl font-black leading-tight">
                                Transparansi Kas Masjid Secara Terbuka
                            </p>
                            <p className="text-3xl font-medium leading-relaxed opacity-70">
                                Scan QR untuk melihat rincian laporan keuangan secara online melalui perangkat Anda.
                            </p>
                        </div>
                    )}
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
