import { useMemo } from 'react';
import { KeuanganRamadhan } from '../../types/appState';

interface FinanceTableProps {
    keuangan: KeuanganRamadhan;
    currentMalam: number;
}

export const FinanceTable = ({ keuangan, currentMalam }: FinanceTableProps) => {

    // Calculate 30-day projection
    const rows = useMemo(() => {
        let runningSaldo = keuangan.saldoAwal;
        return Array.from({ length: 30 }, (_, i) => {
            const day = i + 1;
            const record = keuangan.records[day] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };

            const saldoAwal = runningSaldo;
            const totalPemasukan = record.penerimaanPria + record.penerimaanWanita;
            const saldoAkhir = saldoAwal + totalPemasukan - record.pengeluaran;

            // Updates running saldo for next day
            runningSaldo = saldoAkhir;

            return {
                day,
                saldoAwal,
                pria: record.penerimaanPria,
                wanita: record.penerimaanWanita,
                totalMasuk: totalPemasukan,
                keluar: record.pengeluaran,
                saldoAkhir
            };
        });
    }, [keuangan]);

    // Totals for Laporan Akhir logic check (optional display)
    const totalPemasukan = rows.reduce((acc, row) => acc + row.totalMasuk, 0);
    const totalPengeluaran = rows.reduce((acc, row) => acc + row.keluar, 0);

    const formatRp = (v: number) => new Intl.NumberFormat('id-ID').format(v);

    return (
        <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
                <table className="w-full text-sm text-left">
                    <thead className="bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold uppercase text-xs">
                        <tr>
                            <th className="px-3 py-3 text-center border-b border-[var(--color-border)]">Malam</th>
                            <th className="px-3 py-3 text-right border-b border-[var(--color-border)]">Saldo Awal</th>
                            <th className="px-3 py-3 text-center border-b border-[var(--color-border)] bg-emerald-500/10" colSpan={3}>Pemasukan</th>
                            <th className="px-3 py-3 text-right border-b border-[var(--color-border)] text-red-400">Pengeluaran</th>
                            <th className="px-3 py-3 text-right border-b border-[var(--color-border)] text-[var(--color-accent)]">Saldo Akhir</th>
                        </tr>
                        <tr className="bg-[var(--color-bg-secondary)]">
                            <th className="border-b border-[var(--color-border)]"></th>
                            <th className="border-b border-[var(--color-border)]"></th>
                            <th className="px-2 py-1 text-right text-[10px] text-emerald-500/70 border-b border-[var(--color-border)]">Pria</th>
                            <th className="px-2 py-1 text-right text-[10px] text-emerald-500/70 border-b border-[var(--color-border)]">Wanita</th>
                            <th className="px-2 py-1 text-right text-[10px] text-emerald-500 border-b border-[var(--color-border)]">Total</th>
                            <th className="border-b border-[var(--color-border)]"></th>
                            <th className="border-b border-[var(--color-border)]"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                        {rows.map((row) => {
                            const isCurrent = row.day === currentMalam;
                            return (
                                <tr key={row.day}
                                    className={`
                                        ${isCurrent ? 'bg-[var(--color-accent)]/10' : 'bg-[var(--color-bg-secondary)]'} 
                                        hover:bg-[var(--color-bg-primary)] transition-colors
                                    `}>
                                    <td className="px-3 py-2 text-center font-bold text-[var(--color-text-secondary)]">{row.day}</td>
                                    <td className="px-3 py-2 text-right font-mono text-[var(--color-text-primary)]">{formatRp(row.saldoAwal)}</td>

                                    <td className="px-3 py-2 text-right font-mono text-emerald-500/70">{row.pria > 0 ? formatRp(row.pria) : '-'}</td>
                                    <td className="px-3 py-2 text-right font-mono text-emerald-500/70">{row.wanita > 0 ? formatRp(row.wanita) : '-'}</td>
                                    <td className="px-3 py-2 text-right font-mono font-bold text-emerald-500">{row.totalMasuk > 0 ? formatRp(row.totalMasuk) : '-'}</td>

                                    <td className="px-3 py-2 text-right font-mono text-red-400">{row.keluar > 0 ? formatRp(row.keluar) : '-'}</td>
                                    <td className="px-3 py-2 text-right font-mono font-bold text-[var(--color-accent)]">{formatRp(row.saldoAkhir)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="bg-[var(--color-bg-primary)] font-bold border-t-2 border-[var(--color-border)]">
                        <tr>
                            <td colSpan={2} className="px-3 py-3 text-right text-[var(--color-text-secondary)]">TOTAL</td>
                            <td colSpan={3} className="px-3 py-3 text-right text-emerald-500">{formatRp(totalPemasukan)}</td>
                            <td className="px-3 py-3 text-right text-red-400">{formatRp(totalPengeluaran)}</td>
                            <td className="px-3 py-3 text-right text-[var(--color-accent)]">{formatRp(rows[29].saldoAkhir)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                    <p className="text-xs text-[var(--color-text-secondary)] uppercase font-bold">Total Pemasukan</p>
                    <p className="text-xl font-mono font-bold text-emerald-500">Rp {formatRp(totalPemasukan)}</p>
                </div>
                <div className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                    <p className="text-xs text-[var(--color-text-secondary)] uppercase font-bold">Total Pengeluaran</p>
                    <p className="text-xl font-mono font-bold text-red-400">Rp {formatRp(totalPengeluaran)}</p>
                </div>
            </div>
        </div>
    );
};
