export interface FinancialData {
    balance: number;
    income: number;
    expense: number;
    lastUpdated: string;
    recentTransactions: {
        date: string;
        description: string;
        amount: number;
        type: 'in' | 'out';
    }[];
}

/**
 * Converts various Google Sheets URLs (pubhtml, edit, view, or wrapped in a web report ?data= parameter) to a direct CSV export URL.
 */
export function convertGoogleSheetUrl(rawUrl: string): string {
    let url = (rawUrl || '').trim();
    if (!url) return '';

    // If the user pasted a web report URL containing ?data=<encoded_google_sheet_url>, extract it
    if (!url.includes('docs.google.com/spreadsheets') && /[?&]data=([^&]+)/.test(url)) {
        const match = url.match(/[?&]data=([^&]+)/);
        if (match && match[1]) {
            try {
                const decoded = decodeURIComponent(match[1]);
                if (decoded.includes('docs.google.com/spreadsheets')) {
                    url = decoded.trim();
                }
            } catch {
                // ignore decode error
            }
        }
    }

    if (url.includes('docs.google.com/spreadsheets')) {
        let gid = '';
        const gidMatch = url.match(/[?&#]gid=([0-9]+)/);
        if (gidMatch) {
            gid = gidMatch[1];
        }

        // Case A: Published to web (/pubhtml or /pub)
        if (url.includes('/pubhtml') || url.includes('/pub')) {
            let base = url.split(/[?#]/)[0];
            if (base.endsWith('/pubhtml')) {
                base = base.replace(/\/pubhtml$/, '/pub');
            }
            const params = new URLSearchParams();
            params.set('output', 'csv');
            if (gid) params.set('gid', gid);
            params.set('single', 'true');
            return `${base}?${params.toString()}`;
        }

        // Case B: Standard edit or view link: /spreadsheets/d/<ID>/...
        const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
        if (idMatch) {
            const sheetId = idMatch[1];
            let exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
            if (gid) {
                exportUrl += `&gid=${gid}`;
            }
            return exportUrl;
        }
    }

    return url;
}

/**
 * Robust number parser for Indonesian and international Google Sheets currency/numbers.
 * Handles formats like:
 * - "Rp 1.500.000,00" -> 1500000
 * - "1.500.000,50" -> 1500000.5
 * - "1,500,000.00" -> 1500000
 * - "Rp. 2.500.000" -> 2500000
 * - "(50.000)" -> -50000
 * - "-15000" -> -15000
 */
export function parseIndonesianNumber(val: unknown): number {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    let str = String(val).trim();
    if (!str) return 0;

    const isNegative = str.includes('-') || (str.startsWith('(') && str.endsWith(')'));
    str = str.replace(/[^\d.,]/g, '');
    if (!str) return 0;

    const hasComma = str.includes(',');
    const hasDot = str.includes('.');

    let num = 0;
    if (hasComma && hasDot) {
        const lastComma = str.lastIndexOf(',');
        const lastDot = str.lastIndexOf('.');
        if (lastComma > lastDot) {
            // Indonesian format: 1.500.000,00
            str = str.replace(/\./g, '').replace(',', '.');
        } else {
            // US format: 1,500,000.00
            str = str.replace(/,/g, '');
        }
        num = parseFloat(str);
    } else if (hasComma) {
        const parts = str.split(',');
        if (parts.length > 2) {
            // Multiple commas: 1,000,000
            num = parseFloat(str.replace(/,/g, ''));
        } else if (parts[1].length === 3) {
            // 1,000
            num = parseFloat(str.replace(/,/g, ''));
        } else if (parts[1].length === 2 && parts[1] === '00') {
            // 50000,00 -> decimal cents zero
            num = parseFloat(parts[0]);
        } else {
            // 50,5
            num = parseFloat(parts[0] + '.' + parts[1]);
        }
    } else if (hasDot) {
        const parts = str.split('.');
        if (parts.length > 2) {
            // Multiple dots: 1.000.000
            num = parseFloat(str.replace(/\./g, ''));
        } else if (parts[1].length === 3) {
            // 10.000
            num = parseFloat(str.replace(/\./g, ''));
        } else if (parts[1].length === 2 && parts[1] === '00') {
            // 50000.00
            num = parseFloat(parts[0]);
        } else {
            // 10.5
            num = parseFloat(str);
        }
    } else {
        num = parseFloat(str);
    }

    if (isNaN(num)) return 0;
    return isNegative ? -num : num;
}

/**
 * Detect CSV delimiter (semicolon, tab, or comma).
 */
export function detectDelimiter(csvText: string): string {
    const lines = csvText.split('\n').filter(l => l.trim()).slice(0, 10);
    let semicolons = 0;
    let commas = 0;
    let tabs = 0;
    for (const line of lines) {
        semicolons += (line.match(/;/g) || []).length;
        commas += (line.match(/,/g) || []).length;
        tabs += (line.match(/\t/g) || []).length;
    }
    if (semicolons > commas && semicolons > tabs) return ';';
    if (tabs > commas && tabs > semicolons) return '\t';
    return ',';
}

/**
 * Split a CSV line respecting quoted values.
 */
export function splitCsvLine(line: string, delimiter: string): string[] {
    const pattern = new RegExp(`${delimiter}(?=(?:(?:[^"]*"){2})*[^"]*$)`);
    return line.split(pattern).map(c => c.replace(/^["']|["']$/g, '').replace(/""/g, '"').trim());
}

/**
 * Parses financial CSV text into structured FinancialData.
 * Supports:
 * 1. Transaction tables with headers (Tanggal, Keterangan/Uraian, Masuk/Debet, Keluar/Kredit, Saldo).
 * 2. Tables with 'No' columns.
 * 3. Title/header metadata rows.
 * 4. Saldo Awal rows.
 * 5. Summary / Total rows without doubling sums.
 * 6. Key-Value summary sheets (Saldo Awal, Pemasukan, Pengeluaran, Saldo Kas).
 */
export function parseFinancialCsv(csvText: string): FinancialData {
    const lines = csvText.split('\n').map(l => l.trim()).filter(l => l);
    if (lines.length === 0) {
        return {
            balance: 0,
            income: 0,
            expense: 0,
            lastUpdated: new Date().toLocaleDateString('id-ID'),
            recentTransactions: []
        };
    }

    const delimiter = detectDelimiter(csvText);
    const rows = lines.map(l => splitCsvLine(l, delimiter));

    // 1. Check if Key-Value summary format (e.g. Saldo Awal, Total Masuk, Total Keluar, Saldo Kas)
    let isSummary = false;
    let summarySaldoAwal = 0;
    let summaryIncome = 0;
    let summaryExpense = 0;
    let summaryBalance: number | null = null;

    for (const r of rows) {
        if (r.length < 2) continue;
        const key = (r[0] || '').toLowerCase().trim();
        const val = parseIndonesianNumber(r[1]);
        if (key.match(/saldo\s*(kas)?\s*(awal|lalu|kemarin|sebelumnya)/i)) {
            summarySaldoAwal = val;
            isSummary = true;
        } else if (key.match(/(total\s*)?(pemasukan|penerimaan|masuk|infaq|in)/i)) {
            summaryIncome = val;
            isSummary = true;
        } else if (key.match(/(total\s*)?(pengeluaran|keluar|biaya|beban|out)/i)) {
            summaryExpense = val;
            isSummary = true;
        } else if (key.match(/(saldo\s*(kas)?\s*(akhir|saat\s*ini|sekarang|netto)|total\s*saldo)/i)) {
            summaryBalance = val;
            isSummary = true;
        }
    }

    if (isSummary && (summaryIncome > 0 || summaryExpense > 0 || summaryBalance !== null)) {
        const finalBalance = summaryBalance !== null ? summaryBalance : (summarySaldoAwal + summaryIncome - summaryExpense);
        return {
            balance: finalBalance,
            income: summaryIncome,
            expense: summaryExpense,
            lastUpdated: new Date().toLocaleDateString('id-ID'),
            recentTransactions: []
        };
    }

    // 2. Find header row for table format
    let headerIdx = -1;
    let colMap = { date: -1, desc: -1, in: -1, out: -1, balance: -1 };

    for (let i = 0; i < Math.min(rows.length, 10); i++) {
        const r = rows[i].map(c => c.toLowerCase().trim());
        let inIdx = -1, outIdx = -1, descIdx = -1, dateIdx = -1, balIdx = -1;

        r.forEach((cell, idx) => {
            if (/^(tgl|tanggal|date)$/i.test(cell) || cell.includes('tanggal')) dateIdx = idx;
            else if (/^(keterangan|uraian|deskripsi|rincian|perincian|transaksi|description|ket)$/i.test(cell) || cell.includes('keterangan') || cell.includes('uraian') || cell.includes('deskripsi')) descIdx = idx;
            else if (/^(masuk|pemasukan|penerimaan|debet|debit|income|in)$/i.test(cell) || cell.includes('masuk') || cell.includes('penerimaan')) inIdx = idx;
            else if (/^(keluar|pengeluaran|kredit|credit|expense|out)$/i.test(cell) || cell.includes('keluar') || cell.includes('pengeluaran')) outIdx = idx;
            else if (/^(saldo|balance|sisa)$/i.test(cell) || cell.includes('saldo')) balIdx = idx;
        });

        if ((inIdx !== -1 && outIdx !== -1) || (descIdx !== -1 && inIdx !== -1)) {
            headerIdx = i;
            colMap = { date: dateIdx, desc: descIdx, in: inIdx, out: outIdx, balance: balIdx };
            break;
        }
    }

    // Default column fallback if no explicit header
    if (headerIdx === -1) {
        headerIdx = 0;
        if (rows[0] && rows[0].length >= 5) {
            colMap = { date: 1, desc: 2, in: 3, out: 4, balance: 5 };
        } else {
            colMap = { date: 0, desc: 1, in: 2, out: 3, balance: -1 };
        }
    }

    const dataRows = rows.slice(headerIdx + 1);
    const transactions: FinancialData['recentTransactions'] = [];
    let saldoAwal = 0;
    let lastRowBalance: number | null = null;
    let totalIncome = 0;
    let totalExpense = 0;
    let hasExplicitTotal = false;

    for (const r of dataRows) {
        if (!r || r.length === 0 || r.every(c => !c.trim())) continue;

        const dateStr = colMap.date >= 0 ? r[colMap.date] || '' : '';
        const descStr = colMap.desc >= 0 ? r[colMap.desc] || '' : (r[1] || '');
        const inVal = colMap.in >= 0 ? parseIndonesianNumber(r[colMap.in]) : 0;
        const outVal = colMap.out >= 0 ? parseIndonesianNumber(r[colMap.out]) : 0;
        const balVal = colMap.balance >= 0 ? parseIndonesianNumber(r[colMap.balance]) : null;

        const descLower = descStr.toLowerCase().trim();

        // Check Saldo Awal ONLY when the table has a dedicated Saldo column (colMap.balance !== -1).
        // In 4-column sheets (Tanggal, Deskripsi, Penerimaan, Pengeluaran) like the Netlify report template,
        // "Saldo Awal ..." is entered in the Penerimaan column and counted in Total Penerimaan.
        if (colMap.balance !== -1 && descLower.match(/saldo\s*(kas)?\s*(awal|lalu|kemarin|sebelumnya)/i)) {
            saldoAwal = inVal > 0 ? inVal : (balVal !== null && balVal !== 0 ? balVal : outVal);
            if (balVal !== null && balVal !== 0) lastRowBalance = balVal;
            continue;
        }

        // Check Total / Summary row
        if (descLower.match(/^(total|jumlah|subtotal|rekapitulasi|akumulasi|saldo\s*akhir)/i)) {
            hasExplicitTotal = true;
            if (inVal > 0) totalIncome = inVal;
            if (outVal > 0) totalExpense = outVal;
            if (balVal !== null && balVal !== 0) lastRowBalance = balVal;
            continue;
        }

        if (balVal !== null && !isNaN(balVal) && r[colMap.balance]?.trim()) {
            lastRowBalance = balVal;
        }

        if (inVal > 0) {
            transactions.push({ date: dateStr, description: descStr, amount: inVal, type: 'in' });
        }
        if (outVal > 0) {
            transactions.push({ date: dateStr, description: descStr, amount: outVal, type: 'out' });
        }
    }

    if (!hasExplicitTotal) {
        totalIncome = transactions.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
        totalExpense = transactions.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);
    }

    const calculatedBalance = saldoAwal + totalIncome - totalExpense;
    const finalBalance = (lastRowBalance !== null && !isNaN(lastRowBalance)) ? lastRowBalance : calculatedBalance;

    return {
        balance: finalBalance,
        income: totalIncome,
        expense: totalExpense,
        lastUpdated: new Date().toLocaleDateString('id-ID'),
        recentTransactions: transactions.slice(-5).reverse()
    };
}

/**
 * Parses financial JSON data (supports both English and Indonesian field names).
 */
export function parseFinancialJson(json: any): FinancialData {
    const root = json.data || json.result || json;
    const balance = parseIndonesianNumber(root.balance ?? root.saldo ?? root.totalSaldo ?? root.saldoAkhir ?? root.saldo_akhir ?? root.saldoKas ?? 0);
    const income = parseIndonesianNumber(root.income ?? root.pemasukan ?? root.penerimaan ?? root.totalPemasukan ?? root.total_pemasukan ?? root.masuk ?? 0);
    const expense = parseIndonesianNumber(root.expense ?? root.pengeluaran ?? root.totalPengeluaran ?? root.total_pengeluaran ?? root.keluar ?? 0);
    const lastUpdated = root.lastUpdated || root.last_updated || root.updatedAt || root.tanggal || new Date().toLocaleDateString('id-ID');
    const recentTransactions = Array.isArray(root.recentTransactions || root.transactions || root.transaksi)
        ? (root.recentTransactions || root.transactions || root.transaksi).map((t: any) => ({
            date: t.date || t.tanggal || '',
            description: t.description || t.keterangan || t.uraian || '',
            amount: parseIndonesianNumber(t.amount || t.jumlah || t.nominal || 0),
            type: (t.type === 'out' || t.tipe === 'out' || t.tipe === 'keluar' || t.type === 'keluar') ? 'out' : 'in'
        }))
        : [];

    return {
        balance: (balance === 0 && (income > 0 || expense > 0)) ? (income - expense) : balance,
        income,
        expense,
        lastUpdated,
        recentTransactions
    };
}

/**
 * Raw text fetcher that uses Tauri backend (`fetch_online_csv`) when available to avoid
 * Android WebView CORS / HTTP 307 redirect issues, falling back to browser `fetch()`.
 */
async function fetchUrlText(finalUrl: string): Promise<string> {
    const isTauri = typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
    if (isTauri) {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const text = await invoke<string>('fetch_online_csv', { url: finalUrl });
            if (text && text.trim()) {
                return text;
            }
        } catch (err) {
            console.warn('Tauri fetch_online_csv failed, falling back to browser fetch:', err);
        }
    }

    const response = await fetch(finalUrl, {
        cache: 'no-store',
        headers: {
            'Accept': 'text/csv, text/plain, application/json, */*'
        }
    });

    if (!response.ok) {
        throw new Error(`Gagal memuat data (HTTP ${response.status} ${response.statusText})`);
    }

    return await response.text();
}

/**
 * Fetches and parses financial data from Google Sheets or JSON API.
 */
export async function fetchOnlineFinancialData(url: string): Promise<FinancialData> {
    if (!url || !url.trim()) {
        throw new Error('URL Google Sheets belum diisi.');
    }

    let finalUrl = convertGoogleSheetUrl(url);
    const cacheBuster = `_cb=${Date.now()}`;
    finalUrl += (finalUrl.includes('?') ? '&' : '?') + cacheBuster;

    const text = await fetchUrlText(finalUrl);
    const trimmed = text.trim();

    if (!trimmed) {
        throw new Error('Data dari Google Sheets kosong.');
    }

    // Check if JSON
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
            const json = JSON.parse(trimmed);
            return parseFinancialJson(json);
        } catch {
            // If JSON parse fails, fallback to CSV parsing
        }
    }

    // Check if response is HTML error page (e.g. Google Login redirect or private sheet)
    if (trimmed.startsWith('<!DOCTYPE html>') || trimmed.startsWith('<html')) {
        if (trimmed.includes('Sign in') || trimmed.includes('accounts.google.com')) {
            throw new Error('Spreadsheet bersifat privat (butuh login). Silakan publish ke web: File > Share > Publish to web.');
        }
        throw new Error('Google Sheets mengembalikan halaman web (HTML), bukan CSV. Pastikan gunakan link Publish to Web format CSV.');
    }

    return parseFinancialCsv(text);
}
