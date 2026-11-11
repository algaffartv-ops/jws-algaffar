import { useMemo, memo } from 'react';
import { KeuanganJumat } from '../../types/appState';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Trash2, Tv } from 'lucide-react';

interface FinanceTableJumatProps {
    keuangan: KeuanganJumat;
    selectedDate: string;
    activeOnTV?: string | null;  // tanggal yang sedang tampil di TV
    onDelete?: (date: string) => void;
    onSelect?: (date: string) => void;
}

export const FinanceTableJumat = memo(({ keuangan, selectedDate, activeOnTV, onDelete, onSelect }: FinanceTableJumatProps) => {

    // Calculate weekly projection based on records
    const rows = useMemo(() => {
        let runningSaldo = keuangan.saldoAwal;

        // Get all dates from records and sort them
        const dates = Object.keys(keuangan.records || {}).sort();

        return dates.map((dateStr) => {
            const record = keuangan.records[dateStr] || { pemasukan: 0, pengeluaran: 0 };

            const saldoAwal = runningSaldo;
            const saldoAkhir = saldoAwal + record.pemasukan - record.pengeluaran;

            // Updates running saldo for next row
            runningSaldo = saldoAkhir;

            return {
                date: dateStr,
                saldoAwal,
                masuk: record.pemasukan,
                keluar: record.pengeluaran,
                saldoAkhir
            };
        });
    }, [keuangan.saldoAwal, keuangan.records]);

    const totalPemasukan = rows.reduce((acc, row) => acc + row.masuk, 0);
    const totalPengeluaran = rows.reduce((acc, row) => acc + row.keluar, 0);

    const formatRp = (v: number) => new Intl.NumberFormat('id-ID').format(v);
    const formatDate = (dateStr: string) => {
        try {
            return format(new Date(dateStr), 'dd MMMM yyyy', { locale: id });
        } catch (e) {
            return dateStr;
        }
    };

    return (
        <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
                <table className="w-full text-sm text-left">
                    <thead className="bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold uppercase text-[10px] tracking-widest border-b border-[var(--color-border)]">
                        <tr>
                            <th className="px-4 py-3 text-center">Tanggal</th>
                            <th className="px-4 py-3 text-right">Saldo Awal</th>
                            <th className="px-4 py-3 text-right text-emerald-500">Pemasukan</th>
                            <th className="px-4 py-3 text-right text-red-500">Pengeluaran</th>
                            <th className="px-4 py-3 text-right text-[var(--color-accent)]">Saldo Akhir</th>
                            <th className="px-4 py-3 text-center w-16">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                        {rows.map((row) => {
                            const isSelected = row.date === selectedDate;
                            const isOnTV = row.date === activeOnTV;

                            // Determine status badge
                            const today = new Date().toISOString().split('T')[0];
                            const statusBadge = isOnTV
                                ? <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30"><Tv className="w-2.5 h-2.5" />Aktif di TV</span>
                                : row.date > today
                                    ? <span className="text-[9px] font-black uppercase bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">🕐 Akan Datang</span>
                                    : <span className="text-[9px] font-black uppercase bg-gray-500/10 text-gray-500 px-2 py-0.5 rounded-full border border-gray-500/20">⏮ Lewat</span>;

                            return (
                                <tr key={row.date}
                                    onClick={() => onSelect?.(row.date)}
                                    className={`
                                        transition-colors cursor-pointer
                                        ${isOnTV ? 'ring-1 ring-inset ring-emerald-500/30' : ''}
                                        ${isSelected ? 'bg-[var(--color-accent)]/10' : 'hover:bg-[var(--color-bg-primary)]'}
                                    `}>
                                    <td className="px-4 py-3 text-center border-r border-[var(--color-border)]/30 font-bold text-[var(--color-text-secondary)]">
                                        <div>{formatDate(row.date).split(' ')[0]}</div>
                                        <div className="text-[9px] font-normal opacity-60">{formatDate(row.date).split(' ').slice(1).join(' ')}</div>
                                        <div className="mt-1">{statusBadge}</div>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-[var(--color-text-primary)]">
                                        {formatRp(row.saldoAwal)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-500">
                                        {row.masuk > 0 ? formatRp(row.masuk) : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-red-500">
                                        {row.keluar > 0 ? formatRp(row.keluar) : '-'}
                                    </td>
                                    <td className={`px-4 py-3 text-right font-mono font-bold ${isSelected ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
                                        {formatRp(row.saldoAkhir)}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (window.confirm(`Hapus data keuangan tanggal ${formatDate(row.date)}?`)) {
                                                    onDelete?.(row.date);
                                                }
                                            }}
                                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20 transition-all"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-[var(--color-text-secondary)] italic">
                                    Belum ada catatan transaksi
                                </td>
                            </tr>
                        )}
                    </tbody>
                    {rows.length > 0 && (
                        <tfoot className="bg-[var(--color-bg-primary)] font-bold border-t-2 border-[var(--color-border)]">
                            <tr>
                                <td colSpan={2} className="px-4 py-3 text-right text-[var(--color-text-secondary)] uppercase text-[10px]">Total Akumulasi</td>
                                <td className="px-4 py-3 text-right text-emerald-500 font-mono">{formatRp(totalPemasukan)}</td>
                                <td className="px-4 py-3 text-right text-red-500 font-mono">{formatRp(totalPengeluaran)}</td>
                                <td className="px-4 py-3 text-right text-[var(--color-accent)] font-mono">{formatRp(rows[rows.length - 1].saldoAkhir)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                    <p className="text-[10px] text-[var(--color-text-secondary)] uppercase font-black tracking-wider">Total Pemasukan</p>
                    <p className="text-xl font-mono font-bold text-emerald-500">Rp {formatRp(totalPemasukan)}</p>
                </div>
                <div className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                    <p className="text-[10px] text-[var(--color-text-secondary)] uppercase font-black tracking-wider">Total Pengeluaran</p>
                    <p className="text-xl font-mono font-bold text-red-400">Rp {formatRp(totalPengeluaran)}</p>
                </div>
            </div>
        </div>
    );
});
