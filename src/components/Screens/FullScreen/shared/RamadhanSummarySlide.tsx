import React from 'react';
import { Wallet } from 'lucide-react';
import { RamadhanSettings } from '../../../../types/appState';
import SlideHeader from './SlideHeader';

export interface RamadhanSummarySlideProps {
    ramadhan: RamadhanSettings;
    accentTheme?: 'amber' | 'indigo';
}

const THEME_STYLES = {
    amber: {
        headerAccent: 'amber',
        incomeCard: 'bg-emerald-900/40 border border-emerald-500/40',
        incomeLabel: 'text-emerald-200',
        balanceCard: 'bg-amber-500/20 border-2 border-amber-400/50',
        balanceLabel: 'text-amber-100',
    },
    indigo: {
        headerAccent: 'indigo',
        incomeCard: 'bg-indigo-900/40 border border-indigo-500/40',
        incomeLabel: 'text-indigo-200',
        balanceCard: 'bg-indigo-500/20 border-2 border-indigo-400/50',
        balanceLabel: 'text-indigo-100',
    },
};

/**
 * Unified Ramadhan Final Finance Summary Slide used by both
 * TarawihContent (RamadhanLaporanAkhirSlide) and IdulFitriContent (EidKeuanganSlide).
 */
export const RamadhanSummarySlide: React.FC<RamadhanSummarySlideProps> = ({
    ramadhan,
    accentTheme = 'amber',
}) => {
    let totalMasuk = 0;
    let totalKeluar = 0;

    if (ramadhan.keuangan.records) {
        Object.values(ramadhan.keuangan.records).forEach((rec) => {
            totalMasuk += rec.penerimaanPria + rec.penerimaanWanita;
            totalKeluar += rec.pengeluaran;
        });
    }

    const finalBalance = ramadhan.keuangan.saldoAwal + totalMasuk - totalKeluar;
    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;
    const style = THEME_STYLES[accentTheme];

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader
                icon={Wallet}
                title="Laporan Akhir Ramadhan"
                subtitle={`${ramadhan.keuangan.tahun || ''} Hijriah`}
                accentColor={style.headerAccent}
            />
            <div className="w-full max-w-[95%] grid grid-cols-2 gap-8">
                <div
                    className={`${style.incomeCard} rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl`}
                >
                    <span className={`text-3xl ${style.incomeLabel} font-bold mb-4 uppercase`}>
                        Total Pemasukan
                    </span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalMasuk)}</span>
                </div>
                <div className="bg-red-900/40 border border-red-500/40 rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl">
                    <span className="text-3xl text-red-200 font-bold mb-4 uppercase">Total Pengeluaran</span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalKeluar)}</span>
                </div>
                <div
                    className={`col-span-2 ${style.balanceCard} rounded-[40px] p-12 flex items-center justify-between shadow-2xl mt-4`}
                >
                    <span className={`text-5xl ${style.balanceLabel} font-black uppercase`}>Saldo Akhir</span>
                    <span className="text-[8rem] font-mono font-black text-white drop-shadow-lg">
                        {formatRp(finalBalance)}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default RamadhanSummarySlide;
