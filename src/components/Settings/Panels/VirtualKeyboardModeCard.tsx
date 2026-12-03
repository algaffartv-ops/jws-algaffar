import React from 'react';
import { Keyboard } from 'lucide-react';
import { AppStateSettings } from '../../../types/appState';

export type VirtualKeyboardMode = NonNullable<AppStateSettings['virtualKeyboardMode']>;

export interface VirtualKeyboardModeCardProps {
    mode: VirtualKeyboardMode;
    onChange: (mode: VirtualKeyboardMode) => void;
}

const OPTIONS: ReadonlyArray<{ id: VirtualKeyboardMode; title: string; desc: string }> = [
    {
        id: 'enabled',
        title: 'Aktif (Selalu Tampil)',
        desc: 'Selalu tampilkan keyboard virtual QWERTY saat klik kolom input.',
    },
    {
        id: 'auto',
        title: 'Otomatis (Default)',
        desc: 'Hanya muncul otomatis di perangkat layar sentuh / tanpa keyboard fisik.',
    },
    {
        id: 'disabled',
        title: 'Non-Aktif',
        desc: 'Matikan keyboard virtual sepenuhnya (gunakan keyboard fisik PC).',
    },
];

export const VirtualKeyboardModeCard: React.FC<VirtualKeyboardModeCardProps> = ({ mode, onChange }) => (
    <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                    <Keyboard className="w-5 h-5" />
                </div>
                <div>
                    <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                        Keyboard Virtual (On-Screen)
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                        Atur apakah keyboard layar sentuh/virtual muncul otomatis saat mengetik di kolom input pengaturan.
                    </p>
                </div>
            </div>
            <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider self-start sm:self-auto ${
                    mode === 'enabled'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : mode === 'disabled'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-sky-500/20 text-sky-400'
                }`}
            >
                {mode === 'enabled' ? 'SELALU AKTIF' : mode === 'disabled' ? 'NON-AKTIF' : 'OTOMATIS'}
            </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {OPTIONS.map((opt) => {
                const active = mode === opt.id;
                return (
                    <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange(opt.id)}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                            active
                                ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow-md'
                                : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                        }`}
                    >
                        <div className="text-sm font-bold text-[var(--color-text-primary)]">{opt.title}</div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] mt-1 leading-relaxed">
                            {opt.desc}
                        </div>
                    </button>
                );
            })}
        </div>
    </div>
);
