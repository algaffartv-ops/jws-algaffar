import React, { useMemo } from 'react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../../../contexts/AppStateContext';
import { generateJumatFinanceQrPayload } from '../../../../utils/jumatFinanceQr';
import { Wallet, QrCode, Smartphone, WifiOff, ExternalLink, ArrowUpCircle, ArrowDownCircle, History } from 'lucide-react';
import { motion } from 'framer-motion';

interface JumatQrSlideProps {
    date?: string;
}

const JumatQrSlide: React.FC<JumatQrSlideProps> = ({ date }) => {
    const { settings } = useAppState();
    const { jumat, brand } = settings;

    const { payload, isUrl, summary } = useMemo(() => {
        return generateJumatFinanceQrPayload(jumat, brand?.name || 'Masjid', date);
    }, [jumat, brand?.name, date]);

    const formatRp = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

    return (
        <div className="w-full h-full flex items-center justify-center p-8">
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="relative flex flex-row items-center gap-14 lg:gap-16 bg-slate-950/45 backdrop-blur-3xl p-10 lg:p-14 rounded-[3.5rem] shadow-[0_30px_90px_rgba(0,0,0,0.7)] max-w-[94%] border border-emerald-500/25 text-white overflow-hidden pointer-events-auto"
            >
                {/* Ambient Emerald & Amber Haloes blending into background */}
                <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/20 rounded-full blur-[140px] pointer-events-none" />
                <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/15 rounded-full blur-[140px] pointer-events-none" />

                {/* Left: Floating QR Code Plaque */}
                <div className="relative flex flex-col items-center gap-4 flex-shrink-0 z-10">
                    {/* Glowing Aura */}
                    <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/35 to-teal-400/20 rounded-[3rem] blur-2xl opacity-80 pointer-events-none" />

                    {/* Floating QR Plaque */}
                    <div className="relative p-6 bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/30 flex items-center justify-center">
                        <QRCode
                            value={payload}
                            size={360}
                            viewBox={`0 0 256 256`}
                            style={{ height: "auto", maxWidth: "100%", width: "340px" }}
                            level="M"
                        />
                    </div>

                    {/* Offline / Online Pill Badge */}
                    <div className="flex items-center gap-2.5 px-5 py-2 rounded-full bg-emerald-500/15 backdrop-blur-xl border border-emerald-400/30 text-emerald-300 text-xs font-black uppercase tracking-wider shadow-sm">
                        {isUrl ? <ExternalLink className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        <span>{isUrl ? 'Buka Link Dokumen Kas' : '100% Offline Tanpa Internet'}</span>
                    </div>
                </div>

                {/* Right: Info & Modern Stat Figures */}
                <div className="flex flex-col justify-between h-full gap-5 flex-1 min-w-0 z-10">
                    {/* Header */}
                    <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black uppercase tracking-[0.25em]">
                            <QrCode className="w-4 h-4" />
                            <span>Transparansi Jamaah</span>
                        </div>
                        <h2 className="text-5xl xl:text-6xl font-black uppercase tracking-tight text-white leading-tight drop-shadow-md">
                            QR Kas Infaq Jum'at
                        </h2>
                        <p className="text-xl text-emerald-200/90 font-semibold tracking-wide">
                            {summary.formattedDate}
                        </p>
                    </div>

                    {/* Quick Figures Grid: Sleek Glass Stat Tiles */}
                    <div className="grid grid-cols-2 gap-3.5 py-1">
                        {/* Saldo Lalu */}
                        <div className="px-5 py-3.5 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/10 flex items-center gap-4 shadow-sm">
                            <div className="p-2.5 rounded-xl bg-slate-500/20 text-slate-300 flex-shrink-0">
                                <History className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Saldo Lalu</p>
                                <p className="text-2xl font-black font-mono text-white truncate drop-shadow-sm">{formatRp(summary.saldoAwal)}</p>
                            </div>
                        </div>

                        {/* Pemasukan */}
                        <div className="px-5 py-3.5 rounded-2xl bg-emerald-500/[0.08] backdrop-blur-md border border-emerald-500/20 flex items-center gap-4 shadow-sm">
                            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                                <ArrowUpCircle className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-emerald-300/80 uppercase tracking-widest leading-none mb-1">Pemasukan</p>
                                <p className="text-2xl font-black font-mono text-emerald-300 truncate drop-shadow-sm">+ {formatRp(summary.pemasukan)}</p>
                            </div>
                        </div>

                        {/* Pengeluaran */}
                        <div className="px-5 py-3.5 rounded-2xl bg-rose-500/[0.08] backdrop-blur-md border border-rose-500/20 flex items-center gap-4 shadow-sm">
                            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 flex-shrink-0">
                                <ArrowDownCircle className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-rose-300/80 uppercase tracking-widest leading-none mb-1">Pengeluaran</p>
                                <p className="text-2xl font-black font-mono text-rose-300 truncate drop-shadow-sm">- {formatRp(summary.pengeluaran)}</p>
                            </div>
                        </div>

                        {/* Saldo Akhir */}
                        <div className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 to-emerald-500/15 backdrop-blur-md border border-amber-400/30 flex items-center gap-4 shadow-lg shadow-amber-500/5">
                            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 flex-shrink-0">
                                <Wallet className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-amber-300 uppercase tracking-widest leading-none mb-1">Saldo Akhir</p>
                                <p className="text-2xl font-black font-mono text-amber-300 truncate drop-shadow-sm">{formatRp(summary.saldoAkhir)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Instruction Box */}
                    <div className="px-6 py-4 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/10 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                            <Smartphone className="w-6 h-6" />
                        </div>
                        <p className="text-base text-white/90 font-medium leading-relaxed drop-shadow-sm">
                            {isUrl
                                ? 'Arahkan kamera HP ke QR Code untuk membuka dokumen rincian laporan keuangan secara lengkap.'
                                : "Arahkan kamera HP ke QR Code di samping untuk menyimpan ringkasan pembukuan kas Jum'at langsung ke catatan HP Anda (tanpa perlu koneksi internet)."}
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default JumatQrSlide;
