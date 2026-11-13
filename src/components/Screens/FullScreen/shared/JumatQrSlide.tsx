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
}

const JumatQrSlide: React.FC<JumatQrSlideProps> = ({ date }) => {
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
        <div className="w-full h-full flex items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a]">
            {/* Subtle Islamic Geometric Arabesque Star Watermark */}
            <IslamicPatternBg />

            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex flex-row items-center gap-12 lg:gap-16 bg-gradient-to-b from-[#0f1f35]/95 via-[#0a1829]/95 to-[#071220]/95 backdrop-blur-2xl p-10 lg:p-14 rounded-[2.5rem] shadow-[0_0_60px_rgba(6,182,212,0.25)] max-w-[1240px] w-[90%] border border-cyan-500/40 text-white pointer-events-auto overflow-hidden"
            >
                {/* Luminous cyan edge highlights */}
                <div className="absolute top-0 left-1/4 right-1/4 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
                <div className="absolute bottom-0 left-1/4 right-1/4 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
                <div className="absolute left-0 top-1/4 bottom-1/4 w-[1.5px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />
                <div className="absolute right-0 top-1/4 bottom-1/4 w-[1.5px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none" />

                {/* Left Column: QR Code with Neon Viewfinder Bracket Frame */}
                <div className="relative flex flex-col items-center gap-4 flex-shrink-0 z-10">
                    <div className="relative p-6 rounded-[2.2rem] bg-[#0c1a2e]/90 border-2 border-cyan-400/70 shadow-[0_0_35px_rgba(34,211,238,0.4)] flex items-center justify-center">
                        {/* 4 Corner Neon Brackets */}
                        <div className="absolute top-2.5 left-2.5 w-6 h-6 border-t-[3px] border-l-[3px] border-cyan-300 rounded-tl-xl shadow-[0_0_10px_#22d3ee]" />
                        <div className="absolute top-2.5 right-2.5 w-6 h-6 border-t-[3px] border-r-[3px] border-cyan-300 rounded-tr-xl shadow-[0_0_10px_#22d3ee]" />
                        <div className="absolute bottom-2.5 left-2.5 w-6 h-6 border-b-[3px] border-l-[3px] border-cyan-300 rounded-bl-xl shadow-[0_0_10px_#22d3ee]" />
                        <div className="absolute bottom-2.5 right-2.5 w-6 h-6 border-b-[3px] border-r-[3px] border-cyan-300 rounded-br-xl shadow-[0_0_10px_#22d3ee]" />

                        {/* White QR Plaque */}
                        <div className="p-3.5 bg-white rounded-2xl shadow-xl flex items-center justify-center">
                            <QRCode
                                value={payload}
                                size={360}
                                viewBox="0 0 256 256"
                                style={{ height: "auto", maxWidth: "100%", width: "340px" }}
                                level="M"
                            />
                        </div>
                    </div>

                    {/* Offline / Online Pill Badge */}
                    <div className="flex items-center gap-2.5 px-5 py-2 rounded-full bg-cyan-950/60 backdrop-blur-xl border border-cyan-400/40 text-cyan-300 text-xs font-black uppercase tracking-wider shadow-md">
                        {isUrl ? <ExternalLink className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        <span>{isUrl ? 'Buka Link Dokumen Kas' : '100% Offline Tanpa Internet'}</span>
                    </div>
                </div>

                {/* Right Column: Descriptions & Financial Summary */}
                <div className="flex flex-col justify-between h-full gap-4 flex-1 z-10 min-w-0 text-left">
                    {/* Header: Cyan to Gold Gradient Title */}
                    <div>
                        <div className="leading-tight">
                            <h2 className="text-5xl lg:text-6xl font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#5eead4] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm">
                                QR KAS INFAQ
                            </h2>
                            <h2 className="text-5xl lg:text-6xl font-black uppercase tracking-wider bg-gradient-to-r from-[#2dd4bf] via-[#38bdf8] to-[#fde047] bg-clip-text text-transparent drop-shadow-sm mt-0.5">
                                JUM'AT
                            </h2>
                        </div>

                        {/* Gradient Divider Line */}
                        <div className="h-[1.5px] w-full bg-gradient-to-r from-teal-400/80 via-amber-300/60 to-transparent my-3.5" />

                        {/* Mosque & Date Details */}
                        <div className="text-slate-100 font-bold uppercase tracking-wider text-lg lg:text-xl leading-relaxed">
                            <p>{brandName}</p>
                            <p className="text-slate-300/90 text-base font-semibold mt-0.5">
                                Periode: {summary.formattedDate}
                            </p>
                            {hasBankDetails && (
                                <div className="mt-2 py-1.5 px-3 rounded-xl bg-[#0c1a2e]/90 border border-cyan-500/30 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs lg:text-sm">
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
                    <div className="grid grid-cols-2 gap-3 py-1">
                        {/* Saldo Lalu */}
                        <div className="px-4 py-3 rounded-2xl bg-[#0c1a2e]/80 border border-white/10 flex items-center gap-3.5 shadow-sm">
                            <div className="p-2 rounded-xl bg-slate-500/20 text-slate-300 flex-shrink-0">
                                <History className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Saldo Lalu</p>
                                <p className="text-xl lg:text-2xl font-black font-mono text-white truncate">{formatRp(summary.saldoAwal)}</p>
                            </div>
                        </div>

                        {/* Pemasukan */}
                        <div className="px-4 py-3 rounded-2xl bg-[#0c1a2e]/80 border border-emerald-500/25 flex items-center gap-3.5 shadow-sm">
                            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                                <ArrowUpCircle className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest leading-none mb-1">Pemasukan</p>
                                <p className="text-xl lg:text-2xl font-black font-mono text-emerald-300 truncate">+ {formatRp(summary.pemasukan)}</p>
                            </div>
                        </div>

                        {/* Pengeluaran */}
                        <div className="px-4 py-3 rounded-2xl bg-[#0c1a2e]/80 border border-rose-500/25 flex items-center gap-3.5 shadow-sm">
                            <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300 flex-shrink-0">
                                <ArrowDownCircle className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-rose-300/80 uppercase tracking-widest leading-none mb-1">Pengeluaran</p>
                                <p className="text-xl lg:text-2xl font-black font-mono text-rose-300 truncate">- {formatRp(summary.pengeluaran)}</p>
                            </div>
                        </div>

                        {/* Saldo Akhir */}
                        <div className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#0c1a2e] to-cyan-500/15 border border-amber-400/40 flex items-center gap-3.5 shadow-lg shadow-amber-500/5">
                            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 flex-shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-amber-300 uppercase tracking-widest leading-none mb-1">Saldo Akhir</p>
                                <p className="text-xl lg:text-2xl font-black font-mono text-[#fef3c7] truncate">{formatRp(summary.saldoAkhir)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Instruction Box */}
                    <div className="flex items-center gap-3.5 px-5 py-3 rounded-2xl bg-[#0c1a2e]/80 border border-white/10 text-slate-300/90 text-sm lg:text-base leading-relaxed">
                        <Smartphone className="w-5 h-5 text-cyan-300 flex-shrink-0" />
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
