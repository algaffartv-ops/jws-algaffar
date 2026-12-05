import React from 'react';
import { BookOpen, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_IQOMAH_HADITHS, IqomahHadithItem } from '../../../types/appState';
import DebouncedTextInput from '../Shared/DebouncedTextInput';

export interface IqomahHadithEditorProps {
    hadiths: IqomahHadithItem[];
    onChange: (next: IqomahHadithItem[]) => void;
    title?: string;
    subtitle?: string;
    defaultHadiths?: IqomahHadithItem[];
    emptyText?: string;
}

export const IqomahHadithEditor: React.FC<IqomahHadithEditorProps> = ({
    hadiths,
    onChange,
    title = 'Teks Hadits Menunggu Iqomah',
    subtitle = 'Ditampilkan bergantian setiap 15 detik di bawah countdown Iqomah, dan otomatis tersembunyi saat peringatan 2 menit terakhir muncul.',
    defaultHadiths = DEFAULT_IQOMAH_HADITHS,
    emptyText = 'Belum ada teks hadits iqomah. Klik "Tambah Hadits" atau "Reset Default".',
}) => {
    const addHadith = () => {
        onChange([
            ...hadiths,
            {
                id: Date.now().toString(),
                translation: '',
                source: '',
                enabled: true,
            },
        ]);
    };

    const updateHadith = (id: string, patch: Partial<IqomahHadithItem>) => {
        onChange(hadiths.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const removeHadith = (id: string) => {
        onChange(hadiths.filter((item) => item.id !== id));
    };

    const resetHadiths = () => {
        onChange(defaultHadiths.map((item) => ({ ...item })));
    };

    return (
        <div className="mt-10 pt-8 border-t border-[var(--color-border)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h4 className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-[var(--color-accent)]" />
                        {title}
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                        {subtitle}
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={resetHadiths}
                        className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] text-[var(--color-text-secondary)] font-semibold transition-all"
                        title="Kembalikan daftar hadits bawaan"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Default
                    </button>
                    <button
                        type="button"
                        onClick={addHadith}
                        className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] font-bold transition-all"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Hadits
                    </button>
                </div>
            </div>

            {hadiths.length === 0 ? (
                <div className="text-center py-8 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                    <p className="text-sm text-[var(--color-text-secondary)]">
                        {emptyText}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {hadiths.map((hadith, idx) => (
                        <div
                            key={hadith.id}
                            className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)] space-y-3"
                        >
                            <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
                                <span className="text-xs font-bold text-[var(--color-text-secondary)] bg-[var(--color-bg-primary)] px-2.5 py-1 rounded-md border border-[var(--color-border)] shrink-0">
                                    #{idx + 1}
                                </span>
                                <div className="flex-1 w-full">
                                    <DebouncedTextInput
                                        value={hadith.translation}
                                        onChange={(val) => updateHadith(hadith.id, { translation: val })}
                                        placeholder="Teks arti hadits..."
                                        className="w-full px-3 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                    />
                                </div>
                                <div className="w-full md:w-64">
                                    <DebouncedTextInput
                                        value={hadith.source}
                                        onChange={(val) => updateHadith(hadith.id, { source: val })}
                                        placeholder="Periwayat (cth: HR. Bukhari & Muslim)"
                                        className="w-full px-3 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                    />
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => updateHadith(hadith.id, { enabled: hadith.enabled === false })}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                            hadith.enabled !== false
                                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                        }`}
                                    >
                                        {hadith.enabled !== false ? 'AKTIF' : 'NONAKTIF'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeHadith(hadith.id)}
                                        className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/30 transition-all"
                                        title="Hapus hadits"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
