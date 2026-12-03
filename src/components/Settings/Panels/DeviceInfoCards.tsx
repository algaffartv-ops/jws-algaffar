import React from 'react';
import { FolderOpen } from 'lucide-react';

export const AudioFolderInfoCard: React.FC = () => (
    <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-3">
        <div className="flex items-center gap-2.5">
            <FolderOpen className="w-5 h-5 text-[var(--color-accent)]" />
            <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                Info Folder Audio &amp; Aset Lokal
            </h4>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)]">
            File audio lokal disimpan di direktori data aplikasi:
        </p>
        <code className="block p-3 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl text-xs text-[var(--color-accent)] font-mono">
            appDataDir/jws-assets/audio/
        </code>
        <p className="text-xs text-[var(--color-text-secondary)]">
            Struktur folder: <code>tartil/</code>, <code>tarhim/</code>, <code>adzan/</code>, <code>custom/</code>
        </p>
    </div>
);

const DESKTOP_SHORTCUTS = [
    { key: 'F2 / Ctrl+M', action: 'Buka Quick Access Hub (Grid 4x3)' },
    { key: 'Ctrl+T', action: 'Buka / Tutup Pengaturan Penuh' },
    { key: 'Ctrl+D', action: 'Simulasi & Debug 30 State JWS' },
    { key: 'Ctrl+G', action: 'Minimize Jendela Aplikasi' },
    { key: 'Esc', action: 'Tutup Modal / Kembali ke Standby' },
    { key: '↑ ↑ ↓ ↓ Enter', action: 'Pola Remote Buka Pengaturan' },
];

export const KeyboardShortcutsCard: React.FC = () => (
    <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
        <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
            Pintasan Keyboard Desktop (Linux / Windows / macOS)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DESKTOP_SHORTCUTS.map((item) => (
                <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]"
                >
                    <code className="px-2 py-1 rounded bg-[var(--color-bg-secondary)] text-[var(--color-accent)] text-xs font-bold">
                        {item.key}
                    </code>
                    <span className="text-xs text-[var(--color-text-secondary)] text-right">{item.action}</span>
                </div>
            ))}
        </div>
    </div>
);
