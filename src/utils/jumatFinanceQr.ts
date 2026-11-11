import { JumatSettings } from '../types/appState';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export interface JumatFinanceSummary {
    date: string;
    formattedDate: string;
    saldoAwal: number;
    pemasukan: number;
    pengeluaran: number;
    saldoAkhir: number;
    entries: { description: string; amount: number; type: 'in' | 'out' }[];
}

/**
 * Calculates current Friday finance summary numbers.
 */
export function getJumatFinanceSummary(settings: JumatSettings, targetDate?: string): JumatFinanceSummary {
    const { keuangan } = settings;
    const activeDate = targetDate || keuangan.selectedDate || new Date().toISOString().split('T')[0];

    let runningSaldo = keuangan.saldoAwal || 0;
    const sortedDates = Object.keys(keuangan.records || {}).sort();
    for (const d of sortedDates) {
        if (d >= activeDate) break;
        const rec = keuangan.records[d] || { pemasukan: 0, pengeluaran: 0 };
        runningSaldo += (rec.pemasukan - rec.pengeluaran);
    }

    const currentRecord = keuangan.records?.[activeDate] || { pemasukan: 0, pengeluaran: 0, entries: [] };
    const saldoAwal = runningSaldo;
    const pemasukan = currentRecord.pemasukan || 0;
    const pengeluaran = currentRecord.pengeluaran || 0;
    const saldoAkhir = saldoAwal + pemasukan - pengeluaran;

    let formattedDate = activeDate;
    try {
        formattedDate = format(new Date(activeDate), 'EEEE, dd MMMM yyyy', { locale: id });
    } catch {
        formattedDate = activeDate;
    }

    return {
        date: activeDate,
        formattedDate,
        saldoAwal,
        pemasukan,
        pengeluaran,
        saldoAkhir,
        entries: (currentRecord.entries || []).map(e => ({
            description: e.description,
            amount: e.amount,
            type: e.type
        }))
    };
}

/**
 * Generates the QR payload (either Direct Text Summary or Custom URL).
 */
export function generateJumatFinanceQrPayload(
    settings: JumatSettings,
    brandName: string = 'Masjid Babul Gaffar',
    targetDate?: string
): { payload: string; isUrl: boolean; summary: JumatFinanceSummary } {
    const summary = getJumatFinanceSummary(settings, targetDate);
    const { keuangan } = settings;

    if (keuangan.qrType === 'custom_url' && keuangan.qrCustomUrl && keuangan.qrCustomUrl.trim()) {
        return {
            payload: keuangan.qrCustomUrl.trim(),
            isUrl: true,
            summary
        };
    }

    const formatRp = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

    const lines: string[] = [
        `=== LAPORAN KAS JUM'AT ===`,
        `${brandName}`,
        `Hari: ${summary.formattedDate}`,
        `===========================`,
        `• Saldo Lalu    : ${formatRp(summary.saldoAwal)}`,
        `• Pemasukan     : ${formatRp(summary.pemasukan)}`,
        `• Pengeluaran   : ${formatRp(summary.pengeluaran)}`,
        `• Saldo Akhir   : ${formatRp(summary.saldoAkhir)}`,
        `---------------------------`
    ];

    if (summary.entries.length > 0) {
        lines.push(`Rincian Transaksi:`);
        // Limit to 8 most relevant entries to keep QR density comfortable to scan
        summary.entries.slice(0, 8).forEach(entry => {
            const prefix = entry.type === 'in' ? '(+) ' : '(-) ';
            lines.push(`${prefix}${entry.description}: ${formatRp(entry.amount)}`);
        });
        if (summary.entries.length > 8) {
            lines.push(`... dan ${summary.entries.length - 8} transaksi lainnya.`);
        }
        lines.push(`---------------------------`);
    }

    lines.push(`Jazakumullahu Khairan Katsiran.`);
    lines.push(`Semoga Menjadi Amal Jariyah.`);

    return {
        payload: lines.join('\n'),
        isUrl: false,
        summary
    };
}
