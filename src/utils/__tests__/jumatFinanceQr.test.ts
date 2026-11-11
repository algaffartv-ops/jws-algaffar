import { describe, it, expect } from 'vitest';
import { generateJumatFinanceQrPayload, getJumatFinanceSummary } from '../jumatFinanceQr';
import { DEFAULT_JUMAT_SETTINGS } from '../../types/appState';

describe('jumatFinanceQr utils', () => {
    it('calculates summary correctly with entries', () => {
        const settings = {
            ...DEFAULT_JUMAT_SETTINGS,
            keuangan: {
                saldoAwal: 1000000,
                selectedDate: '2026-11-06',
                records: {
                    '2026-11-06': {
                        pemasukan: 500000,
                        pengeluaran: 200000,
                        entries: [
                            { id: '1', description: 'Kotak Infaq Tromol', amount: 500000, type: 'in' as const },
                            { id: '2', description: 'Honor Khotib', amount: 200000, type: 'out' as const }
                        ]
                    }
                }
            }
        };

        const summary = getJumatFinanceSummary(settings, '2026-11-06');
        expect(summary.saldoAwal).toBe(1000000);
        expect(summary.pemasukan).toBe(500000);
        expect(summary.pengeluaran).toBe(200000);
        expect(summary.saldoAkhir).toBe(1300000);
        expect(summary.entries.length).toBe(2);
    });

    it('generates direct offline text summary payload', () => {
        const settings = {
            ...DEFAULT_JUMAT_SETTINGS,
            keuangan: {
                saldoAwal: 1000000,
                selectedDate: '2026-11-06',
                qrType: 'text_summary' as const,
                records: {
                    '2026-11-06': {
                        pemasukan: 500000,
                        pengeluaran: 200000,
                        entries: [
                            { id: '1', description: 'Kotak Infaq Tromol', amount: 500000, type: 'in' as const },
                            { id: '2', description: 'Honor Khotib', amount: 200000, type: 'out' as const }
                        ]
                    }
                }
            }
        };

        const { payload, isUrl } = generateJumatFinanceQrPayload(settings, 'Masjid Al-Gaffar', '2026-11-06');
        expect(isUrl).toBe(false);
        expect(payload).toContain("LAPORAN KAS JUM'AT");
        expect(payload).toContain('Masjid Al-Gaffar');
        expect(payload).toContain('Kotak Infaq Tromol');
        expect(payload).toContain('Honor Khotib');
        expect(payload).toContain('Saldo Akhir');
    });

    it('generates custom URL payload when qrType is custom_url', () => {
        const settings = {
            ...DEFAULT_JUMAT_SETTINGS,
            keuangan: {
                saldoAwal: 1000000,
                selectedDate: '2026-11-06',
                qrType: 'custom_url' as const,
                qrCustomUrl: 'https://al-gaffar.com/laporan-jumat.pdf',
                records: {}
            }
        };

        const { payload, isUrl } = generateJumatFinanceQrPayload(settings, 'Masjid Al-Gaffar', '2026-11-06');
        expect(isUrl).toBe(true);
        expect(payload).toBe('https://al-gaffar.com/laporan-jumat.pdf');
    });
});
