import React, { useState, useRef } from 'react';
import { UtensilsCrossed, FileDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { RamadhanSettings } from '../../../types/appState';
import { useToast } from '../../../contexts/ToastContext';
import { TakjilImportModal, TakjilImportPreview } from './TakjilImportModal';
import { TakjilDayRow } from './TakjilDayRow';

export interface RamadhanTakjilTabProps {
    ramadhan: RamadhanSettings;
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
}

export const RamadhanTakjilTab: React.FC<RamadhanTakjilTabProps> = ({
    ramadhan,
    onUpdateRamadhan,
}) => {
    const { showToast } = useToast();
    const takjilImportRef = useRef<HTMLInputElement>(null);
    const [importPreview, setImportPreview] = useState<TakjilImportPreview | null>(null);
    const [importDayTarget, setImportDayTarget] = useState<number | null>(null);

    const handleTakjilImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (takjilImportRef.current) takjilImportRef.current.value = '';

        try {
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            if (rows.length < 2) {
                setImportPreview([]);
                return;
            }

            if (importDayTarget) {
                const names: string[] = [];
                rows.forEach((row) => {
                    (row as unknown[]).forEach((cell) => {
                        const cellStr = String(cell ?? '').trim();
                        if (cellStr && cellStr.length > 1) {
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

            const headerRow = rows[0] as unknown[];
            const dayMap: { colIndex: number; day: number }[] = [];
            headerRow.forEach((cell, ci) => {
                const day = typeof cell === 'number' ? cell : parseInt(String(cell));
                if (!isNaN(day) && day >= 1 && day <= 30) {
                    dayMap.push({ colIndex: ci, day });
                }
            });

            const dayNames: Record<number, string[]> = {};
            dayMap.forEach(({ day }) => {
                dayNames[day] = [];
            });

            for (let ri = 1; ri < rows.length; ri++) {
                const row = rows[ri] as unknown[];
                dayMap.forEach(({ colIndex, day }) => {
                    const cell = String(row[colIndex] ?? '').trim();
                    if (cell) dayNames[day].push(cell);
                });
            }

            const preview: TakjilImportPreview = dayMap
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
            const target = importPreview[0];
            if (target) updated[target.day] = target.names;
        } else {
            importPreview.forEach(({ day, names }) => {
                updated[day] = names;
            });
        }

        onUpdateRamadhan({ takjilSchedule: updated });
        setImportPreview(null);
        setImportDayTarget(null);
        showToast("Jadwal Ta'jil berhasil diimpor", 'success');
    };

    return (
        <div className="space-y-4">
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
                    type="button"
                    onClick={() => {
                        setImportDayTarget(null);
                        takjilImportRef.current?.click();
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600/80 text-white rounded-xl font-bold text-sm hover:opacity-80 transition-all"
                >
                    <FileDown className="w-4 h-4" /> Import CSV/XLSX
                </button>
                <input
                    ref={takjilImportRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleTakjilImport}
                    className="hidden"
                />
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
                <span className="text-xs text-amber-400 mt-1 block">
                    📋 Format Import: Kolom A = Hari ke- (angka 1-30), Kolom B dst = Nama Pembawa (per kolom atau per baris)
                </span>
            </p>
            <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => (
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
                            onUpdateRamadhan({ takjilSchedule: updated });
                        }}
                        onUpdateName={(d, idx, val) => {
                            const updated = { ...ramadhan.takjilSchedule };
                            const newNames = [...(updated[d] || [])];
                            newNames[idx] = val;
                            updated[d] = newNames;
                            onUpdateRamadhan({ takjilSchedule: updated });
                        }}
                        onRemoveName={(d, idx) => {
                            const updated = { ...ramadhan.takjilSchedule };
                            const newNames = (updated[d] || []).filter((_, i) => i !== idx);
                            if (newNames.length === 0) delete updated[d];
                            else updated[d] = newNames;
                            onUpdateRamadhan({ takjilSchedule: updated });
                        }}
                    />
                ))}
            </div>
        </div>
    );
};
