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
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                <div className="flex items-center gap-5">
                    <div className="p-4 bg-amber-500/20 rounded-[1.5rem] border border-amber-500/10">
                        <Clock className="w-8 h-8 text-amber-500" />
                    </div>
                    <div>
                        <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Penjadwalan Otomatis</h3>
                        <p className="text-white/30 text-xs font-bold uppercase tracking-widest">
                            Konfigurasi waktu putar rutin sistem
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onAddSchedule}
                    className="flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-amber-500/20 active:scale-95 translate-y-0 hover:-translate-y-1"
                >
                    <Plus className="w-5 h-5" /> TAMBAH JADWAL BARU
                </button>
            </div>

            <div className="space-y-6">
                {schedules.length === 0 ? (
                    <div className="py-24 text-center bg-white/5 rounded-[2.5rem] border border-dashed border-white/10 opacity-30">
                        <Calendar className="w-20 h-20 text-white/20 mx-auto mb-8" />
                        <p className="text-white/60 text-lg font-black uppercase tracking-tighter">
                            Belum Ada Jadwal Terdaftar
                        </p>
                        <p className="text-white/20 text-xs mt-2 uppercase tracking-[0.2em]">
                            Klik tombol diatas untuk membuat jadwal pertama Anda
                        </p>
                    </div>
                ) : (
                    schedules.map((item, idx) => (
                        <div
                            key={item.id}
                            className="bg-[var(--color-bg-primary)] border border-white/5 rounded-[2rem] p-8 transition-all hover:bg-white/[0.02] hover:border-amber-500/20 shadow-lg relative group/card"
                        >
                            <div className="flex flex-col xl:flex-row gap-10 items-center">
                                {/* Left: Indicator & Time */}
                                <div className="xl:w-[220px] flex items-center gap-6">
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={item.enabled}
                                        aria-label="Aktifkan jadwal audio"
                                        className={`w-14 h-7 rounded-full p-1 cursor-pointer transition-all duration-300 shrink-0 ${
                                            item.enabled
                                                ? 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                                : 'bg-white/10'
                                        }`}
                                        onClick={() => onUpdateSchedule(idx, { enabled: !item.enabled })}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 ${
                                                item.enabled ? 'translate-x-7' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>

                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-1">
                                            Trigger Time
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
                                            className="bg-transparent text-4xl font-black font-mono text-amber-500 outline-none hover:text-amber-400 p-0 transition-colors"
                                        />
                                    </div>
                                </div>

                                {/* Middle: Days/Type */}
                                <div className="xl:w-[320px] space-y-4">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">
                                            Repetisi
                                        </span>
                                        <span className="text-[10px] font-black text-amber-500/50 uppercase tracking-widest">
                                            {item.type === 'weekly' ? 'Rutin Mingguan' : 'Satu Kali'}
                                        </span>
                                    </div>

                                    {item.type === 'weekly' ? (
                                        <div className="flex justify-between p-1.5 bg-black/30 rounded-2xl border border-white/5">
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
                                                        className={`w-8 h-8 rounded-xl text-[9px] font-black transition-all duration-300 ${
                                                            isActive
                                                                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                                                                : 'text-white/20 hover:bg-white/5 hover:text-white/40'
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
                                            className="w-full bg-black/30 border border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-white outline-none focus:ring-1 focus:ring-amber-500/30 transition-all font-mono"
                                        />
                                    )}
                                </div>

                                {/* Right: Asset & Duration */}
                                <div className="xl:flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">
                                            Asset Audio
                                        </label>
                                        <div className="relative group/sel">
                                            <select
                                                value={item.selectedFile}
                                                onChange={(e) => onUpdateSchedule(idx, { selectedFile: e.target.value })}
                                                className="w-full appearance-none bg-black/40 border border-white/10 rounded-2xl px-5 py-4 outline-none text-[10px] font-black text-amber-500 uppercase tracking-widest cursor-pointer hover:border-amber-500/30 transition-all"
                                            >
                                                <option value="">-- PILIH AUDIO --</option>
                                                {customFiles.map((f) => (
                                                    <option key={f.name} value={f.name}>
                                                        {f.name.replace(/_/g, ' ').toUpperCase()}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/20 group-hover/sel:text-amber-500 transition-colors">
                                                <ChevronDown className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">
                                            Durasi Playback
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                min={1}
                                                max={120}
                                                value={item.duration}
                                                onChange={(e) =>
                                                    onUpdateSchedule(idx, { duration: parseInt(e.target.value) || 1 })
                                                }
                                                className="w-full bg-black/30 border border-white/5 rounded-2xl px-5 py-4 pr-16 outline-none text-sm font-mono font-black text-white focus:ring-1 focus:ring-amber-500/30 transition-all"
                                            />
                                            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[9px] font-black text-white/20 uppercase tracking-[0.1em]">
                                                MIN
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Delete */}
                                <div className="xl:absolute xl:top-8 xl:right-8">
                                    <button
                                        type="button"
                                        onClick={() => onDeleteSchedule(item.id)}
                                        className="p-3 rounded-2xl bg-white/5 hover:bg-rose-500 text-white/10 hover:text-white transition-all duration-300 opacity-100 xl:opacity-0 xl:group-hover/card:opacity-100 xl:translate-x-4 xl:group-hover/card:translate-x-0"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className={`w-1.5 h-1.5 rounded-full ${item.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">
                                        Next Run:
                                    </span>
                                    <span className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-tighter">
                                        {getNextRunText(item)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    </div>
);
