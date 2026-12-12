import React from 'react';
import { Trash2, Plus, Info } from 'lucide-react';
import { InfoItem } from '../../../types/appState';

export interface InfoGeneralTabProps {
    items: InfoItem[];
    onAdd: () => void;
    onUpdate: (id: string, updates: Partial<InfoItem>) => void;
    onRemove: (id: string) => void;
}

export const InfoGeneralTab: React.FC<InfoGeneralTabProps> = ({
    items,
    onAdd,
    onUpdate,
    onRemove,
}) => (
    <>
        <div className="flex items-center justify-between">
            <div>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                    <Info className="w-5 h-5 text-[var(--color-accent)]" />
                    Kartu Informasi Masjid
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                    Kelola data pengumuman &amp; kajian yang tampil di kartu informasi utama secara bergantian.
                </p>
            </div>
            <button
                type="button"
                onClick={onAdd}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] rounded-lg transition-colors font-medium"
            >
                <Plus className="w-4 h-4" />
                Tambah Item
            </button>
        </div>

        <div className="space-y-3">
            {items.length === 0 ? (
                <div className="text-center py-12 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                    <p className="text-[var(--color-text-secondary)]">
                        Belum ada informasi. Klik tombol di atas untuk menambah.
                    </p>
                </div>
            ) : (
                items.map((item) => (
                    <div
                        key={item.id}
                        className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)] space-y-4"
                    >
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                        Judul / Label
                                    </label>
                                    <input
                                        type="text"
                                        value={item.title}
                                        onChange={(e) => onUpdate(item.id, { title: e.target.value })}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                        placeholder="INFO KAJIAN"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                        Isi Berita
                                    </label>
                                    <input
                                        type="text"
                                        value={item.content}
                                        onChange={(e) => onUpdate(item.id, { content: e.target.value })}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                        placeholder="Memahami Makna Sholat"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                        Sub-judul / Ket. Waktu
                                    </label>
                                    <input
                                        type="text"
                                        value={item.subtitle}
                                        onChange={(e) => onUpdate(item.id, { subtitle: e.target.value })}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                        placeholder="Bakda Maghrib @ Masjid Utama"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2 self-end pb-1">
                                <button
                                    type="button"
                                    onClick={() => onUpdate(item.id, { enabled: !item.enabled })}
                                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                                        item.enabled
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                            : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                                    }`}
                                >
                                    {item.enabled ? 'AKTIF' : 'NONAKTIF'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--color-border)]/60">
                            <span className="text-xs text-[var(--color-text-secondary)] font-semibold">
                                Ukuran Font Isi Berita (Default: 100%)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdate(item.id, {
                                            fontScale: Math.max(60, (item.fontScale ?? 100) - 5),
                                        })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                                >
                                    -
                                </button>
                                <span className="w-14 text-center text-xs font-mono font-bold text-[var(--color-text-primary)]">
                                    {item.fontScale ?? 100}%
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdate(item.id, {
                                            fontScale: Math.min(160, (item.fontScale ?? 100) + 5),
                                        })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                                >
                                    +
                                </button>
                                {(item.fontScale ?? 100) !== 100 && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdate(item.id, { fontScale: 100 })}
                                        className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]"
                                    >
                                        Default
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </>
);
