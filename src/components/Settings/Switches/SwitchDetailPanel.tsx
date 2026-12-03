import React from 'react';
import { Clock, Zap } from 'lucide-react';
import { SwitchConfig, SwitchSchedule } from '../../../types/switchSettings';
import { PrayerId } from '../../../types/appState';

const PRAYERS: { id: PrayerId; label: string }[] = [
    { id: 'fajr', label: 'Subuh' },
    { id: 'dhuhr', label: 'Dzuhur' },
    { id: 'asr', label: 'Ashar' },
    { id: 'maghrib', label: 'Maghrib' },
    { id: 'isha', label: 'Isya' },
];

export interface SwitchDetailPanelProps {
    selectedSwitch: SwitchConfig;
    onUpdateSwitch: (updates: Partial<SwitchConfig>) => void;
    onUpdateSchedule: (prayerId: PrayerId, updates: Partial<SwitchSchedule>) => void;
}

export const SwitchDetailPanel: React.FC<SwitchDetailPanelProps> = ({
    selectedSwitch,
    onUpdateSwitch,
    onUpdateSchedule,
}) => (
    <div className="space-y-6">
        {/* Editable Label + Enable Toggle */}
        <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/10">
            <div className="flex-1 mr-4">
                <label className="text-xs uppercase tracking-wider text-white/40 font-bold mb-1 block">
                    Nama Saklar
                </label>
                <input
                    type="text"
                    value={selectedSwitch.label}
                    onChange={(e) => onUpdateSwitch({ label: e.target.value.toUpperCase() })}
                    className="bg-transparent text-xl font-bold text-white border-b border-white/10 focus:border-blue-500/50 focus:outline-none w-full pb-1 transition-colors"
                    placeholder="Nama Saklar..."
                />
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={selectedSwitch.enabled}
                onClick={() => onUpdateSwitch({ enabled: !selectedSwitch.enabled })}
                className="flex items-center group outline-none"
            >
                <span className="mr-3 text-sm text-white/60 group-focus:text-white">Aktif</span>
                <div className="relative">
                    <div
                        className={`block w-12 h-7 rounded-full transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
                            selectedSwitch.enabled ? 'bg-blue-500' : 'bg-white/10'
                        }`}
                    >
                        <div
                            className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${
                                selectedSwitch.enabled ? 'translate-x-5' : ''
                            }`}
                        />
                    </div>
                </div>
            </button>
        </div>

        {/* Trigger Type Selection */}
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            <button
                type="button"
                onClick={() => onUpdateSwitch({ triggerType: 'prayer' })}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm font-bold ${
                    selectedSwitch.triggerType === 'prayer'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-white/40 hover:text-white/60'
                }`}
            >
                <Clock size={16} /> Berdasarkan Waktu Sholat
            </button>
            <button
                type="button"
                onClick={() => {
                    const updates: Partial<SwitchConfig> = { triggerType: 'state' };
                    if (!selectedSwitch.onState) updates.onState = { state: 'adzan', offset: 0 };
                    if (!selectedSwitch.offState) updates.offState = { state: 'pelaksanaan_sholat', offset: 5 };
                    onUpdateSwitch(updates);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm font-bold ${
                    selectedSwitch.triggerType === 'state'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-white/40 hover:text-white/60'
                }`}
            >
                <Zap size={16} /> Berdasarkan Status Aplikasi
            </button>
        </div>

        {selectedSwitch.triggerType === 'prayer' ? (
            <div className="grid grid-cols-1 gap-4">
                <div className="p-2">
                    <h4 className="text-sm font-bold text-blue-400 flex items-center gap-2 mb-1">
                        <Clock size={18} /> Penjadwalan Waktu Sholat
                    </h4>
                    <p className="text-xs text-white/40 mb-4">
                        Saklar akan otomatis ON/OFF mengikuti jadwal sholat harian.
                    </p>
                </div>
                {PRAYERS.map((prayer) => (
                    <div
                        key={prayer.id}
                        className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-all group"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-all">
                                <Clock size={20} />
                            </div>
                            <span className="font-bold text-lg text-white">{prayer.label}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs uppercase tracking-wider text-white/40 font-bold ml-1">
                                    Menyala Sebelum (Menit)
                                </label>
                                <input
                                    type="number"
                                    placeholder="Kosongkan jika tidak dipakai"
                                    value={selectedSwitch.schedules[prayer.id].onOffset || ''}
                                    onChange={(e) =>
                                        onUpdateSchedule(prayer.id, {
                                            onOffset: e.target.value ? parseInt(e.target.value) : null,
                                        })
                                    }
                                    className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs uppercase tracking-wider text-white/40 font-bold ml-1">
                                    Padam Sesudah (Menit)
                                </label>
                                <input
                                    type="number"
                                    placeholder="Kosongkan jika tidak dipakai"
                                    value={selectedSwitch.schedules[prayer.id].offOffset || ''}
                                    onChange={(e) =>
                                        onUpdateSchedule(prayer.id, {
                                            offOffset: e.target.value ? parseInt(e.target.value) : null,
                                        })
                                    }
                                    className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                <div className="space-y-4">
                    <h4 className="font-bold text-blue-400 flex items-center gap-2">
                        <Zap size={18} /> Trigger Berdasarkan State
                    </h4>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <label className="text-sm text-white/60 font-medium">Kondisi Menyala (ON)</label>
                            <div className="flex gap-2">
                                <select
                                    value={selectedSwitch.onState?.state}
                                    onChange={(e) =>
                                        onUpdateSwitch({
                                            onState: { ...selectedSwitch.onState!, state: e.target.value },
                                        })
                                    }
                                    className="flex-1 border border-white/10 rounded-xl p-3 text-sm"
                                >
                                    <option value="tartil">Saat Tartil</option>
                                    <option value="adzan">Saat Adzan</option>
                                    <option value="pelaksanaan_sholat">Saat Sholat</option>
                                </select>
                                <input
                                    type="number"
                                    value={selectedSwitch.onState?.offset}
                                    onChange={(e) =>
                                        onUpdateSwitch({
                                            onState: {
                                                ...selectedSwitch.onState!,
                                                offset: parseInt(e.target.value),
                                            },
                                        })
                                    }
                                    className="w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-center text-sm"
                                />
                            </div>
                            <p className="text-[10px] text-white/40 ml-1 mt-1">
                                * Offset negatif = SEBELUM, positif = SESUDAH
                            </p>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm text-white/60 font-medium">Kondisi Padam (OFF)</label>
                            <div className="flex gap-2">
                                <select
                                    value={selectedSwitch.offState?.state}
                                    onChange={(e) =>
                                        onUpdateSwitch({
                                            offState: { ...selectedSwitch.offState!, state: e.target.value },
                                        })
                                    }
                                    className="flex-1 border border-white/10 rounded-xl p-3 text-sm"
                                >
                                    <option value="tartil">Saat Tartil</option>
                                    <option value="adzan">Saat Adzan</option>
                                    <option value="pelaksanaan_sholat">Saat Sholat</option>
                                </select>
                                <input
                                    type="number"
                                    value={selectedSwitch.offState?.offset}
                                    onChange={(e) =>
                                        onUpdateSwitch({
                                            offState: {
                                                ...selectedSwitch.offState!,
                                                offset: parseInt(e.target.value),
                                            },
                                        })
                                    }
                                    className="w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-center text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
);
