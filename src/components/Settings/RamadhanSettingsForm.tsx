/**
 * Ramadhan Settings Form
 * Configure Ramadhan mode: toggle, petugas, keuangan, slideshow, sirine
 */

import { useState, useRef, memo } from 'react';
import { Moon, Users, Wallet, Volume2, Timer, ChevronUp, ChevronDown, Plus, Trash2, ToggleLeft, ToggleRight, UtensilsCrossed, FileDown, CheckCircle, X } from 'lucide-react';
import { FinanceTable } from './FinanceTable';
import { useAppState } from '../../contexts/AppStateContext';
import { usePrayerTimeData } from '../../contexts/PrayerTimeContext';
import { useToast } from '../../contexts/ToastContext';
import { RamadhanSettings } from '../../types/appState';
import { getRamadhanNightFromHijri } from '../../utils/hijri';
import { saveAsset } from '../../utils/assetManager';
import * as XLSX from 'xlsx';
import DebouncedTextInput from './Shared/DebouncedTextInput';

// ==================== SHARED COMPONENTS ====================

const NumberStepper = ({ value, onChange, min = 0, max = 999, step = 1, label, unit = 'detik' }: {
    value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; unit?: string;
}) => {
    const increment = () => { if (value + step <= max) onChange(value + step); };
    const decrement = () => { if (value - step >= min) onChange(value - step); };
    return (
        <div className="flex items-center justify-between bg-[var(--color-bg-primary)] rounded-lg p-2 border border-[var(--color-border)]">
            <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
            <div className="flex items-center gap-1">
                <button onClick={decrement} disabled={value <= min} className="w-8 h-8 flex items-center justify-center rounded bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
                <input type="number" value={value} onChange={(e) => { const v = parseInt(e.target.value) || 0; if (v >= min && v <= max) onChange(v); }} className="w-12 text-center text-sm font-bold bg-transparent border-b border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none text-[var(--color-text-primary)]" />
                <span className="text-xs text-[var(--color-text-secondary)]">{unit}</span>
                <button onClick={increment} disabled={value >= max} className="w-8 h-8 flex items-center justify-center rounded bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
            </div>
        </div>
    );
};

// TextInput removed to favor DebouncedTextInput for performance

const MoneyInput = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <div className="space-y-1">
        <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold tracking-wider">{label}</label>
        <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] font-bold">Rp</span>
            <input type="number" value={value} onChange={(e) => onChange(parseInt(e.target.value) || 0)}
                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all font-mono text-lg" />
        </div>
    </div>
);

