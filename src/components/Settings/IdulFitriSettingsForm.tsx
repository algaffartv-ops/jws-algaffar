/**
 * Idul Fitri Settings Form
 */

import { useState } from 'react';
import { Moon, Users, Timer, ChevronUp, ChevronDown, ToggleLeft, ToggleRight, Clock, Calendar } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { IdulFitriSettings, TimeSlot } from '../../types/appState';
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

const Toggle = ({ enabled, onChange, label }: { enabled: boolean; onChange: (v: boolean) => void; label: string }) => (
    <button onClick={() => onChange(!enabled)}
        className="flex items-center gap-3 w-full p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:bg-[var(--color-bg-secondary)] transition-all">
        {enabled ? <ToggleRight className="w-8 h-8 text-emerald-500" /> : <ToggleLeft className="w-8 h-8 text-[var(--color-text-secondary)]" />}
        <span className={`font-medium ${enabled ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>{label}</span>
    </button>
);

// Time Slot Editor Component
const TimeSlotEditor = ({ slot, onChange }: {
    slot: TimeSlot; onChange: (s: TimeSlot) => void;
}) => {
    const formatTime = (hour: number, minute: number) => {
        return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    };

    return (
        <div className={`p-4 rounded-xl border-2 transition-all ${slot.enabled ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[var(--color-bg-primary)] border-[var(--color-border)]'}`}>
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${slot.enabled ? 'bg-emerald-500/20' : 'bg-[var(--color-bg-secondary)]'}`}>
                    <Clock className={`w-5 h-5 ${slot.enabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'}`} />
                </div>
                <span className={`font-bold ${slot.enabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'}`}>
                    {formatTime(slot.startHour, slot.startMinute)} - {formatTime(slot.endHour, slot.endMinute)}
                </span>
                <div className="flex-1" />
                <button onClick={() => onChange({ ...slot, enabled: !slot.enabled })}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${slot.enabled ? 'bg-emerald-500 text-white' : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)]'}`}>
                    {slot.enabled ? 'AKTIF' : 'NONAKTIF'}
                </button>
            </div>
            {slot.enabled && (
                <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                    <label className="text-xs text-[var(--color-text-secondary)] uppercase">Jam Mulai</label>
                    <div className="flex gap-2">
                        <select value={slot.startHour} onChange={(e) => onChange({ ...slot, startHour: parseInt(e.target.value) })}
                            className="flex-1 p-2 rounded-lg border border-[var(--color-border)]">
                            {Array.from({ length: 24 }, (_, i) => (
                                <option key={i} value={i}>{i.toString().padStart(2, '0')}</option>
                            ))}
                        </select>
                        <select value={slot.startMinute} onChange={(e) => onChange({ ...slot, startMinute: parseInt(e.target.value) })}
                            className="flex-1 p-2 rounded-lg border border-[var(--color-border)]">
                            {Array.from({ length: 60 }, (_, i) => (
                                <option key={i} value={i}>{i.toString().padStart(2, '0')}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-xs text-[var(--color-text-secondary)] uppercase">Jam Selesai</label>
                    <div className="flex gap-2">
                        <select value={slot.endHour} onChange={(e) => onChange({ ...slot, endHour: parseInt(e.target.value) })}
                            className="flex-1 p-2 rounded-lg border border-[var(--color-border)]">
                            {Array.from({ length: 24 }, (_, i) => (
                                <option key={i} value={i}>{i.toString().padStart(2, '0')}</option>
                            ))}
                        </select>
                        <select value={slot.endMinute} onChange={(e) => onChange({ ...slot, endMinute: parseInt(e.target.value) })}
                            className="flex-1 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] p-2 rounded-lg border border-[var(--color-border)]">
                            {Array.from({ length: 60 }, (_, i) => (
                                <option key={i} value={i}>{i.toString().padStart(2, '0')}</option>
                            ))}
                        </select>
                    </div>
                </div>
                </div>
            )}
        </div>
    );
};

// ==================== MAIN FORM ====================

type SubTab = 'toggle' | 'petugas' | 'slideshow';

const IdulFitriSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const idulFitri = settings.idulFitri;
    const [subTab, setSubTab] = useState<SubTab>('toggle');

    const updateIdulFitri = (updates: Partial<IdulFitriSettings>) => {
        setSettings({ ...settings, idulFitri: { ...idulFitri, ...updates } });
    };

    const primaryTimeSlot = idulFitri.timeSlots[0];
    const updateTimeSlot = (slot: TimeSlot) => {
        updateIdulFitri({ timeSlots: [slot] });
    };

    const tabs = [
        { id: 'toggle' as SubTab, label: 'Mode', icon: Moon },
        { id: 'petugas' as SubTab, label: 'Petugas', icon: Users },
        { id: 'slideshow' as SubTab, label: 'Rotasi', icon: Timer },
    ];


    return (
        <div className="h-full flex flex-col">
            {idulFitri.enabled && (
                <div className="flex gap-2 mb-6 p-1 bg-[var(--color-bg-secondary)] rounded-xl w-fit flex-wrap">
                    {tabs.map(tab => {
                        const Icon = tab.icon;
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
                {(!idulFitri.enabled || subTab === 'toggle') && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Idul Fitri</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            <Toggle
                                enabled={idulFitri.enabled}
                                onChange={(v) => {
                                    updateIdulFitri({ enabled: v });
                                    if (!v) setSubTab('toggle');
                                }}
                                label={idulFitri.enabled ? 'Idul Fitri Mode AKTIF' : 'Idul Fitri Mode NONAKTIF'}
                            />

                            {idulFitri.enabled && (
                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Jadwal Tampil</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] uppercase font-semibold">
                                            <Calendar className="w-3 h-3" /> Tanggal Masehi
                                        </label>
                                        <input
                                            type="date"
                                            value={idulFitri.date}
                                            onChange={(e) => {
                                                updateIdulFitri({ date: e.target.value });
                                                e.target.blur();
                                            }}
                                            className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] p-3 rounded-xl border border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] uppercase font-semibold">
                                            <Moon className="w-3 h-3" /> Tahun Hijriah
                                        </label>
                                        <DebouncedTextInput
                                            value={idulFitri.hijriYear}
                                            onChange={(v) => updateIdulFitri({ hijriYear: v })}
                                            placeholder="Contoh: 1447"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3 pt-4 border-t border-[var(--color-border)/30]">
                                    <h4 className="text-xs font-bold text-[var(--color-text-secondary)] uppercase">Window Waktu Tampil</h4>
                                    {primaryTimeSlot && (
                                        <TimeSlotEditor
                                            key={primaryTimeSlot.id}
                                            slot={primaryTimeSlot}
                                            onChange={updateTimeSlot}
                                        />
                                    )}
                                </div>
                            </div>
                            )}
                        </div>
                    </div>
                )}

                {idulFitri.enabled && subTab === 'petugas' && (
                    <div className="space-y-4">
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <DebouncedTextInput label="Khotib Sholat Id" value={idulFitri.petugas.khotib}
                                    onChange={(v) => updateIdulFitri({ petugas: { ...idulFitri.petugas, khotib: v } })} />
                                <DebouncedTextInput label="Imam Sholat Id" value={idulFitri.petugas.imam}
                                    onChange={(v) => updateIdulFitri({ petugas: { ...idulFitri.petugas, imam: v } })} />
                            </div>
                            
                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <h4 className="font-semibold text-[var(--color-text-primary)]">Custom Message Overlay</h4>
                                <DebouncedTextInput
                                    label="Pesan Sholat Id"
                                    value={idulFitri.sholatMessage || ''}
                                    onChange={(v) => updateIdulFitri({ sholatMessage: v })}
                                    placeholder="Contoh: Gema Idul Fitri - Raih Kemenangan"
                                />
                                <DebouncedTextInput
                                    label="Pesan Khutbah Id"
                                    value={idulFitri.khutbahMessage || ''}
                                    onChange={(v) => updateIdulFitri({ khutbahMessage: v })}
                                    placeholder="Contoh: Menyimak Khutbah Idul Fitri"
                                />
                            </div>
                        </div>
                    </div>
                )}


                {subTab === 'slideshow' && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Durasi Khusus Idul Fitri</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl mb-4">
                                <p className="text-xs text-blue-200/70 leading-relaxed">
                                    <strong>INFO ROTASI:</strong> Slideshow Idul Fitri secara otomatis menampilkan Petugas dan Laporan Keuangan Ramadhan. 
                                    Jumlah putaran dan durasi standby mengikuti <strong>Pengaturan &gt; Fullscreen Standby</strong>.
                                </p>
                            </div>
                            
                            <div className="space-y-4">
                                <NumberStepper label="Durasi Sholat Idul Fitri" value={idulFitri.sholatIdulFitriDuration}
                                    onChange={(v) => updateIdulFitri({ sholatIdulFitriDuration: v })}
                                    min={1} max={180} unit="menit" />
                                <NumberStepper label="Durasi Khutbah Idul Fitri" value={idulFitri.khutbahIdulFitriDuration}
                                    onChange={(v) => updateIdulFitri({ khutbahIdulFitriDuration: v })}
                                    min={1} max={180} unit="menit" />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IdulFitriSettingsForm;
