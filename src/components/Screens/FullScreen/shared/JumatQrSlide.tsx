import React, { useMemo } from 'react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../../../contexts/AppStateContext';
import { generateJumatFinanceQrPayload } from '../../../../utils/jumatFinanceQr';
import { Wallet, Smartphone, WifiOff, ExternalLink, ArrowUpCircle, ArrowDownCircle, History } from 'lucide-react';
import { motion } from 'framer-motion';
import IslamicPatternBg from '../../../Utils/IslamicPatternBg';
import { extractBankDetails } from '../../../../utils/bankDetails';

interface JumatQrSlideProps {
    date?: string;
    isSmall?: boolean;
}

const JumatQrSlide: React.FC<JumatQrSlideProps> = ({ date, isSmall = false }) => {
    const { settings } = useAppState();
    const { jumat, brand } = settings;
    const brandName = brand?.name || 'Masjid Babul Gaffar';

    const { payload, isUrl, summary } = useMemo(() => {
        return generateJumatFinanceQrPayload(jumat, brandName, date);
    }, [jumat, brandName, date]);

    const bankDetails = extractBankDetails(
        settings.onlineFinance?.bankName,
        settings.onlineFinance?.nomorRekening,
        settings.onlineFinance?.atasNama,
        settings.onlineFinance?.rekening
    );
    const hasBankDetails = Boolean(bankDetails.bankName || bankDetails.nomorRekening || bankDetails.atasNama);

    const formatRp = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

    return (
        <div className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a] ${isSmall ? 'p-2' : 'p-8'}`}>
            {/* Subtle Islamic Geometric Arabesque Star Watermark */}
            <IslamicPatternBg />

            <motion.div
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
                <div className="relative flex flex-col items-center gap-4 flex-shrink-0 z-10">
                    <div className={`relative bg-[#0c1a2e]/90 shadow-[0_0_40px_rgba(34,211,238,0.45)] flex items-center justify-center ${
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
                                value={payload}
                                size={isSmall ? 260 : 480}
                                viewBox="0 0 256 256"
                                style={{ height: "auto", maxWidth: "100%", width: isSmall ? "220px" : "460px" }}
                                level="M"
                            />
                        </div>
                    </div>

                    {/* Offline / Online Pill Badge */}
                    <div className={`flex items-center rounded-full bg-cyan-950/60 backdrop-blur-xl border border-cyan-400/40 text-cyan-300 font-black uppercase tracking-wider shadow-md ${
                        isSmall ? 'gap-2 px-3.5 py-1 text-[11px]' : 'gap-3 px-6 py-2.5 text-base'
                    }`}>
                        {isUrl ? <ExternalLink className={isSmall ? "w-3 h-3" : "w-4.5 h-4.5"} /> : <WifiOff className={isSmall ? "w-3 h-3" : "w-4.5 h-4.5"} />}
                        <span>{isUrl ? 'Buka Link Dokumen Kas' : '100% Offline Tanpa Internet'}</span>
                    </div>
                </div>

                {/* Right Column: Descriptions & Financial Summary */}
                <div className="flex flex-col justify-between h-full gap-4 flex-1 z-10 min-w-0 text-left">
                    {/* Header: Cyan to Gold Gradient Title */}
                    <div>
                        <div className="leading-tight">
                            <h2 className={`font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#5eead4] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm ${
                                isSmall ? 'text-3xl lg:text-4xl' : 'text-6xl xl:text-7xl'
                            }`}>
                                QR KAS INFAQ
                            </h2>
                            <h2 className={`font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#38bdf8] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm mt-0.5 ${
                                isSmall ? 'text-3xl lg:text-4xl' : 'text-6xl xl:text-7xl'
                            }`}>
                                JUM'AT
                            </h2>
                        </div>

                        {/* Gradient Divider Line */}
                        <div className={`w-full bg-gradient-to-r from-teal-400/80 via-amber-300/60 to-transparent ${
                            isSmall ? 'h-[1.5px] my-2.5' : 'h-[2px] my-4'
                        }`} />

                        {/* Mosque & Date Details */}
                        <div className={`text-slate-100 font-bold uppercase tracking-wider leading-relaxed ${
                            isSmall ? 'text-sm lg:text-base' : 'text-2xl xl:text-3xl'
                        }`}>
                            <p>{brandName}</p>
                            <p className={`text-slate-300/90 font-semibold mt-0.5 ${
                                isSmall ? 'text-xs lg:text-sm' : 'text-xl xl:text-2xl'
                            }`}>
                                Periode: {summary.formattedDate}
                            </p>
                            {hasBankDetails && (
                                <div className={`mt-2 rounded-xl bg-[#0c1a2e]/90 border border-cyan-500/30 flex flex-wrap items-center ${
                                    isSmall ? 'py-1 px-2.5 gap-x-3 gap-y-0.5 text-xs' : 'py-2 px-4 gap-x-6 gap-y-1.5 text-base xl:text-lg'
                                }`}>
                                    {bankDetails.bankName && (
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-400">Nama Bank:</span>
                                            <span className="text-slate-100 font-bold uppercase">{bankDetails.bankName}</span>
                                        </div>
                                    )}
                                    {bankDetails.nomorRekening && (
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-400">No. Rekening:</span>
                                            <span className="text-[#fde047] font-mono font-bold tracking-wider">{bankDetails.nomorRekening}</span>
                                        </div>
                                    )}
                                    {bankDetails.atasNama && (
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-400">a.n:</span>
                                            <span className="text-slate-200 font-semibold">{bankDetails.atasNama}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Figures Grid */}
                    <div className={`grid grid-cols-2 ${isSmall ? 'gap-2 py-0.5' : 'gap-3.5 py-1'}`}>
                        {/* Saldo Lalu */}
                        <div className={`rounded-2xl bg-[#0c1a2e]/80 border border-white/10 flex items-center shadow-sm ${
                            isSmall ? 'px-3 py-2 gap-2.5' : 'px-5 py-3.5 gap-4'
                        }`}>
                            <div className={`rounded-xl bg-slate-500/20 text-slate-300 flex-shrink-0 ${isSmall ? 'p-1.5' : 'p-2.5'}`}>
                                <History className={isSmall ? "w-4 h-4" : "w-6 h-6"} />
                            </div>
                            <div className="min-w-0">
                                <p className={`font-bold text-slate-400 uppercase tracking-widest leading-none mb-1 ${isSmall ? 'text-[9px]' : 'text-xs xl:text-sm'}`}>Saldo Lalu</p>
                                <p className={`font-black font-mono text-white truncate ${isSmall ? 'text-base lg:text-lg' : 'text-2xl xl:text-3xl'}`}>{formatRp(summary.saldoAwal)}</p>
                            </div>
                        </div>

                        {/* Pemasukan */}
                        <div className={`rounded-2xl bg-[#0c1a2e]/80 border border-emerald-500/25 flex items-center shadow-sm ${
                            isSmall ? 'px-3 py-2 gap-2.5' : 'px-5 py-3.5 gap-4'
                        }`}>
                            <div className={`rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0 ${isSmall ? 'p-1.5' : 'p-2.5'}`}>
                                <ArrowUpCircle className={isSmall ? "w-4 h-4" : "w-6 h-6"} />
                            </div>
                            <div className="min-w-0">
                                <p className={`font-bold text-emerald-300/80 uppercase tracking-widest leading-none mb-1 ${isSmall ? 'text-[9px]' : 'text-xs xl:text-sm'}`}>Pemasukan</p>
                                <p className={`font-black font-mono text-emerald-300 truncate ${isSmall ? 'text-base lg:text-lg' : 'text-2xl xl:text-3xl'}`}>+ {formatRp(summary.pemasukan)}</p>
                            </div>
                        </div>

                        {/* Pengeluaran */}
                        <div className={`rounded-2xl bg-[#0c1a2e]/80 border border-rose-500/25 flex items-center shadow-sm ${
                            isSmall ? 'px-3 py-2 gap-2.5' : 'px-5 py-3.5 gap-4'
                        }`}>
                            <div className={`rounded-xl bg-rose-500/20 text-rose-300 flex-shrink-0 ${isSmall ? 'p-1.5' : 'p-2.5'}`}>
                                <ArrowDownCircle className={isSmall ? "w-4 h-4" : "w-6 h-6"} />
                            </div>
                            <div className="min-w-0">
                                <p className={`font-bold text-rose-300/80 uppercase tracking-widest leading-none mb-1 ${isSmall ? 'text-[9px]' : 'text-xs xl:text-sm'}`}>Pengeluaran</p>
                                <p className={`font-black font-mono text-rose-300 truncate ${isSmall ? 'text-base lg:text-lg' : 'text-2xl xl:text-3xl'}`}>- {formatRp(summary.pengeluaran)}</p>
                            </div>
                        </div>

                        {/* Saldo Akhir */}
                        <div className={`rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#0c1a2e] to-cyan-500/15 border border-amber-400/40 flex items-center shadow-lg shadow-amber-500/5 ${
                            isSmall ? 'px-3 py-2 gap-2.5' : 'px-5 py-3.5 gap-4'
                        }`}>
                            <div className={`rounded-xl bg-amber-500/20 text-amber-300 flex-shrink-0 ${isSmall ? 'p-1.5' : 'p-2.5'}`}>
                                <Wallet className={isSmall ? "w-4 h-4" : "w-6 h-6"} />
                            </div>
                            <div className="min-w-0">
                                <p className={`font-bold text-amber-300 uppercase tracking-widest leading-none mb-1 ${isSmall ? 'text-[9px]' : 'text-xs xl:text-sm'}`}>Saldo Akhir</p>
                                <p className={`font-black font-mono text-[#fef3c7] truncate ${isSmall ? 'text-base lg:text-lg' : 'text-2xl xl:text-3xl'}`}>{formatRp(summary.saldoAkhir)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Instruction Box */}
                    <div className={`flex items-center rounded-2xl bg-[#0c1a2e]/80 border border-white/10 text-slate-300/90 leading-relaxed ${
                        isSmall ? 'gap-2.5 px-3 py-2 text-xs' : 'gap-4 px-6 py-4 text-lg xl:text-xl'
                    }`}>
                        <Smartphone className={`text-cyan-300 flex-shrink-0 ${isSmall ? "w-4 h-4" : "w-6 h-6"}`} />
                        <p>
                            {isUrl
                                ? 'Arahkan kamera HP ke QR Code untuk membuka dokumen rincian laporan keuangan secara lengkap.'
                                : "Arahkan kamera HP ke QR Code di samping untuk menyimpan ringkasan kas Jum'at langsung ke catatan HP Anda."}
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default JumatQrSlide;