const Toggle = ({ enabled, onChange, label }: { enabled: boolean; onChange: (v: boolean) => void; label: string }) => (
    <button onClick={() => onChange(!enabled)}
        className="flex items-center gap-3 w-full p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:bg-[var(--color-bg-secondary)] transition-all">
        {enabled ? <ToggleRight className="w-8 h-8 text-emerald-500" /> : <ToggleLeft className="w-8 h-8 text-[var(--color-text-secondary)]" />}
        <span className={`font-medium ${enabled ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>{label}</span>
    </button>
);

// ==================== MAIN FORM ====================

type SubTab = 'toggle' | 'petugas' | 'keuangan' | 'slideshow' | 'takjil' | 'sirine';

// ==================== IMPORT PREVIEW MODAL ====================

type ImportPreview = { day: number; names: string[] }[];

const TakjilImportModal = ({
    preview,
    onConfirm,
    onCancel,
    targetDay
}: {
    preview: ImportPreview;
    onConfirm: () => void;
    onCancel: () => void;
    targetDay: number | null;
}) => (
    <div className="fixed inset-0 z-[20000] flex items-center justify-center bg-black/80">
        <div className="bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] shadow-2xl w-full max-w-lg max-h-[80%] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-[var(--color-border)]">
                <div>
                    <h3 className="font-bold text-[var(--color-text-primary)] text-lg">Preview Import Ta'jil</h3>
                    {targetDay && <p className="text-xs font-bold text-amber-500 uppercase">Target: Khusus Hari ke-{targetDay}</p>}
                </div>
                <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-all">
                    <X className="w-5 h-5" />
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {preview.length === 0 && (
                    <p className="text-center text-[var(--color-text-secondary)] py-8">Tidak ada data valid di file ini.</p>
                )}
                {preview.map(({ day, names }) => (
                    <div key={day} className="bg-[var(--color-bg-primary)] rounded-xl p-3 border border-[var(--color-border)]">
                        <p className="text-xs font-bold text-[var(--color-text-secondary)] uppercase mb-1">Hari ke-{day}</p>
                        <div className="flex flex-wrap gap-1">
                            {names.map((n, i) => (
                                <span key={i} className="text-sm bg-[var(--color-accent)]/20 text-[var(--color-accent)] px-2 py-0.5 rounded-full">{n}</span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex items-center gap-3 p-4 border-t border-[var(--color-border)]">
                <button onClick={onCancel}
                    className="flex-1 py-2 rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-primary)] transition-all text-sm font-medium">
                    Batal
                </button>
                <button onClick={onConfirm}
                    className="flex-1 py-2 rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-content)] hover:opacity-80 transition-all text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                    disabled={preview.length === 0}>
                    <CheckCircle className="w-4 h-4" />
                    Terapkan ({preview.reduce((s, r) => s + r.names.length, 0)} nama)
                </button>
            </div>
        </div>
    </div>
);

// ==================== TAKJIL DAY ROW COMPONENT (MEMOIZED) ====================

const TakjilDayRow = memo(({
    day,
    names,
    onAddName,
    onUpdateName,
    onRemoveName,
    onImport
}: {
    day: number;
    names: string[];
    onAddName: (day: number) => void;
    onUpdateName: (day: number, idx: number, val: string) => void;
    onRemoveName: (day: number, idx: number) => void;
    onImport: (day: number) => void;
}) => (
    <div className="bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
                <span className="font-bold text-[var(--color-text-primary)] text-sm">Hari ke-{day}</span>
                <button
                    onClick={() => onImport(day)}
                    title="Import data untuk hari ini saja"
                    className="p-1.5 rounded-lg hover:bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:text-emerald-500 transition-all"
                >
                    <FileDown className="w-3.5 h-3.5" />
                </button>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--color-text-secondary)]">{names.length} nama</span>
                <button
                    onClick={() => onAddName(day)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-[var(--color-accent)] text-[var(--color-accent-content)] hover:opacity-80 transition-all font-bold"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>
        </div>
        {names.length > 0 && (
            <div className="px-4 pb-3 space-y-2">
                {names.map((name, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs text-[var(--color-text-secondary)] w-5 text-right">{idx + 1}.</span>
                        <input
                            type="text"
                            value={name}
                            placeholder="Nama pembawa ta'jil"
                            onChange={(e) => onUpdateName(day, idx, e.target.value)}
                            className="flex-1 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2 rounded-lg border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all text-sm"
                        />
                        <button
                            onClick={() => onRemoveName(day, idx)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20 transition-all"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        )}
    </div>
));

// ==================== MAIN FORM ====================

const RamadhanSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const { prayerItems, prayerSettings } = usePrayerTimeData();
    const { showToast } = useToast();
    const ramadhan = settings.ramadhan;
    const maghribTime = prayerItems.find(p => p.id === 'maghrib')?.time;
    const nightInfo = getRamadhanNightFromHijri(
        new Date(),
        prayerSettings?.hijriAdjustment || 0,
        maghribTime,
        ramadhan.keuangan.malamKe || 1
    );
    const [subTab, setSubTab] = useState<SubTab>('toggle');
    const sirineFileRef = useRef<HTMLInputElement>(null);
    const takjilImportRef = useRef<HTMLInputElement>(null);
    const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
    const [importDayTarget, setImportDayTarget] = useState<number | null>(null);

    const updateRamadhan = (updates: Partial<RamadhanSettings>) => {
        setSettings({ ...settings, ramadhan: { ...ramadhan, ...updates } });
    };

    const tabs = [
        { id: 'toggle' as SubTab, label: 'Mode', icon: Moon },
        { id: 'petugas' as SubTab, label: 'Petugas', icon: Users },
        { id: 'keuangan' as SubTab, label: 'Keuangan', icon: Wallet },
        { id: 'takjil' as SubTab, label: 'Takjil', icon: UtensilsCrossed },
        { id: 'slideshow' as SubTab, label: 'Slideshow', icon: Timer },
        { id: 'sirine' as SubTab, label: 'Sirine', icon: Volume2 },
    ];



    // Handle takjil CSV/XLSX import
    const handleTakjilImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (takjilImportRef.current) takjilImportRef.current.value = '';

        try {
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            // Format baru:
            // Baris 1 (header): Kolom A, B, C, ... = Hari ke-1, 2, 3, ... (angka)
            // Baris 2, 3, 4, ...: Nama-nama pembawa ta'jil per kolom hari
            const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            if (rows.length < 2) {
                setImportPreview([]);
                return;
            }

            if (importDayTarget) {
                // Targeted Import: treat ALL non-empty cells in the file as names for THIS DAY
                const names: string[] = [];
                rows.forEach((row) => {
                    (row as unknown[]).forEach((cell) => {
                        const cellStr = String(cell ?? '').trim();
                        if (cellStr && cellStr.length > 1) {
                            // Basic validation: skip cells that look like headers or single letters
                            const maybeDayNum = parseInt(cellStr);
                            if (isNaN(maybeDayNum) || maybeDayNum > 30) {
                                names.push(cellStr);
                            }
                        }
                    });
                });
                if (names.length > 0) {
                    setImportPreview([{ day: importDayTarget, names }]);
                } else {
                    showToast('Tidak ditemukan data nama di file tersebut.', 'error');
                }
                return;
            }

            // Global Import: use header row to map columns to days
            const headerRow = rows[0] as unknown[];
            const dayMap: { colIndex: number; day: number }[] = [];
            headerRow.forEach((cell, ci) => {
                const day = typeof cell === 'number' ? cell : parseInt(String(cell));
                if (!isNaN(day) && day >= 1 && day <= 30) {
                    dayMap.push({ colIndex: ci, day });
                }
            });

            // Collect names per day per column
            const dayNames: Record<number, string[]> = {};
            dayMap.forEach(({ day }) => { dayNames[day] = []; });

            for (let ri = 1; ri < rows.length; ri++) {
                const row = rows[ri] as unknown[];
                dayMap.forEach(({ colIndex, day }) => {
                    const cell = String(row[colIndex] ?? '').trim();
                    if (cell) dayNames[day].push(cell);
                });
            }

            const preview: ImportPreview = dayMap
                .filter(({ day }) => dayNames[day].length > 0)
                .map(({ day }) => ({ day, names: dayNames[day] }))
                .sort((a, b) => a.day - b.day);

            setImportPreview(preview);
        } catch (err) {
            console.error('Error reading takjil file:', err);
            showToast('Gagal membaca file. Pastikan format file adalah CSV atau XLSX.', 'error');
        }
    };

    const applyTakjilImport = () => {
        if (!importPreview) return;
        const updated = { ...ramadhan.takjilSchedule };

        if (importDayTarget) {
            // MERGE for targeted day if it already has names, or REPLACE depending on preference. 
            // Usually, import implies replace or append. Let's APPEND or offer choice? 
            // User requested "import per hari ke". Let's REPLACE current day's names for clarity.
            const target = importPreview[0];
            if (target) updated[target.day] = target.names;
        } else {
            // Global replace for days present in file
            importPreview.forEach(({ day, names }) => {
                updated[day] = names;
            });
        }

        updateRamadhan({ takjilSchedule: updated });
        setImportPreview(null);
        setImportDayTarget(null);
        showToast('Jadwal Ta\'jil berhasil diimpor', 'success');
    };

    const handleSirineUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const data = new Uint8Array(await file.arrayBuffer());
            const filename = `sirine.${file.name.split('.').pop() || 'mp3'}`;
            await saveAsset('audio', 'adzan', filename, data);
            showToast('Berhasil upload audio sirine', 'success');
            updateRamadhan({
                sirine: { ...ramadhan.sirine, audioFile: `audio/adzan/${filename}` }
            });
        } catch (err) {
            console.error('Error uploading sirine audio:', err);
            showToast('Gagal upload audio sirine', 'error');
        }
        if (sirineFileRef.current) sirineFileRef.current.value = '';
    };

    return (
        <div className="h-full flex flex-col">
            {/* Sub-tabs (only shown when Ramadhan mode is enabled) */}
            {ramadhan.isRamadhan && (
                <div className="flex gap-2 mb-6 p-1 bg-[var(--color-bg-secondary)] rounded-xl w-fit flex-wrap">
                    {tabs.map(tab => {
                        const Icon = tab.icon;
                        // Hide Keuangan tab if Malam 1 and NOT Laporan Akhir
                        if (tab.id === 'keuangan' && ramadhan.keuangan.malamKe === 1 && !ramadhan.isLaporanAkhir) return null;

                        return (
                            <button key={tab.id} onClick={() => setSubTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${subTab === tab.id
                                    ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-md'
                                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}>
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="flex-1 overflow-y-auto pr-2">
                {/* Toggle Tab */}
                {(!ramadhan.isRamadhan || subTab === 'toggle') && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Ramadhan</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            <Toggle
                                enabled={ramadhan.isRamadhan}
                                onChange={(v) => {
                                    updateRamadhan({ isRamadhan: v });
                                    if (!v) setSubTab('toggle');
                                }}
                                label={ramadhan.isRamadhan ? 'Ramadhan Mode AKTIF' : 'Ramadhan Mode NONAKTIF'}
                            />

                            {ramadhan.isRamadhan && (
                                <div className="space-y-4 pt-4 border-t border-[var(--color-border)]">
                                    <div className="p-4 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-1">
                                        <div className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                                            Malam Ramadhan Otomatis (Kalender Hijriyah)
                                        </div>
                                        <div className="text-base font-bold text-[var(--color-text-primary)]">
                                            {nightInfo.isRamadhanMonth
                                                ? `Malam ke-${nightInfo.malamKe} Ramadhan ${nightInfo.hijriYear} H`
                                                : `Di luar bulan Ramadhan (fallback: Malam ke-${nightInfo.malamKe})`}
                                        </div>
                                        <p className="text-xs text-[var(--color-text-secondary)]">
                                            {ramadhan.isLaporanAkhir
                                                ? 'ℹ️ Mode Laporan Akhir aktif: Menampilkan Ringkasan Total Pemasukan & Pengeluaran selama Ramadhan.'
                                                : `ℹ️ Petugas & laporan keuangan mengikuti tanggal Hijriyah otomatis (pergantian malam saat Maghrib).`}
                                        </p>
                                    </div>

                                    <Toggle
                                        enabled={ramadhan.isLaporanAkhir}
                                        onChange={(v) => updateRamadhan({ isLaporanAkhir: v })}
                                        label={ramadhan.isLaporanAkhir ? 'Mode Laporan Akhir (Total) AKTIF' : 'Mode Laporan Akhir (Total)'}
                                    />
                                </div>
                            )}

                            <p className="text-sm text-[var(--color-text-secondary)] pl-2">
                                {ramadhan.isRamadhan
                                    ? '✅ Slideshow Ramadhan akan ditampilkan setelah Sholat Isya.'
                                    : '⚪ Semua fitur Ramadhan dinonaktifkan.'}
                            </p>
                        </div>
                    </div>
                )}

                {/* Petugas Tab */}
                {subTab === 'petugas' && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Petugas Malam Ramadhan</h3>

                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            {/* Imam Tarawih & Witir (Apply to ALL nights for now as per request) */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b border-[var(--color-border)]">
                                <DebouncedTextInput label="Imam Sholat Tarawih (Tetap)" value={ramadhan.petugas.imamTarawih}
                                    onChange={(v) => updateRamadhan({ petugas: { ...ramadhan.petugas, imamTarawih: v } })} />
                                <DebouncedTextInput label="Imam Sholat Witir (Tetap)" value={ramadhan.petugas.imamWitir}
                                    onChange={(v) => updateRamadhan({ petugas: { ...ramadhan.petugas, imamWitir: v } })} />
                            </div>

                            {/* Penceramah List (Malam 1-30) */}
                            <div>
                                <h4 className="text-sm font-bold text-[var(--color-text-secondary)] mb-4 uppercase tracking-wider">
                                    Jadwal Penceramah (Malam 1 - 30)
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-2">
                                    {Array.from({ length: 30 }, (_, i) => i + 1).map(malam => (
                                        <div key={malam} className="bg-[var(--color-bg-primary)] p-3 rounded-xl border border-[var(--color-border)]">
                                            <label className="text-xs text-[var(--color-text-secondary)] block mb-1 font-bold">
                                                Malam ke-{malam}
                                            </label>
                                            <input
                                                type="text"
                                                value={ramadhan.petugas.penceramah[malam] || ''}
                                                placeholder={`Penceramah Malam ${malam}`}
                                                onChange={(e) => {
                                                    const updatedPenceramah = { ...ramadhan.petugas.penceramah };
                                                    updatedPenceramah[malam] = e.target.value;
                                                    updateRamadhan({
                                                        petugas: { ...ramadhan.petugas, penceramah: updatedPenceramah }
                                                    });
                                                }}
                                                className="w-full bg-transparent text-[var(--color-text-primary)] text-sm focus:outline-none border-b border-transparent focus:border-[var(--color-accent)] transition-colors py-1"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Keuangan Tab */}
                {subTab === 'keuangan' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                                {ramadhan.isLaporanAkhir ? 'Laporan Akhir Ramadhan' : 'Laporan Kas Ramadhan'}
                            </h3>
                            {ramadhan.isLaporanAkhir && (
                                <div className="px-3 py-1 bg-amber-500/20 text-amber-500 text-xs font-bold rounded-lg uppercase tracking-wider">
                                    Generated Automatically
                                </div>
                            )}
                        </div>

                        {!ramadhan.isLaporanAkhir && (
                            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex items-center gap-3">
                                <Wallet className="w-5 h-5 text-amber-500" />
                                <span className="font-bold text-amber-200">
                                    Input Data Keuangan Harian
                                </span>
                            </div>
                        )}

                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                            {!ramadhan.isLaporanAkhir && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-[var(--color-bg-primary)] p-3 rounded-lg border border-[var(--color-border)]">
                                        <label className="text-xs text-[var(--color-text-secondary)] block mb-1">Malam Ramadhan ke-</label>
                                        <div className="flex items-center gap-2">
                                            <button
                                                className="w-8 h-8 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white transition-colors flex items-center justify-center font-bold text-lg disabled:opacity-50"
                                                onClick={() => {
                                                    const prev = Math.max(1, ramadhan.keuangan.malamKe - 1);
                                                    updateRamadhan({ keuangan: { ...ramadhan.keuangan, malamKe: prev } });
                                                }}
                                                disabled={ramadhan.keuangan.malamKe <= 1}
                                            >-</button>
                                            <span className="flex-1 text-center font-mono font-bold text-xl">{ramadhan.keuangan.malamKe}</span>
                                            <button
                                                className="w-8 h-8 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white transition-colors flex items-center justify-center font-bold text-lg disabled:opacity-50"
                                                onClick={() => {
                                                    const next = Math.min(30, ramadhan.keuangan.malamKe + 1);
                                                    updateRamadhan({ keuangan: { ...ramadhan.keuangan, malamKe: next } });
                                                }}
                                                disabled={ramadhan.keuangan.malamKe >= 30}
                                            >+</button>
                                        </div>
                                    </div>
                                    <DebouncedTextInput label="Tahun Hijriyah" value={ramadhan.keuangan.tahun}
                                        onChange={(v) => updateRamadhan({ keuangan: { ...ramadhan.keuangan, tahun: v } })} />
                                </div>
                            )}

                            {/* Daily Record Editor */}
                            {(ramadhan.isLaporanAkhir || ramadhan.keuangan.malamKe > 0) && (
                                <div className="space-y-4">
                                    {!ramadhan.isLaporanAkhir && (
                                        <>
                                            {ramadhan.keuangan.malamKe === 1 && (
                                                <MoneyInput label="Saldo Awal (Hari 1)" value={ramadhan.keuangan.saldoAwal}
                                                    onChange={(v) => updateRamadhan({ keuangan: { ...ramadhan.keuangan, saldoAwal: v } })} />
                                            )}

                                            <div className="grid grid-cols-2 gap-4">
                                                <MoneyInput label="Penerimaan Jamaah Pria"
                                                    value={ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe]?.penerimaanPria || 0}
                                                    onChange={(v) => {
                                                        const currentRecord = ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };
                                                        updateRamadhan({
                                                            keuangan: {
                                                                ...ramadhan.keuangan,
                                                                records: {
                                                                    ...ramadhan.keuangan.records,
                                                                    [ramadhan.keuangan.malamKe]: { ...currentRecord, penerimaanPria: v }
                                                                }
                                                            }
                                                        });
                                                    }} />
                                                <MoneyInput label="Penerimaan Jamaah Wanita"
                                                    value={ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe]?.penerimaanWanita || 0}
                                                    onChange={(v) => {
                                                        const currentRecord = ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };
                                                        updateRamadhan({
                                                            keuangan: {
                                                                ...ramadhan.keuangan,
                                                                records: {
                                                                    ...ramadhan.keuangan.records,
                                                                    [ramadhan.keuangan.malamKe]: { ...currentRecord, penerimaanWanita: v }
                                                                }
                                                            }
                                                        });
                                                    }} />
                                            </div>
                                            <MoneyInput label="Pengeluaran"
                                                value={ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe]?.pengeluaran || 0}
                                                onChange={(v) => {
                                                    const currentRecord = ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };
                                                    updateRamadhan({
                                                        keuangan: {
                                                            ...ramadhan.keuangan,
                                                            records: {
                                                                ...ramadhan.keuangan.records,
                                                                [ramadhan.keuangan.malamKe]: { ...currentRecord, pengeluaran: v }
                                                            }
                                                        }
                                                    });
                                                }} />
                                        </>
                                    )}

                                    {/* Finance Table */}
                                    <div className="pt-4 border-t border-[var(--color-border)]">
                                        <h4 className="text-sm font-bold text-[var(--color-text-secondary)] mb-3 uppercase tracking-wider">
                                            Tabel Jurnal Keuangan 30 Hari
                                        </h4>
                                        <FinanceTable keuangan={ramadhan.keuangan} currentMalam={ramadhan.keuangan.malamKe} />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}


                {/* Slideshow Tab */}
                {subTab === 'slideshow' && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Slideshow</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                            <h4 className="font-semibold text-[var(--color-text-primary)]">Durasi Mode Tarawih</h4>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                                Urutan otomatis setelah Sholat Isya: Slide Tarawih → Ceramah Ramadhan → Sholat Tarawih (set 0 menit untuk melewati Ceramah).
                            </p>
                            <NumberStepper label="Durasi Slide Tarawih" value={ramadhan.tarawihDuration || 15}
                                onChange={(v) => updateRamadhan({ tarawihDuration: v })}
                                min={1} max={60} unit="menit" step={1} />
                            <NumberStepper label="Durasi Ceramah Ramadhan" value={ramadhan.ceramahDuration ?? 15}
                                onChange={(v) => updateRamadhan({ ceramahDuration: v })}
                                min={0} max={90} unit="menit" step={1} />
                            <NumberStepper label="Durasi Sholat Tarawih" value={ramadhan.sholatTarawihDuration || 45}
                                onChange={(v) => updateRamadhan({ sholatTarawihDuration: v })}
                                min={5} max={120} unit="menit" step={5} />

                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <h4 className="font-semibold text-[var(--color-text-primary)]">Custom Message Overlay</h4>
                                <DebouncedTextInput
                                    label="Pesan Ceramah"
                                    value={ramadhan.ceramahMessage || ''}
                                    onChange={(v) => updateRamadhan({ ceramahMessage: v })}
                                    placeholder="Contoh: Harap Tenang dan Menyimak Ceramah"
                                />
                                <DebouncedTextInput
                                    label="Pesan Sholat"
                                    value={ramadhan.sholatMessage || ''}
                                    onChange={(v) => updateRamadhan({ sholatMessage: v })}
                                    placeholder="Contoh: Khusyuk dalam Melaksanakan Sholat"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Takjil Tab */}
                {subTab === 'takjil' && (
                    <div className="space-y-4">
                        {/* Import modal preview */}
                        {importPreview !== null && (
                            <TakjilImportModal
                                preview={importPreview}
                                onConfirm={applyTakjilImport}
                                onCancel={() => {
                                    setImportPreview(null);
                                    setImportDayTarget(null);
                                }}
                                targetDay={importDayTarget}
                            />
                        )}

                        <div className="flex items-center justify-between">
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Jadwal Pembawa Ta'jil (30 Hari)</h3>
                            <button
                                onClick={() => {
                                    setImportDayTarget(null);
                                    takjilImportRef.current?.click();
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-600/80 text-white rounded-xl font-bold text-sm hover:opacity-80 transition-all"
                            >
                                <FileDown className="w-4 h-4" /> Import CSV/XLSX
                            </button>
                            <input ref={takjilImportRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleTakjilImport} className="hidden" />
                        </div>

                        <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex items-center gap-3">
                            <UtensilsCrossed className="w-5 h-5 text-amber-500" />
                            <span className="font-bold text-amber-200">
                                Jadwal Pembawa Ta'jil untuk Hari ke-{ramadhan.keuangan.malamKe} (Besok)
                            </span>
                        </div>

                        <p className="text-sm text-[var(--color-text-secondary)]">
                            Input nama pembawa ta'jil untuk setiap hari. Nama-nama akan ditampilkan di slide Tarawih untuk hari esoknya.
                            <br />
                            <span className="text-xs text-amber-400 mt-1 block">📋 Format Import: Kolom A = Hari ke- (angka 1-30), Kolom B dst = Nama Pembawa (per kolom atau per baris)</span>
                        </p>
                        <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
                            {Array.from({ length: 30 }, (_, i) => i + 1).map(day => (
                                <TakjilDayRow
                                    key={day}
                                    day={day}
                                    names={ramadhan.takjilSchedule?.[day] || []}
                                    onImport={(d) => {
                                        setImportDayTarget(d);
                                        takjilImportRef.current?.click();
                                    }}
                                    onAddName={(d) => {
                                        const updated = { ...ramadhan.takjilSchedule };
                                        const names = updated[d] || [];
                                        updated[d] = [...names, ''];
                                        updateRamadhan({ takjilSchedule: updated });
                                    }}
                                    onUpdateName={(d, idx, val) => {
                                        const updated = { ...ramadhan.takjilSchedule };
                                        const newNames = [...(updated[d] || [])];
                                        newNames[idx] = val;
                                        updated[d] = newNames;
                                        updateRamadhan({ takjilSchedule: updated });
                                    }}
                                    onRemoveName={(d, idx) => {
                                        const updated = { ...ramadhan.takjilSchedule };
                                        const newNames = (updated[d] || []).filter((_, i) => i !== idx);
                                        if (newNames.length === 0) delete updated[d];
                                        else updated[d] = newNames;
                                        updateRamadhan({ takjilSchedule: updated });
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Sirine Tab */}
                {subTab === 'sirine' && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Sirine</h3>

                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                            <Toggle enabled={ramadhan.sirine.enabled}
                                onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, enabled: v } })}
                                label={ramadhan.sirine.enabled ? 'Sirine AKTIF' : 'Sirine NONAKTIF'} />
                        </div>

                        {ramadhan.sirine.enabled && (
                            <>
                                {/* Audio File */}
                                <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                                    <h4 className="font-semibold text-[var(--color-text-primary)]">File Audio Sirine</h4>
                                    <div className="flex items-center gap-4">
                                        <button onClick={() => sirineFileRef.current?.click()}
                                            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] text-[var(--color-accent-content)] rounded-xl font-bold text-sm hover:opacity-80 transition-all">
                                            <Volume2 className="w-4 h-4" /> Upload Audio
                                        </button>
                                        <span className="text-sm text-[var(--color-text-secondary)] truncate">
                                            {ramadhan.sirine.audioFile || 'Belum ada audio'}
                                        </span>
                                        <input ref={sirineFileRef} type="file" accept="audio/*" onChange={handleSirineUpload} className="hidden" />
                                    </div>
                                    <NumberStepper label="Repeat Audio" value={ramadhan.sirine.repeatCount}
                                        onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, repeatCount: v } })}
                                        min={1} max={10} unit="x" />
                                </div>

                                {/* Triggers */}
                                <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                                    <h4 className="font-semibold text-[var(--color-text-primary)]">Waktu Sirine</h4>
                                    <Toggle enabled={ramadhan.sirine.triggers.berbuka}
                                        onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, berbuka: v } } })}
                                        label="Saat Berbuka Puasa (Waktu Maghrib)" />
                                    <Toggle enabled={ramadhan.sirine.triggers.imsak}
                                        onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, imsak: v } } })}
                                        label="Saat Waktu Imsak Tiba" />
                                    <Toggle enabled={ramadhan.sirine.triggers.sahur}
                                        onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, sahur: v } } })}
                                        label="Jam Sahur (Custom)" />
                                    {ramadhan.sirine.triggers.sahur && (
                                        <div className="pl-4 grid grid-cols-2 gap-4">
                                            <NumberStepper label="Jam" value={ramadhan.sirine.triggers.sahurHour}
                                                onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, sahurHour: v } } })}
                                                min={0} max={23} unit="" />
                                            <NumberStepper label="Menit" value={ramadhan.sirine.triggers.sahurMinute}
                                                onChange={(v) => updateRamadhan({ sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, sahurMinute: v } } })}
                                                min={0} max={59} unit="" />
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div >
        </div >
    );
};

export default RamadhanSettingsForm;
