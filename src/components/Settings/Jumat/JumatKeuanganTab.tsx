import React, { useState, useMemo, useCallback } from 'react';
import {
    Wallet,
    Plus,
    Landmark,
    Trash2,
    Receipt,
    ChevronUp,
    ChevronDown,
    Calendar,
    History,
    Globe,
    Edit3,
    AlertCircle,
    QrCode,
    Download,
    ExternalLink,
    WifiOff,
    FileText,
    CheckCircle2,
} from 'lucide-react';
import QRCode from 'react-qr-code';
import { useAppState } from '../../../contexts/AppStateContext';
import { useToast } from '../../../contexts/ToastContext';
import { JumatSettings } from '../../../types/appState';
import { findEffectiveJumatKeuanganDate } from '../../../contexts/appState/helpers';
import { generateJumatFinanceQrPayload } from '../../../utils/jumatFinanceQr';
import { downloadQrSvgAsPng } from '../../../utils/qrExport';
import { FinanceTableJumat } from '../FinanceTableJumat';
import DebouncedTextInput from '../Shared/DebouncedTextInput';
import { CurrencyInput } from '../../ui';

export interface JumatKeuanganTabProps {
    jumat: JumatSettings;
    onUpdateJumat: (updates: Partial<JumatSettings>) => void;
}

