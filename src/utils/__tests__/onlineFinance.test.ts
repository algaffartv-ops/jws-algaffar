import { describe, it, expect } from 'vitest';
import {
    convertGoogleSheetUrl,
    parseIndonesianNumber,
    detectDelimiter,
    parseFinancialCsv,
    parseFinancialJson
} from '../onlineFinance';

describe('onlineFinance utils', () => {
    describe('convertGoogleSheetUrl', () => {
        it('should convert /pubhtml to /pub with output=csv', () => {
            const url = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR123/pubhtml';
            expect(convertGoogleSheetUrl(url)).toBe('https://docs.google.com/spreadsheets/d/e/2PACX-1vR123/pub?output=csv&single=true');
        });

        it('should preserve gid when converting /pubhtml?gid=123', () => {
            const url = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR123/pubhtml?gid=987654&single=true';
            expect(convertGoogleSheetUrl(url)).toBe('https://docs.google.com/spreadsheets/d/e/2PACX-1vR123/pub?output=csv&gid=987654&single=true');
        });

        it('should convert /edit links to /export?format=csv with gid', () => {
            const url = 'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=12345';
            expect(convertGoogleSheetUrl(url)).toBe('https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/export?format=csv&gid=12345');
        });

        it('should leave non-google URLs untouched', () => {
            const url = 'https://api.mychurch.com/finance.json';
            expect(convertGoogleSheetUrl(url)).toBe('https://api.mychurch.com/finance.json');
        });
    });

    describe('parseIndonesianNumber', () => {
        it('should parse Indonesian currency formats with dot as thousand separator and comma as decimal', () => {
            expect(parseIndonesianNumber('Rp 1.500.000,00')).toBe(1500000);
            expect(parseIndonesianNumber('1.500.000,50')).toBe(1500000.5);
            expect(parseIndonesianNumber('Rp. 2.500.000')).toBe(2500000);
            expect(parseIndonesianNumber('15.000')).toBe(15000);
        });

        it('should parse US currency format with comma as thousand and dot as decimal', () => {
            expect(parseIndonesianNumber('1,500,000.00')).toBe(1500000);
            expect(parseIndonesianNumber('15,000')).toBe(15000);
        });

        it('should parse accounting negatives with parentheses and minus', () => {
            expect(parseIndonesianNumber('(50.000)')).toBe(-50000);
            expect(parseIndonesianNumber('- Rp 100.000,00')).toBe(-100000);
        });

        it('should parse zero and empty correctly', () => {
            expect(parseIndonesianNumber('')).toBe(0);
            expect(parseIndonesianNumber('Rp 0')).toBe(0);
        });
    });

    describe('detectDelimiter', () => {
        it('should detect semicolon delimiter', () => {
            const csv = 'No;Tanggal;Uraian;Pemasukan;Pengeluaran\n1;01/01/2026;Kas;1000;0';
            expect(detectDelimiter(csv)).toBe(';');
        });

        it('should detect comma delimiter', () => {
            const csv = 'Tanggal,Keterangan,Masuk,Keluar\n01/01/2026,Kas,1000,0';
            expect(detectDelimiter(csv)).toBe(',');
        });
    });

    describe('parseFinancialCsv', () => {
        it('should parse Indonesian semicolon table with Saldo Awal, No column, and Total row', () => {
            const csv = `LAPORAN KEUANGAN MASJID
No;Tanggal;Uraian;Pemasukan;Pengeluaran;Saldo
;01/10/2024;Saldo Awal;Rp 10.000.000;;Rp 10.000.000
1;04/10/2024;Infaq Kotak Amal Jum'at;Rp 2.500.000;;Rp 12.500.000
2;06/10/2024;Biaya Kebersihan & Listrik;;Rp 500.000;Rp 12.000.000
;31/10/2024;TOTAL;Rp 2.500.000;Rp 500.000;Rp 12.000.000`;

            const result = parseFinancialCsv(csv);
            expect(result.income).toBe(2500000);
            expect(result.expense).toBe(500000);
            expect(result.balance).toBe(12000000);
            expect(result.recentTransactions.length).toBe(2);
        });

        it('should parse standard 4-column CSV with commas', () => {
            const csv = `Tanggal,Keterangan,Masuk,Keluar
01/11/2024,Infaq Subuh,500000,0
02/11/2024,Beli Perlengkapan,0,50000`;

            const result = parseFinancialCsv(csv);
            expect(result.income).toBe(500000);
            expect(result.expense).toBe(50000);
            expect(result.balance).toBe(450000);
            expect(result.recentTransactions.length).toBe(2);
        });

        it('should parse summary Key-Value format', () => {
            const csv = `Kategori,Nilai
Saldo Awal,"Rp 20.000.000,00"
Total Penerimaan,"Rp 8.000.000,00"
Total Pengeluaran,"Rp 3.000.000,00"
Saldo Kas Akhir,"Rp 25.000.000,00"`;

            const result = parseFinancialCsv(csv);
            expect(result.income).toBe(8000000);
            expect(result.expense).toBe(3000000);
            expect(result.balance).toBe(25000000);
        });

        it('should parse Masjid Babul Gaffar 4-column Google Sheet matching Netlify report', () => {
            const csv = `Tanggal,Deskripsi,Penerimaan,Pengeluaran
2024-03-01,Saldo Awal Maret,15.000.000,0
2024-03-08,Infaq Kotak Jum'at,3.500.000,0
2024-03-10,Bayar Listrik & Token,0,750.000
2024-03-12,Sedekah Hamba Allah,1.000.000,0
2024-03-14,Perbaikan AC Masjid,0,1.200.000
2024-03-15,Pembelian Keset Sebelah Utara,,250.000`;

            const result = parseFinancialCsv(csv);
            expect(result.income).toBe(19500000);
            expect(result.expense).toBe(2200000);
            expect(result.balance).toBe(17300000);
        });

        it('should extract Google Sheet CSV export URL even when given a Netlify report wrapper URL', () => {
            const netlifyUrl = 'https://charming-lily-4e4270.netlify.app/?data=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F1wBdN9ylEZSzN7hHe8_BkYRT0BGNFUbnJG1v9F3_uwIE%2Fedit%3Fusp%3Dsharing&nama=BABUL+GAFFAR&rek=Bank+Muamalat+86776543&an=DKM+Masjid';
            expect(convertGoogleSheetUrl(netlifyUrl)).toBe('https://docs.google.com/spreadsheets/d/1wBdN9ylEZSzN7hHe8_BkYRT0BGNFUbnJG1v9F3_uwIE/export?format=csv');
        });
    });

    describe('parseFinancialJson', () => {
        it('should parse Indonesian keys in JSON', () => {
            const json = {
                saldo: '15.000.000',
                pemasukan: '5.000.000',
                pengeluaran: '1.000.000',
                tanggal: '2026-11-09'
            };
            const result = parseFinancialJson(json);
            expect(result.balance).toBe(15000000);
            expect(result.income).toBe(5000000);
            expect(result.expense).toBe(1000000);
            expect(result.lastUpdated).toBe('2026-11-09');
        });
    });
});
