import { memo } from 'react';
import { Plus, Trash2, FileDown } from 'lucide-react';

export interface TakjilDayRowProps {
    day: number;
    names: string[];
    onAddName: (day: number) => void;
    onUpdateName: (day: number, idx: number, val: string) => void;
    onRemoveName: (day: number, idx: number) => void;
    onImport: (day: number) => void;
}

export const TakjilDayRow = memo(({
    day,
    names,
    onAddName,
    onUpdateName,
    onRemoveName,
    onImport,
}: TakjilDayRowProps) => (
    <div className="bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
                <span className="font-bold text-[var(--color-text-primary)] text-sm">Hari ke-{day}</span>
                <button
                    type="button"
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
                    type="button"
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
                            type="button"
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

TakjilDayRow.displayName = 'TakjilDayRow';
