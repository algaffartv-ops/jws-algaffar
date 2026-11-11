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
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="flex flex-row items-center gap-14 bg-gradient-to-br from-slate-900/95 via-emerald-950/90 to-black/95 p-14 rounded-[3.5rem] shadow-2xl max-w-[95%] border-2 border-emerald-500/30 backdrop-blur-2xl text-white"
            >
                {/* Left: QR Code Card */}
                <div className="flex flex-col items-center gap-4 flex-shrink-0">
                    <div className="p-6 bg-white rounded-3xl shadow-2xl border-4 border-emerald-400/40 relative group">
                        <QRCode
                            value={payload}
                            size={380}
                            viewBox={`0 0 256 256`}
                            style={{ height: "auto", maxWidth: "100%", width: "380px" }}
                            level="M"
                        />
                    </div>
                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                        {isUrl ? <ExternalLink className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        <span>{isUrl ? 'Buka Link Dokumen Kas' : '100% Offline Tanpa Internet'}</span>
                    </div>
                </div>

                {/* Right: Info & Mini Summary */}
                <div className="flex flex-col justify-between h-full gap-6 flex-1 min-w-0">
                    <div>
                        <div className="flex items-center gap-3 text-emerald-400 mb-2">
                            <QrCode className="w-8 h-8" />
                            <span className="text-xl font-extrabold uppercase tracking-widest">Transparansi Jamaah</span>
                        </div>
                        <h2 className="text-5xl xl:text-6xl font-black uppercase tracking-tight text-white leading-tight">
                            QR Kas Infaq Jum'at
                        </h2>
                        <p className="text-xl text-emerald-200/80 font-medium mt-1">
                            {summary.formattedDate}
                        </p>
                    </div>

                    {/* Quick Figures Grid */}
                    <div className="grid grid-cols-2 gap-3 py-2">
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-4">
                            <div className="p-2.5 rounded-xl bg-slate-500/20 text-slate-300">
                                <History className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Saldo Lalu</p>
                                <p className="text-xl font-bold font-mono text-white truncate">{formatRp(summary.saldoAwal)}</p>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
                            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                                <ArrowUpCircle className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-emerald-400/80 uppercase tracking-wider">Pemasukan</p>
                                <p className="text-xl font-bold font-mono text-emerald-300 truncate">+ {formatRp(summary.pemasukan)}</p>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-4">
                            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
                                <ArrowDownCircle className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-rose-400/80 uppercase tracking-wider">Pengeluaran</p>
                                <p className="text-xl font-bold font-mono text-rose-300 truncate">- {formatRp(summary.pengeluaran)}</p>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
                            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
                                <Wallet className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Saldo Akhir</p>
                                <p className="text-xl font-bold font-mono text-amber-300 truncate">{formatRp(summary.saldoAkhir)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Instruction Box */}
                    <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300 flex-shrink-0">
                            <Smartphone className="w-7 h-7" />
                        </div>
                        <p className="text-base text-emerald-100 font-medium leading-relaxed">
                            {isUrl
                                ? 'Arahkan kamera HP ke QR Code untuk membuka dokumen rincian laporan keuangan secara lengkap.'
                                : 'Arahkan kamera HP ke QR Code di samping untuk menyimpan ringkasan pembukuan kas Jum\'at langsung ke catatan HP Anda (tanpa perlu koneksi internet).'}
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default JumatQrSlide;
