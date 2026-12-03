import React from 'react';
import { Trash2, Sparkles } from 'lucide-react';
import {
    LiveModeSlot,
    LiveModeSettings,
    PRAYER_IDS,
    PrayerId,
    DEFAULT_LIVE_PRESETS,
} from '../../../types/appState';
import { extractYouTubeId } from '../../../utils/youtube';
import DebouncedNumberInput from '../Shared/DebouncedNumberInput';

const PRAYER_LABELS: Record<PrayerId, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya',
};

export interface LiveScheduleSlotCardProps {
    slot: LiveModeSlot;
    index: number;
    presets: NonNullable<LiveModeSettings['presets']>;
    onUpdate: (updates: Partial<LiveModeSlot>) => void;
    onRemove: () => void;
}

export const LiveScheduleSlotCard: React.FC<LiveScheduleSlotCardProps> = ({
    slot,
    index,
    presets,
    onUpdate,
    onRemove,
}) => {
    const currentChannelType =
        slot.channelType ||
        (slot.channelId === presets.madinahId || slot.channelId === '9A1S0xAPVIs'
            ? 'madinah'
            : slot.channelId === presets.makkahId || slot.channelId === 'Cm1v4bteXbI'
              ? 'makkah'
              : 'custom');

    return (
        <div className="bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            {/* Slot Header */}
            <div className="px-5 py-3 bg-[var(--color-bg-secondary)]/70 border-b border-[var(--color-border)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-black text-xs">
                        {index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            role="switch"
                            aria-checked={slot.enabled}
                            onClick={() => onUpdate({ enabled: !slot.enabled })}
                            className={`w-9 h-5 rounded-full relative transition-colors outline-none ${
                                slot.enabled ? 'bg-emerald-500' : 'bg-slate-600'
                            }`}
                        >
                            <div
                                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                                    slot.enabled ? 'translate-x-4' : ''
                                }`}
                            />
                        </button>
                        <span
                            className={`text-[10px] font-black uppercase tracking-wider ${
                                slot.enabled ? 'text-emerald-500' : 'text-slate-500'
                            }`}
                        >
                            {slot.enabled ? 'Aktif' : 'Off'}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onRemove}
                    className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                    title="Hapus Jadwal"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Slot Body */}
            <div className="p-5 space-y-4">
                <div className="space-y-2">
                    <label className="text-[10px] font-black text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Pilih Saluran:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                onUpdate({
                                    channelType: 'makkah',
                                    channelName: 'Makkah Live',
                                    channelId: extractYouTubeId(presets.makkahId) || DEFAULT_LIVE_PRESETS.makkahId,
                                })
                            }
                            className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${
                                currentChannelType === 'makkah'
                                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                            }`}
                        >
                            🕋 Makkah
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                onUpdate({
                                    channelType: 'madinah',
                                    channelName: 'Madinah Live',
                                    channelId: extractYouTubeId(presets.madinahId) || DEFAULT_LIVE_PRESETS.madinahId,
                                })
                            }
                            className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${
                                currentChannelType === 'madinah'
                                    ? 'bg-teal-500/10 border-teal-500 text-teal-400 font-bold'
                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                            }`}
                        >
                            🕌 Madinah
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                onUpdate({
                                    channelType: 'custom',
                                    channelName: 'Custom Live',
                                })
                            }
                            className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${
                                currentChannelType === 'custom'
                                    ? 'bg-blue-500/10 border-blue-500 text-blue-400 font-bold'
                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                            }`}
                        >
                            🔗 Kustom
                        </button>
                    </div>

                    {currentChannelType === 'custom' && (
                        <input
                            type="text"
                            value={slot.channelId || ''}
                            onChange={(e) => onUpdate({ channelId: e.target.value })}
                            placeholder="Masukkan Video ID / URL YouTube..."
                            className="w-full bg-[var(--color-bg-secondary)] px-3 py-2 rounded-xl border border-[var(--color-border)] text-xs font-mono focus:border-blue-500 outline-none transition-all mt-1"
                        />
                    )}
                </div>

                {/* Acuan Waktu & Target Sholat */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--color-border)]/50 pt-3">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-[var(--color-text-secondary)] uppercase tracking-wider">
                            Acuan Waktu:
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                            <button
                                type="button"
                                onClick={() => onUpdate({ triggerState: 'tartil' })}
                                className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold transition-all text-center ${
                                    slot.triggerState === 'tartil'
                                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                }`}
                            >
                                Sebelum Tartil
                            </button>
                            <button
                                type="button"
                                onClick={() => onUpdate({ triggerState: 'sholat' })}
                                className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold transition-all text-center ${
                                    slot.triggerState === 'sholat'
                                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                }`}
                            >
                                Sesudah Sholat
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-[var(--color-text-secondary)] uppercase tracking-wider">
                            Sholat:
                        </label>
                        <div className="grid grid-cols-5 gap-1">
                            {PRAYER_IDS.map((p) => {
                                const isSelected = slot.targetPrayers?.includes(p);
                                return (
                                    <button
                                        key={p}
                                        type="button"
                                        onClick={() => {
                                            const current = slot.targetPrayers || [];
                                            const next = isSelected
                                                ? current.filter((id) => id !== p)
                                                : [...current, p];
                                            onUpdate({ targetPrayers: next });
                                        }}
                                        className={`py-1 px-0.5 rounded-lg border text-[9px] font-black uppercase transition-all ${
                                            isSelected
                                                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                                                : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] opacity-35 text-[var(--color-text-secondary)]'
                                        }`}
                                    >
                                        {PRAYER_LABELS[p]}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Offset Waktu */}
                <div className="grid grid-cols-2 gap-3 border-t border-[var(--color-border)]/50 pt-3">
                    <div className="space-y-1">
                        <span className="text-[9px] font-bold text-[var(--color-text-secondary)] uppercase">
                            Mulai (Offset Mnt)
                        </span>
                        <DebouncedNumberInput
                            label=""
                            value={slot.startOffset}
                            onChange={(v) => onUpdate({ startOffset: v })}
                            min={0}
                            max={120}
                        />
                    </div>
                    <div className="space-y-1">
                        <span className="text-[9px] font-bold text-[var(--color-text-secondary)] uppercase">
                            Berhenti (Offset Mnt)
                        </span>
                        <DebouncedNumberInput
                            label=""
                            value={slot.stopOffset}
                            onChange={(v) => onUpdate({ stopOffset: v })}
                            min={0}
                            max={120}
                        />
                    </div>
                </div>

                {/* Deskripsi Jadwal */}
                <div className="bg-emerald-500/5 border border-emerald-500/15 p-2.5 rounded-xl flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <p className="text-[11px] text-emerald-300 leading-snug">
                        {slot.triggerState === 'tartil'
                            ? `Mulai ${slot.startOffset} mnt sebelum Tartil hingga ${slot.stopOffset} mnt sebelum Tartil.`
                            : `Mulai ${slot.startOffset} mnt sesudah Sholat hingga ${slot.stopOffset} mnt sesudah Sholat.`}
                    </p>
                </div>
            </div>
        </div>
    );
};
