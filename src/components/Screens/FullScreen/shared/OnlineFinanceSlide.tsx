import React from 'react';
import { useOnlineFinance } from '../../../../hooks/useOnlineFinance';
import { Wallet, ArrowUpCircle, ArrowDownCircle, TrendingUp, Calendar, AlertCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const OnlineFinanceSlide: React.FC = () => {
    const { data, loading, error, isLocal } = useOnlineFinance();

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Math.round(amount || 0));
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-white/50 gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-[var(--color-accent)]" />
                <p className="text-xl font-medium animate-pulse">Menghubungkan ke Data Online...</p>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-white/50 gap-4 p-12 text-center">
                <div className="bg-red-500/10 p-6 rounded-full border border-red-500/20">
                    <AlertCircle className="w-16 h-16 text-red-500" />
                </div>
                <h3 className="text-3xl font-bold text-white">Ops! Gagal Memuat Data</h3>
                <p className="text-xl max-w-md">{error || 'Laporan keuangan online saat ini tidak dapat diakses. Pastikan pengaturan URL sudah benar.'}</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col p-8 gap-6 overflow-hidden bg-black/40 backdrop-blur-sm rounded-[3rem] border border-white/5">
            {/* Header - Centered and adjusted for Brand spacing */}
            <div className="flex flex-col items-center text-center border-b border-white/10 pb-8 mt-24 gap-4 w-full">
                <div className="flex flex-col items-center gap-2">
                    <h2 className="text-7xl font-black text-white tracking-tight flex items-center gap-6">
                        <Wallet className="w-16 h-16 text-[var(--color-accent)]" />
                        LAPORAN KAS UMUM MASJID
                    </h2>
                    <p className="text-2xl text-white/60 font-medium flex items-center gap-2">
                        <Calendar className="w-6 h-6" />
                        Update Terakhir: {data.lastUpdated}
                    </p>
                </div>
                <div className={`${isLocal ? 'bg-amber-500/10 border-amber-500/20' : 'bg-[var(--color-accent)]/10 border-[var(--color-accent)]/20'} px-6 py-2 rounded-full border flex items-center gap-2`}>
                    <div className={`w-2 h-2 rounded-full ${isLocal ? 'bg-amber-500' : 'bg-[var(--color-accent)] animate-pulse'}`} />
                    <span className={`${isLocal ? 'text-amber-500' : 'text-[var(--color-accent)]'} font-bold tracking-widest uppercase text-xs`}>
                        {isLocal ? 'Mode Cadangan / Offline' : 'Sinkron Live Google Sheets'}
                    </span>
                </div>
            </div>

            {/* Main Stats */}
            <div className="flex-1 flex flex-col gap-12 justify-center">
                <div className="grid grid-cols-2 gap-8">
                    {/* Balance - Full Width Row */}
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="col-span-2 bg-gradient-to-br from-[var(--color-accent)]/20 to-transparent p-12 rounded-[3rem] border border-[var(--color-accent)]/30 relative overflow-hidden group shadow-2xl"
                    >
                        <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:opacity-20 transition-opacity">
                            <TrendingUp className="w-48 h-48" />
                        </div>
                        <p className="text-3xl font-bold text-[var(--color-accent)] uppercase tracking-[0.3em] mb-6">Total Saldo Kas Masjid</p>
                        <h3 className="text-[6rem] font-black text-white leading-none tracking-tighter drop-shadow-2xl">
                            {formatCurrency(data.balance)}
                        </h3>
                    </motion.div>

                    {/* Income - Column 1 */}
                    <motion.div
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="bg-emerald-500/10 p-8 rounded-[2.5rem] border border-emerald-500/20 shadow-xl"
                    >
                        <div className="flex items-center gap-6 mb-4">
                            <ArrowUpCircle className="w-14 h-14 text-emerald-400" />
                            <p className="text-3xl font-bold text-emerald-400/80 uppercase tracking-widest">Total Penerimaan</p>
                        </div>
                        <h4 className="text-7xl font-black text-white drop-shadow-md">
                            {formatCurrency(data.income)}
                        </h4>
                    </motion.div>

                    {/* Expense - Column 2 */}
                    <motion.div
                        initial={{ x: 20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="bg-rose-500/10 p-6 rounded-[2.5rem] border border-rose-500/20 shadow-xl"
                    >
                        <div className="flex items-center gap-6 mb-4">
                            <ArrowDownCircle className="w-14 h-14 text-rose-400" />
                            <p className="text-3xl font-bold text-rose-400/80 uppercase tracking-widest">Total Pengeluaran</p>
                        </div>
                        <h4 className="text-7xl font-black text-white drop-shadow-md">
                            {formatCurrency(data.expense)}
                        </h4>
                    </motion.div>
                </div>

                {/* Quote Row - Enlarged 4x */}
                <motion.div
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-4 p-8 bg-white/5 rounded-[3rem] border border-white/10 text-center relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[var(--color-accent)]/5 to-transparent shadow-inner"></div>
                    <p className="text-5xl font-black text-white leading-tight italic drop-shadow-lg relative z-10">
                        "Harta tidak akan berkurang karena sedekah..."
                    </p>
                </motion.div>
            </div>
        </div>
    );
};

export default OnlineFinanceSlide;
