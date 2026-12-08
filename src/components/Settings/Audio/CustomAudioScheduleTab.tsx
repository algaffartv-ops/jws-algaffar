import React from 'react';
import { Clock, Plus, Trash2, Calendar, ChevronDown } from 'lucide-react';
import { CustomAudioSchedule } from '../../../types/appState';
import { CustomAudioFileItem } from './CustomAudioLibraryTab';

export interface CustomAudioScheduleTabProps {
    schedules: CustomAudioSchedule[];
    customFiles: CustomAudioFileItem[];
    onAddSchedule: () => void;
    onUpdateSchedule: (idx: number, patch: Partial<CustomAudioSchedule>) => void;
    onDeleteSchedule: (id: string) => void;
}

const getNextRunText = (item: CustomAudioSchedule) => {
    if (!item.enabled) return 'Nonaktif';
    if (item.type === 'once') return `Sekali: ${item.date || 'Belum diatur'}`;

    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return item.days.length === 7
        ? 'Setiap Hari'
        : item.days.length === 0
          ? 'Belum diatur'
          : item.days.map((d) => days[d]).join(', ');
};

export const CustomAudioScheduleTab: React.FC<CustomAudioScheduleTabProps> = ({
    schedules,
    customFiles,
    onAddSchedule,
    onUpdateSchedule,
    onDeleteSchedule,
}) => (
    <div className="space-y-6">
        <div className="bg-[var(--color-bg-secondary)] rounded-xl p-6 border border-[var(--color-border)] shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-[var(--color-accent)]/20 rounded-lg">
                        <Clock className="w-5 h-5 text-[var(--color-accent)]" />
                    </div>
                    <div>
                        <h4 className="font-bold text-[var(--color-text-primary)]">Penjadwalan Otomatis</h4>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Atur waktu putar rutin harian atau mingguan ({schedules.length} jadwal)
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onAddSchedule}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-bg-secondary)] font-bold text-xs rounded-lg transition-all shadow-sm shrink-0"
                >
                    <Plus className="w-4 h-4" /> Tambah Jadwal Baru
                </button>
            </div>

            <div className="space-y-4">
                {schedules.length === 0 ? (
                    <div className="py-12 text-center bg-[var(--color-bg-primary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                        <div className="w-14 h-14 bg-[var(--color-bg-secondary)] rounded-full flex items-center justify-center mx-auto mb-3 border border-[var(--color-border)]">
                            <Calendar className="w-7 h-7 text-[var(--color-text-secondary)]" />
                        </div>
                        <p className="text-sm font-bold text-[var(--color-text-primary)]">
                            Belum Ada Jadwal Terdaftar
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                            Klik <strong>Tambah Jadwal Baru</strong> di atas untuk membuat jadwal pertama Anda.
                        </p>
                    </div>
                ) : (
                    schedules.map((item, idx) => (
                        <div
                            key={item.id}
                            className="bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]/40 rounded-xl p-5 transition-all"
                        >
                            <div className="flex flex-col xl:flex-row gap-6 items-start xl:items-center">
                                {/* Left: Toggle & Time */}
                                <div className="xl:w-[200px] flex items-center gap-4 shrink-0">
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={item.enabled}
                                        aria-label="Aktifkan jadwal audio"
                                        className={`w-12 h-6 rounded-full p-0.5 cursor-pointer transition-all duration-300 shrink-0 ${
                                            item.enabled
                                                ? 'bg-[var(--color-accent)]'
                                                : 'bg-[var(--color-bg-secondary)] border border-[var(--color-border)]'
                                        }`}
                                        onClick={() => onUpdateSchedule(idx, { enabled: !item.enabled })}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 ${
                                                item.enabled ? 'translate-x-6' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>

                                    <div className="flex flex-col">
                                        <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] mb-0.5">
                                            Jam Putar
                                        </span>
                                        <input
                                            type="time"
                                            value={`${item.hour.toString().padStart(2, '0')}:${item.minute
                                                .toString()
                                                .padStart(2, '0')}`}
                                            onChange={(e) => {
                                                const [h, m] = e.target.value.split(':').map(Number);
                                                onUpdateSchedule(idx, { hour: h, minute: m });
                                            }}
                                            className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-2.5 py-1 text-lg font-bold font-mono text-[var(--color-accent)] outline-none focus:border-[var(--color-accent)]"
                                            style={{ colorScheme: 'dark' }}
                                        />
                                    </div>
                                </div>

                                {/* Middle: Days/Type */}
                                <div className="xl:w-[280px] space-y-2 w-full">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                                            Repetisi
                                        </span>
                                        <span className="text-[11px] font-bold text-[var(--color-accent)]">
                                            {item.type === 'weekly' ? 'Rutin Mingguan' : 'Satu Kali'}
                                        </span>
                                    </div>

                                    {item.type === 'weekly' ? (
                                        <div className="flex justify-between p-1 bg-[var(--color-bg-secondary)] rounded-lg border border-[var(--color-border)]">
                                            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day, dIdx) => {
                                                const dayVal = dIdx === 6 ? 0 : dIdx + 1;
                                                const isActive = item.days.includes(dayVal);
                                                return (
                                                    <button
                                                        key={dIdx}
                                                        type="button"
                                                        onClick={() => {
                                                            const newDays = isActive
                                                                ? item.days.filter((d) => d !== dayVal)
                                                                : [...item.days, dayVal];
                                                            onUpdateSchedule(idx, { days: newDays });
                                                        }}
                                                        className={`w-8 h-8 rounded-md text-xs font-bold transition-all ${
                                                            isActive
                                                                ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)]'
                                                                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-primary)]'
                                                        }`}
                                                    >
                                                        {day[0]}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <input
                                            type="date"
                                            value={item.date || ''}
                                            onChange={(e) => {
                                                onUpdateSchedule(idx, { date: e.target.value });
                                                e.target.blur();
                                            }}
                                            className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)]"
                                            style={{ colorScheme: 'dark' }}
                                        />
                                    )}
                                </div>

                                {/* Right: Asset, Duration & Delete */}
                                <div className="xl:flex-1 flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full">
                                    <div className="flex-1 space-y-1.5">
                                        <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)]">
                                            File Audio
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={item.selectedFile}
                                                onChange={(e) => onUpdateSchedule(idx, { selectedFile: e.target.value })}
                                                className="w-full appearance-none bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-3 py-2 pr-8 outline-none text-xs font-semibold text-[var(--color-text-primary)] cursor-pointer focus:border-[var(--color-accent)]"
                                            >
                                                <option value="">-- Pilih Audio --</option>
                                                {customFiles.map((f) => (
                                                    <option key={f.name} value={f.name}>
                                                        {f.name.replace(/_/g, ' ')}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--color-text-secondary)]">
                                                <ChevronDown className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-full sm:w-28 space-y-1.5">
                                        <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)]">
                                            Durasi (Mnt)
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={120}
                                            value={item.duration}
                                            onChange={(e) =>
                                                onUpdateSchedule(idx, { duration: parseInt(e.target.value) || 1 })
                                            }
                                            className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-3 py-2 outline-none text-xs font-mono font-bold text-[var(--color-text-primary)] focus:border-[var(--color-accent)]"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteSchedule(item.id)}
                                        className="p-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-all shrink-0 self-end"
                                        title="Hapus Jadwal"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex items-center gap-2 text-xs">
                                <div className={`w-2 h-2 rounded-full ${item.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                <span className="text-[var(--color-text-secondary)]">Jadwal Aktif:</span>
                                <span className="font-bold text-[var(--color-accent)]">{getNextRunText(item)}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    </div>
);