export const JumatKeuanganTab: React.FC<JumatKeuanganTabProps> = ({ jumat, onUpdateJumat }) => {
    const { settings, setSettings } = useAppState();
    const { showToast } = useToast();

    const [entryDesc, setEntryDesc] = useState('');
    const [entryAmount, setEntryAmount] = useState(0);
    const [entryType, setEntryType] = useState<'in' | 'out'>('in');
    const [showTextPreview, setShowTextPreview] = useState(false);

    const now = useMemo(() => new Date(), []);
    const effectiveKeuanganOnTV = useMemo(
        () => findEffectiveJumatKeuanganDate(jumat.keuangan.records, now),
        [jumat.keuangan.records, now]
    );

    const hasQrSlide = useMemo(
        () => settings.slides.slides?.some((s) => s.type === 'qr_jumat'),
        [settings.slides.slides]
    );

    const qrData = useMemo(
        () => generateJumatFinanceQrPayload(jumat, settings.brand?.name || 'Masjid', jumat.keuangan.selectedDate),
        [jumat, settings.brand?.name]
    );

    const handleToggleQrSlide = useCallback(() => {
        if (hasQrSlide) {
            setSettings((prev) => ({
                ...prev,
                slides: {
                    ...prev.slides,
                    slides: prev.slides.slides.filter((s) => s.type !== 'qr_jumat'),
                },
            }));
            showToast("Slide QR Kas Jum'at dihapus dari rotasi.", 'info');
        } else {
            const newSlide = {
                id: `qr_jumat_${Date.now()}`,
                type: 'qr_jumat' as const,
                content: '',
                duration: 15,
                enabled: true,
                showInFullscreen: true,
                showInArea: false,
                showInRamadhan: false,
                showInIdulFitri: false,
                showInIdulAdha: false,
                showInJumat: true,
            };
            setSettings((prev) => ({
                ...prev,
                slides: {
                    ...prev.slides,
                    slides: [...prev.slides.slides, newSlide],
                },
            }));
            showToast("Slide QR Kas Jum'at berhasil ditambahkan ke rotasi Jum'at!", 'success');
        }
    }, [hasQrSlide, setSettings, showToast]);

    const downloadJumatQr = useCallback(() => {
        downloadQrSvgAsPng({
            elementId: 'preview-qr-jumat',
            filename: `QR_KAS_JUMAT_${jumat.keuangan.selectedDate}.png`,
            title: "LAPORAN KAS JUM'AT",
            subtitle: `${settings.brand?.name || 'Masjid Babul Gaffar'} • Jum'at, ${jumat.keuangan.selectedDate}`,
            subtitleColor: '#047857',
            footer: 'Scan kamera HP untuk rincian kas langsung tanpa internet',
            onSuccess: () => showToast('Download Berhasil! Gambar QR Code telah disimpan.', 'success'),
            onError: (msg) => showToast(msg, 'error'),
        });
    }, [settings.brand?.name, jumat.keuangan.selectedDate, showToast]);

    const handleAddJournalEntry = () => {
        if (!entryDesc || entryAmount <= 0) return;

        const date = jumat.keuangan.selectedDate;
        const currentRecord = jumat.keuangan.records?.[date] || { pemasukan: 0, pengeluaran: 0, entries: [] };

        const newEntry = {
            id: Date.now().toString(),
            description: entryDesc,
            amount: entryAmount,
            type: entryType,
        };

        const newEntries = [...(currentRecord.entries || []), newEntry];
        const totalIn = newEntries.filter((e) => e.type === 'in').reduce((sum, e) => sum + e.amount, 0);
        const totalOut = newEntries.filter((e) => e.type === 'out').reduce((sum, e) => sum + e.amount, 0);

        onUpdateJumat({
            keuangan: {
                ...jumat.keuangan,
                records: {
                    ...jumat.keuangan.records,
                    [date]: {
                        ...currentRecord,
                        pemasukan: totalIn,
                        pengeluaran: totalOut,
                        entries: newEntries,
                    },
                },
            },
        });

        setEntryDesc('');
        setEntryAmount(0);
    };

    const handleRemoveJournalEntry = (entryId: string) => {
        const date = jumat.keuangan.selectedDate;
        const currentRecord = jumat.keuangan.records?.[date];
        if (!currentRecord || !currentRecord.entries) return;

        const newEntries = currentRecord.entries.filter((e) => e.id !== entryId);
        const totalIn = newEntries.filter((e) => e.type === 'in').reduce((sum, e) => sum + e.amount, 0);
        const totalOut = newEntries.filter((e) => e.type === 'out').reduce((sum, e) => sum + e.amount, 0);

        onUpdateJumat({
            keuangan: {
                ...jumat.keuangan,
                records: {
                    ...jumat.keuangan.records,
                    [date]: {
                        ...currentRecord,
                        pemasukan: totalIn,
                        pengeluaran: totalOut,
                        entries: newEntries,
                    },
                },
            },
        });
    };

    const handleDeleteRecord = (date: string) => {
        const newRecords = { ...jumat.keuangan.records };
        delete newRecords[date];
        onUpdateJumat({
            keuangan: {
                ...jumat.keuangan,
                records: newRecords,
            },
        });
    };

    const handleStepDate = (days: number) => {
        const current = new Date(jumat.keuangan.selectedDate);
        current.setDate(current.getDate() + days);
        const dateStr = current.toISOString().split('T')[0];
        onUpdateJumat({ keuangan: { ...jumat.keuangan, selectedDate: dateStr } });
    };

    // Calculate dynamic balance chain
    const financeRows = useMemo(() => {
        let runningSaldo = jumat.keuangan.saldoAwal;
        const dates = Object.keys(jumat.keuangan.records || {}).sort();
        const allDates = [...new Set([...dates, jumat.keuangan.selectedDate])].sort();

        return allDates.map((dateStr) => {
            const record = jumat.keuangan.records[dateStr] || { pemasukan: 0, pengeluaran: 0 };
            const saldoAwal = runningSaldo;
            const saldoAkhir = saldoAwal + record.pemasukan - record.pengeluaran;
            runningSaldo = saldoAkhir;
            return { date: dateStr, saldoAwal, saldoAkhir };
        });
    }, [jumat.keuangan.saldoAwal, jumat.keuangan.records, jumat.keuangan.selectedDate]);

    const currentFridayData = useMemo(
        () =>
            financeRows.find((r) => r.date === jumat.keuangan.selectedDate) || {
                saldoAwal: jumat.keuangan.saldoAwal,
                saldoAkhir: jumat.keuangan.saldoAwal,
            },
        [financeRows, jumat.keuangan.selectedDate, jumat.keuangan.saldoAwal]
    );

    const isFirstFriday = useMemo(() => {
        const dates = Object.keys(jumat.keuangan.records || {}).sort();
        return dates.length === 0 || jumat.keuangan.selectedDate <= dates[0];
    }, [jumat.keuangan.records, jumat.keuangan.selectedDate]);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Wallet className="w-6 h-6 text-[var(--color-accent)]" />
                    Laporan Kas Jum'at
                </h3>
            </div>

            {/* Data Source Selector */}
            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                <div>
                    <h4 className="text-base font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <Landmark className="w-5 h-5 text-[var(--color-accent)]" />
                        Sumber Data Kas Jum'at
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                        Pilih apakah data kas Jum'at diinput manual di TV atau mengambil data live dari Google Sheets.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                        type="button"
                        onClick={() => onUpdateJumat({ keuangan: { ...jumat.keuangan, source: 'manual' } })}
                        className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all ${
                            (jumat.keuangan.source || 'manual') === 'manual'
                                ? 'bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/30'
                                : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:bg-[var(--color-bg-primary)]/80 opacity-70'
                        }`}
                    >
                        <div
                            className={`p-2 rounded-lg ${
                                (jumat.keuangan.source || 'manual') === 'manual'
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-gray-500/20 text-gray-400'
                            }`}
                        >
                            <Edit3 className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="font-bold text-sm text-[var(--color-text-primary)] flex items-center gap-2">
                                Input Manual / Offline
                                {(jumat.keuangan.source || 'manual') === 'manual' && (
                                    <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-extrabold px-2 py-0.5 rounded-full uppercase">
                                        Aktif
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                                Diinput mingguan oleh marbot/bendahara via tabel jurnal di bawah. 100% aman tanpa butuh koneksi internet.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => onUpdateJumat({ keuangan: { ...jumat.keuangan, source: 'online' } })}
                        className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all ${
                            jumat.keuangan.source === 'online'
                                ? 'bg-blue-500/10 border-blue-500/50 ring-1 ring-blue-500/30'
                                : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:bg-[var(--color-bg-primary)]/80 opacity-70'
                        }`}
                    >
                        <div
                            className={`p-2 rounded-lg ${
                                jumat.keuangan.source === 'online'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-500/20 text-gray-400'
                            }`}
                        >
                            <Globe className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="font-bold text-sm text-[var(--color-text-primary)] flex items-center gap-2">
                                Ambil dari Google Sheets
                                {jumat.keuangan.source === 'online' && (
                                    <span className="text-[10px] bg-blue-500/20 text-blue-400 font-extrabold px-2 py-0.5 rounded-full uppercase">
                                        Aktif
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                                Mengambil otomatis dari URL spreadsheet di tab "Keuangan Online". Otomatis fallback ke data lokal jika koneksi terputus.
                            </p>
                        </div>
                    </button>
                </div>

                {jumat.keuangan.source === 'online' && !settings.onlineFinance?.enabled && (
                    <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl flex items-center gap-3 text-xs text-amber-300">
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        <span>
                            Perhatian: Modul "Keuangan Online" belum aktif. Silakan buka tab <strong>Keuangan Online</strong> untuk memasukkan URL Google Sheets dan mengaktifkannya.
                        </span>
                    </div>
                )}

                {/* Custom Title Input */}
                <div className="pt-3 border-t border-[var(--color-border)]">
                    <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block mb-1">
                        Judul Tampilan Slide Jum'at
                    </label>
                    <DebouncedTextInput
                        value={
                            jumat.keuangan.customTitle ||
                            (jumat.keuangan.source === 'online' ? 'Laporan Kas Masjid' : "Laporan Infaq Kas Jum'at")
                        }
                        onChange={(val) => onUpdateJumat({ keuangan: { ...jumat.keuangan, customTitle: val } })}
                        placeholder="Laporan Infaq Kas Jum'at"
                        className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] text-sm font-semibold"
                    />
                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">
                        Contoh: "Laporan Infaq Kas Jum'at", "Laporan Tromol Jum'at", atau "Laporan Kas Masjid".
                    </p>
                </div>
            </div>

            {/* QR Code Kas Jum'at Section */}
            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                    <div>
                        <h4 className="text-base font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                            <QrCode className="w-5 h-5 text-emerald-400" />
                            QR Code Kas Jum'at (Offline Transparansi)
                        </h4>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                            Jamaah dapat mengarahkan kamera HP ke QR Code di layar TV untuk melihat rincian kas langsung.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleToggleQrSlide}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                            hasQrSlide
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/40'
                                : 'bg-[var(--color-accent)] hover:opacity-90 text-white shadow-lg shadow-[var(--color-accent)]/20'
                        }`}
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {hasQrSlide ? '✓ Aktif di Slideshow TV (Klik untuk Hapus)' : '+ Tampilkan Slide QR di TV'}
                    </button>
                </div>

                {/* QR Mode & Preview Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                    <div className="flex flex-col items-center gap-3 bg-[var(--color-bg-primary)] p-5 rounded-2xl border border-[var(--color-border)] text-center">
                        <div className="p-4 bg-white rounded-2xl shadow-md border-2 border-emerald-500/20">
                            <QRCode
                                id="preview-qr-jumat"
                                value={qrData.payload}
                                size={180}
                                viewBox="0 0 256 256"
                                style={{ height: 'auto', maxWidth: '100%', width: '180px' }}
                                level="M"
                            />
                        </div>
                        <div className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                            {qrData.isUrl ? 'Tipe: Link Dokumen' : 'Tipe: Teks Ringkasan (100% Offline)'}
                        </div>
                        <button
                            type="button"
                            onClick={downloadJumatQr}
                            className="w-full py-2 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Unduh Gambar QR (PNG)
                        </button>
                    </div>

                    <div className="md:col-span-2 space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                                Format Konten QR Code
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => onUpdateJumat({ keuangan: { ...jumat.keuangan, qrType: 'text_summary' } })}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        (jumat.keuangan.qrType || 'text_summary') === 'text_summary'
                                            ? 'bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/30'
                                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] opacity-70'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 font-bold text-xs text-[var(--color-text-primary)]">
                                        <WifiOff className="w-4 h-4 text-emerald-400" />
                                        Teks Ringkasan (100% Offline)
                                    </div>
                                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">
                                        HP jamaah otomatis menampilkan rincian kas langsung tanpa butuh kuota internet sama sekali.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onUpdateJumat({ keuangan: { ...jumat.keuangan, qrType: 'custom_url' } })}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        jumat.keuangan.qrType === 'custom_url'
                                            ? 'bg-blue-500/10 border-blue-500/50 ring-1 ring-blue-500/30'
                                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] opacity-70'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 font-bold text-xs text-[var(--color-text-primary)]">
                                        <ExternalLink className="w-4 h-4 text-blue-400" />
                                        Custom Link / Dokumen Web
                                    </div>
                                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">
                                        Scan QR akan membuka tautan PDF, Google Drive, atau web transparansi kas masjid.
                                    </p>
                                </button>
                            </div>
                        </div>

                        {jumat.keuangan.qrType === 'custom_url' ? (
                            <div className="space-y-2 pt-2">
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                                    URL / Tautan Dokumen Kas
                                </label>
                                <DebouncedTextInput
                                    value={jumat.keuangan.qrCustomUrl || ''}
                                    onChange={(val) => onUpdateJumat({ keuangan: { ...jumat.keuangan, qrCustomUrl: val } })}
                                    placeholder="https://drive.google.com/... atau link web kas"
                                    className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] font-mono text-xs"
                                />
                            </div>
                        ) : (
                            <div className="space-y-2 pt-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                                        <FileText className="w-3.5 h-3.5 text-emerald-400" />
                                        Pratinjau Teks yang Muncul di HP Jamaah
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowTextPreview((prev) => !prev)}
                                        className="text-xs text-[var(--color-accent)] font-semibold hover:underline"
                                    >
                                        {showTextPreview ? 'Tutup Pratinjau' : 'Lihat Teks Lengkap'}
                                    </button>
                                </div>

                                {showTextPreview ? (
                                    <pre className="p-3 bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] text-[11px] font-mono text-emerald-300/90 whitespace-pre-wrap max-h-40 overflow-y-auto">
                                        {qrData.payload}
                                    </pre>
                                ) : (
                                    <p className="text-xs text-[var(--color-text-secondary)] italic bg-[var(--color-bg-primary)]/50 p-2.5 rounded-xl border border-[var(--color-border)]">
                                        * Teks ringkasan akan ter-update otomatis mengikuti angka Saldo Lalu, Pemasukan, Pengeluaran, dan Saldo Akhir Jum'at yang Anda pilih.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex items-center gap-3">
                <History className="w-5 h-5 text-amber-500" />
                <span className="font-bold text-amber-200">
                    {jumat.keuangan.source === 'online' ? 'Data Cadangan / Pembukuan Lokal Mingguan' : 'Input Data Jurnal Mingguan'}
                </span>
            </div>

            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                {/* Date Stepper & Initial Balance */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                            Pilih Tanggal Jum'at
                        </label>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleStepDate(-7)}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all shadow-sm"
                            >
                                <ChevronDown className="w-5 h-5" />
                            </button>
                            <div className="relative flex-1">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                                <input
                                    type="date"
                                    value={jumat.keuangan.selectedDate}
                                    onChange={(e) => {
                                        onUpdateJumat({ keuangan: { ...jumat.keuangan, selectedDate: e.target.value } });
                                        e.target.blur();
                                    }}
                                    className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] transition-all font-mono font-bold"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => handleStepDate(7)}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all shadow-sm"
                            >
                                <ChevronUp className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                            {isFirstFriday ? 'Saldo Awal Mutlak' : "Saldo Awal (Dari Jum'at Lalu)"}
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] font-bold">
                                Rp
                            </span>
                            <input
                                type="number"
                                value={currentFridayData.saldoAwal}
                                readOnly={!isFirstFriday}
                                onChange={(e) => {
                                    if (isFirstFriday) {
                                        onUpdateJumat({
                                            keuangan: { ...jumat.keuangan, saldoAwal: parseInt(e.target.value) || 0 },
                                        });
                                    }
                                }}
                                className={`w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] transition-all font-mono text-lg ${
                                    !isFirstFriday
                                        ? 'opacity-60 cursor-not-allowed bg-[var(--color-bg-secondary)]'
                                        : 'focus:ring-2 focus:ring-[var(--color-accent)]'
                                }`}
                            />
                            {!isFirstFriday && (
                                <p className="text-[10px] text-amber-500 mt-1 italic font-bold">
                                    * Saldo otomatis terhitung dari akumulasi minggu-minggu sebelumnya
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Add Entry Section */}
                <div className="pt-6 border-t border-[var(--color-border)] space-y-4">
                    <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                        <Plus className="w-4 h-4 text-emerald-500" />
                        Tambah Item Jurnal
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                        <div className="md:col-span-12 lg:col-span-5 space-y-1">
                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">
                                Keterangan
                            </label>
                            <input
                                type="text"
                                placeholder="misal: Infaq Tromol, Listrik, dll"
                                value={entryDesc}
                                onChange={(e) => setEntryDesc(e.target.value)}
                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                            />
                        </div>
                        <div className="md:col-span-6 lg:col-span-4">
                            <CurrencyInput label="Nominal" value={entryAmount} onChange={setEntryAmount} />
                        </div>
                        <div className="md:col-span-6 lg:col-span-3 flex gap-2">
                            <button
                                type="button"
                                onClick={() => setEntryType('in')}
                                className={`flex-1 py-3.5 rounded-xl text-xs font-black border transition-all ${
                                    entryType === 'in'
                                        ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/20'
                                        : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-secondary)]'
                                }`}
                            >
                                MASUK
                            </button>
                            <button
                                type="button"
                                onClick={() => setEntryType('out')}
                                className={`flex-1 py-3.5 rounded-xl text-xs font-black border transition-all ${
                                    entryType === 'out'
                                        ? 'bg-red-500 text-white border-red-400 shadow-lg shadow-red-500/20'
                                        : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-secondary)]'
                                }`}
                            >
                                KELUAR
                            </button>
                        </div>
                        <div className="md:col-span-12">
                            <button
                                type="button"
                                onClick={handleAddJournalEntry}
                                disabled={!entryDesc || entryAmount <= 0}
                                className="w-full py-4 bg-[var(--color-accent)] hover:brightness-110 disabled:opacity-50 disabled:grayscale text-[var(--color-accent-content)] rounded-xl font-black text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                            >
                                <Plus className="w-5 h-5" />
                                SIMPAN KE JAWAL JUM'AT
                            </button>
                        </div>
                    </div>
                </div>

                {/* Transaction Table for selected Friday */}
                <div className="pt-6 border-t border-[var(--color-border)] space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-indigo-400" />
                            Rincian Transaksi - {jumat.keuangan.selectedDate}
                        </h4>
                        <div className="text-right">
                            <span className="text-[10px] font-black text-[var(--color-text-secondary)] uppercase mr-2">
                                Saldo Akhir Jum'at Ini:
                            </span>
                            <span className="text-lg font-mono font-bold text-[var(--color-accent)]">
                                Rp {new Intl.NumberFormat('id-ID').format(currentFridayData.saldoAkhir)}
                            </span>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold uppercase text-[10px] tracking-widest border-b border-[var(--color-border)]">
                                <tr>
                                    <th className="px-4 py-3">Keterangan</th>
                                    <th className="px-4 py-3 text-right">Debit (Masuk)</th>
                                    <th className="px-4 py-3 text-right">Kredit (Keluar)</th>
                                    <th className="px-4 py-3 text-center w-16">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {!jumat.keuangan.records?.[jumat.keuangan.selectedDate]?.entries?.length ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-8 text-center text-[var(--color-text-secondary)] italic opacity-50">
                                            Belum ada transaksi untuk tanggal ini
                                        </td>
                                    </tr>
                                ) : (
                                    jumat.keuangan.records[jumat.keuangan.selectedDate]?.entries?.map((entry) => (
                                        <tr
                                            key={entry.id}
                                            className="bg-[var(--color-bg-primary)]/30 hover:bg-[var(--color-bg-primary)] transition-colors group"
                                        >
                                            <td className="px-4 py-3 font-medium">{entry.description}</td>
                                            <td className="px-4 py-3 text-right font-mono font-bold text-emerald-500">
                                                {entry.type === 'in'
                                                    ? `Rp ${new Intl.NumberFormat('id-ID').format(entry.amount)}`
                                                    : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-bold text-red-500">
                                                {entry.type === 'out'
                                                    ? `Rp ${new Intl.NumberFormat('id-ID').format(entry.amount)}`
                                                    : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveJournalEntry(entry.id)}
                                                    className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {jumat.keuangan.records?.[jumat.keuangan.selectedDate]?.entries &&
                                jumat.keuangan.records[jumat.keuangan.selectedDate].entries!.length > 0 && (
                                    <tfoot className="bg-[var(--color-bg-primary)] font-bold border-t border-[var(--color-border)]">
                                        <tr>
                                            <td className="px-4 py-3 text-[10px] uppercase text-[var(--color-text-secondary)]">
                                                Total Hari Ini
                                            </td>
                                            <td className="px-4 py-3 text-right text-emerald-500 font-mono">
                                                Rp{' '}
                                                {new Intl.NumberFormat('id-ID').format(
                                                    jumat.keuangan.records[jumat.keuangan.selectedDate]?.pemasukan || 0
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right text-red-500 font-mono">
                                                Rp{' '}
                                                {new Intl.NumberFormat('id-ID').format(
                                                    jumat.keuangan.records[jumat.keuangan.selectedDate]?.pengeluaran || 0
                                                )}
                                            </td>
                                            <td />
                                        </tr>
                                    </tfoot>
                                )}
                        </table>
                    </div>
                </div>

                {/* Global History Table */}
                <div className="pt-8 border-t border-[var(--color-border)] space-y-4">
                    <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-emerald-500" />
                        Rekapitulasi Jurnal Kas Jum'at
                    </h4>
                    <FinanceTableJumat
                        keuangan={jumat.keuangan}
                        selectedDate={jumat.keuangan.selectedDate}
                        activeOnTV={effectiveKeuanganOnTV}
                        onDelete={handleDeleteRecord}
                        onSelect={(d: string) => onUpdateJumat({ keuangan: { ...jumat.keuangan, selectedDate: d } })}
                    />
                </div>
            </div>
        </div>
    );
};
