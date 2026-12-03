import React from 'react';
import { CheckCircle } from 'lucide-react';
import { ModalShell, Button } from '../../ui';

export type TakjilImportPreview = { day: number; names: string[] }[];

export interface TakjilImportModalProps {
    preview: TakjilImportPreview;
    onConfirm: () => void;
    onCancel: () => void;
    targetDay: number | null;
}

export const TakjilImportModal: React.FC<TakjilImportModalProps> = ({
    preview,
    onConfirm,
    onCancel,
    targetDay,
}) => (
    <ModalShell
        zTier="critical"
        onClose={onCancel}
        closeOnEscape
        title="Preview Import Ta'jil"
        subtitle={
            targetDay ? (
                <span className="font-bold text-amber-500 uppercase">Target: Khusus Hari ke-{targetDay}</span>
            ) : undefined
        }
        panelClassName="max-h-[80%]"
        footer={
            <div className="flex items-center gap-3">
                <Button variant="outline" onClick={onCancel} className="flex-1">
                    Batal
                </Button>
                <Button
                    variant="primary"
                    onClick={onConfirm}
                    disabled={preview.length === 0}
                    leftIcon={<CheckCircle className="w-4 h-4" />}
                    className="flex-1 font-bold"
                >
                    Terapkan ({preview.reduce((s, r) => s + r.names.length, 0)} nama)
                </Button>
            </div>
        }
    >
        <div className="p-4 space-y-2">
            {preview.length === 0 && (
                <p className="text-center text-[var(--color-text-secondary)] py-8">Tidak ada data valid di file ini.</p>
            )}
            {preview.map(({ day, names }) => (
                <div key={day} className="bg-[var(--color-bg-primary)] rounded-xl p-3 border border-[var(--color-border)]">
                    <p className="text-xs font-bold text-[var(--color-text-secondary)] uppercase mb-1">Hari ke-{day}</p>
                    <div className="flex flex-wrap gap-1">
                        {names.map((n, i) => (
                            <span
                                key={i}
                                className="text-sm bg-[var(--color-accent)]/20 text-[var(--color-accent)] px-2 py-0.5 rounded-full"
                            >
                                {n}
                            </span>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    </ModalShell>
);
