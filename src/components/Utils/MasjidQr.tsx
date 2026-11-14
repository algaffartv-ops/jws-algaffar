import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../contexts/AppStateContext';
import { motion } from 'framer-motion';
import { extractBankDetails } from '../../utils/bankDetails';
import IslamicPatternBg from './IslamicPatternBg';

interface MasjidQrProps {
    variant?: 'main' | 'fullscreen';
}

interface QrDisplayBoxProps {
    qrLink: string;
    qrLabel: string;
    isInfaq: boolean;
    isSmall?: boolean;
}

export const QrDisplayBox: React.FC<QrDisplayBoxProps> = ({ 
    qrLink, 
    qrLabel, 
    isInfaq,
    isSmall = false
}) => {
    const { settings } = useAppState();
    const brandName = settings.brand?.name || 'Masjid Babul Gaffar';

    const qrSettings = settings.masjidQr;
    const onlineFinance = settings.onlineFinance;

    const bankDetails = extractBankDetails(
        isInfaq ? (qrSettings?.bankName || onlineFinance?.bankName) : onlineFinance?.bankName,
        isInfaq ? (qrSettings?.nomorRekening || onlineFinance?.nomorRekening) : onlineFinance?.nomorRekening,
        isInfaq ? (qrSettings?.atasNama || onlineFinance?.atasNama) : onlineFinance?.atasNama,
        onlineFinance?.rekening
    );
    const hasBankDetails = Boolean(bankDetails.bankName || bankDetails.nomorRekening || bankDetails.atasNama);

    // Split label into 2 lines matching reference image typography
    let line1 = 'INFO KEUANGAN';
    let line2 = 'DETAIL';

    if (isInfaq) {
        const clean = (qrLabel || 'INFAQ DIGITAL').trim();
        const words = clean.split(/\s+/);
        if (words.length >= 3) {
            line1 = words.slice(0, 2).join(' ').toUpperCase();
            line2 = words.slice(2).join(' ').toUpperCase();
        } else if (words.length === 2) {
            line1 = words[0].toUpperCase();
            line2 = words[1].toUpperCase();
        } else {
            line1 = clean.toUpperCase();
            line2 = 'DIGITAL';
        }
    } else {
        if (qrLabel && qrLabel.toUpperCase().includes('DETAIL')) {
            line1 = qrLabel.replace(/DETAIL/i, '').trim() || 'INFO KEUANGAN';
            line2 = 'DETAIL';
        } else {
            line1 = qrLabel || 'INFO KEUANGAN';
            line2 = 'DETAIL';
        }
    }

    return (
        <motion.div
            key={qrLink}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`relative flex flex-row items-center bg-gradient-to-b from-[#0f1f35]/95 via-[#0a1829]/95 to-[#071220]/95 backdrop-blur-2xl shadow-[0_0_70px_rgba(6,182,212,0.3)] border border-cyan-500/40 text-white pointer-events-auto overflow-hidden ${
                isSmall
                    ? 'p-6 lg:p-8 gap-8 rounded-2xl max-w-[1050px] w-[95%]'
                    : 'p-12 xl:p-16 gap-14 xl:gap-20 rounded-[3rem] max-w-[1720px] w-[94%]'
            }`}
        >
            {/* Luminous cyan edge highlights */}
            <div className="absolute top-0 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
            <div className="absolute left-0 top-1/4 bottom-1/4 w-[2px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
            <div className="absolute right-0 top-1/4 bottom-1/4 w-[2px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />

            {/* Left Column: QR Code with Neon Viewfinder Bracket Frame */}
            <div className={`relative bg-[#0c1a2e]/90 shadow-[0_0_40px_rgba(34,211,238,0.45)] flex items-center justify-center flex-shrink-0 z-10 ${
                isSmall
                    ? 'p-4 rounded-2xl border-2 border-cyan-400/70'
                    : 'p-8 rounded-[2.5rem] border-[3px] border-cyan-400/80'
            }`}>
                {/* 4 Corner Neon Brackets */}
                <div className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'top-2 left-2 w-5 h-5 border-t-[2.5px] border-l-[2.5px] rounded-lg'
                        : 'top-3 left-3 w-9 h-9 border-t-[4px] border-l-[4px] rounded-2xl'
                }`} />
                <div className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'top-2 right-2 w-5 h-5 border-t-[2.5px] border-r-[2.5px] rounded-lg'
                        : 'top-3 right-3 w-9 h-9 border-t-[4px] border-r-[4px] rounded-2xl'
                }`} />
                <div className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'bottom-2 left-2 w-5 h-5 border-b-[2.5px] border-l-[2.5px] rounded-lg'
                        : 'bottom-3 left-3 w-9 h-9 border-b-[4px] border-l-[4px] rounded-2xl'
                }`} />
                <div className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'bottom-2 right-2 w-5 h-5 border-b-[2.5px] border-r-[2.5px] rounded-lg'
                        : 'bottom-3 right-3 w-9 h-9 border-b-[4px] border-r-[4px] rounded-2xl'
                }`} />

                {/* White QR Plaque */}
                <div className={`bg-white shadow-xl flex items-center justify-center ${
                    isSmall ? 'p-2.5 rounded-xl' : 'p-5 rounded-3xl'
                }`}>
                    <QRCode
                        value={qrLink}
                        size={isSmall ? 260 : 480}
                        viewBox="0 0 256 256"
                        style={{ height: "auto", maxWidth: "100%", width: isSmall ? "220px" : "460px" }}
                        level="H"
                    />
                </div>
            </div>

            {/* Right Column: Descriptions matching reference image */}
            <div className="flex flex-col justify-center flex-1 z-10 min-w-0 text-left">
                {/* Header: Cyan to Gold Gradient Title */}
                <div className="leading-tight">
                    <h2 className={`font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#5eead4] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm ${
                        isSmall ? 'text-3xl lg:text-4xl' : 'text-6xl xl:text-7xl'
                    }`}>
                        {line1}
                    </h2>
                    {line2 && (
                        <h2 className={`font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#38bdf8] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm mt-0.5 ${
                            isSmall ? 'text-3xl lg:text-4xl' : 'text-6xl xl:text-7xl'
                        }`}>
                            {line2}
                        </h2>
                    )}
                </div>

                {/* Gradient Divider Line */}
                <div className={`w-full bg-gradient-to-r from-teal-400/80 via-amber-300/60 to-transparent ${
                    isSmall ? 'h-[1.5px] my-3' : 'h-[2px] my-5'
                }`} />

                {/* Mosque Name & Detailed Bank Info */}
                <div className={isSmall ? 'space-y-2' : 'space-y-4'}>
                    <p className={`text-slate-100 font-extrabold uppercase tracking-wider drop-shadow-sm ${
                        isSmall ? 'text-base lg:text-lg' : 'text-2xl xl:text-3xl'
                    }`}>
                        {brandName}
                    </p>

                    {hasBankDetails && (
                        <div className={`rounded-2xl bg-[#0c1a2e]/90 border border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.12)] backdrop-blur-md flex flex-col ${
                            isSmall 
                                ? 'py-1.5 px-3 max-w-lg gap-1' 
                                : 'py-3.5 px-6 max-w-2xl gap-2'
                        }`}>
                            {bankDetails.bankName && (
                                <div className={`flex items-center font-semibold ${isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'}`}>
                                    <span className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${isSmall ? 'w-28' : 'w-44 xl:w-48'}`}>Nama Bank</span>
                                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                                    <span className="text-slate-100 font-black uppercase tracking-wider">{bankDetails.bankName}</span>
                                </div>
                            )}
                            {bankDetails.nomorRekening && (
                                <div className={`flex items-center font-semibold ${isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'}`}>
                                    <span className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${isSmall ? 'w-28' : 'w-44 xl:w-48'}`}>Nomor Rekening</span>
                                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                                    <span className={`text-[#fde047] font-mono font-black tracking-widest drop-shadow-[0_0_10px_rgba(253,224,71,0.35)] ${
                                        isSmall ? 'text-sm lg:text-base' : 'text-xl xl:text-2xl'
                                    }`}>
                                        {bankDetails.nomorRekening}
                                    </span>
                                </div>
                            )}
                            {bankDetails.atasNama && (
                                <div className={`flex items-center font-semibold ${isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'}`}>
                                    <span className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${isSmall ? 'w-28' : 'w-44 xl:w-48'}`}>Atas Nama</span>
                                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                                    <span className="text-slate-200 font-bold uppercase tracking-wide">{bankDetails.atasNama}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Headline in Warm Champagne Gold */}
                <h3 className={`font-extrabold text-[#fef3c7] leading-tight tracking-tight drop-shadow-sm ${
                    isSmall ? 'text-xl lg:text-2xl mt-2' : 'text-4xl xl:text-5xl mt-5'
                }`}>
                    {isInfaq
                        ? 'Mari Berinfaq untuk Kemakmuran Masjid'
                        : 'Transparansi Kas Masjid Secara Terbuka'}
                </h3>

                {/* Subtitle / Instructions */}
                <p className={`text-slate-300/90 font-normal leading-relaxed ${
                    isSmall ? 'text-xs lg:text-sm mt-1' : 'text-xl xl:text-2xl mt-3'
                }`}>
                    {isInfaq
                        ? 'Scan QR ini untuk menyalurkan sedekah terbaik Anda secara langsung dan aman.'
                        : 'Scan QR untuk melihat rincian laporan keuangan secara online melalui perangkat Anda.'}
                </p>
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
                <div className="w-full h-full flex items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a]">
                    <IslamicPatternBg />
                    <div className="flex flex-col items-center justify-center p-12 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 text-white text-center gap-4 z-10">
                        <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center">
                            <span className="text-4xl">⚠️</span>
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold">QR Belum Diatur</h3>
                            <p className="opacity-70 mt-1">Silakan masukkan Link QR Masjid di Pengaturan.</p>
                        </div>
                    </div>
                </div>
            );
        }

        const isInfaq = qrLabel === qrSettings?.label;
        return (
            <div className="w-full h-full flex items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a]">
                <IslamicPatternBg />
                <QrDisplayBox qrLink={qrLink} qrLabel={qrLabel} isInfaq={isInfaq} />
            </div>
        );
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
