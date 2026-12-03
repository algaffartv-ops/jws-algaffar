import React from 'react';
import { Clock } from 'lucide-react';
import { TimeSlot } from '../../types/appState';
import { Select } from './Select';
import { ToggleSwitch } from './ToggleSwitch';

export interface TimeSlotEditorProps {
    slot: TimeSlot;
    onChange: (slot: TimeSlot) => void;
    className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => ({
    value: i,
    label: i.toString().padStart(2, '0'),
}));

const MINUTES = Array.from({ length: 60 }, (_, i) => ({
    value: i,
    label: i.toString().padStart(2, '0'),
}));

const formatTime = (hour: number, minute: number) =>
    `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

export const TimeSlotEditor: React.FC<TimeSlotEditorProps> = ({
    slot,
    onChange,
    className = '',
}) => {
    return (
        <div
            className={`p-4 rounded-xl border-2 transition-all ${
                slot.enabled
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-[var(--color-bg-primary)] border-[var(--color-border)]'
            } ${className}`}
        >
            <div className="flex items-center gap-3">
                <div
                    className={`p-2 rounded-lg ${
                        slot.enabled ? 'bg-emerald-500/20' : 'bg-[var(--color-bg-secondary)]'
                    }`}
                >
                    <Clock
                        className={`w-5 h-5 ${
                            slot.enabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'
                        }`}
                    />
                </div>
                <span
                    className={`font-bold ${
                        slot.enabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'
                    }`}
                >
                    {formatTime(slot.startHour, slot.startMinute)} - {formatTime(slot.endHour, slot.endMinute)}
                </span>
                <div className="flex-1" />
                <ToggleSwitch
                    variant="pill"
                    checked={slot.enabled}
                    onChange={(enabled) => onChange({ ...slot, enabled })}
                    ariaLabel="Aktifkan slot waktu"
                />
            </div>

            {slot.enabled && (
                <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="space-y-2">
                        <label className="text-xs text-[var(--color-text-secondary)] uppercase">
                            Jam Mulai
                        </label>
                        <div className="flex gap-2">
                            <Select
                                value={slot.startHour}
                                options={HOURS}
                                onChange={(e) =>
                                    onChange({ ...slot, startHour: parseInt(e.target.value, 10) })
                                }
                                className="flex-1"
                            />
                            <Select
                                value={slot.startMinute}
                                options={MINUTES}
                                onChange={(e) =>
                                    onChange({ ...slot, startMinute: parseInt(e.target.value, 10) })
                                }
                                className="flex-1"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs text-[var(--color-text-secondary)] uppercase">
                            Jam Selesai
                        </label>
                        <div className="flex gap-2">
                            <Select
                                value={slot.endHour}
                                options={HOURS}
                                onChange={(e) =>
                                    onChange({ ...slot, endHour: parseInt(e.target.value, 10) })
                                }
                                className="flex-1"
                            />
                            <Select
                                value={slot.endMinute}
                                options={MINUTES}
                                onChange={(e) =>
                                    onChange({ ...slot, endMinute: parseInt(e.target.value, 10) })
                                }
                                className="flex-1"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export interface TimeInputProps {
    hour: number;
    minute: number;
    onChange: (hour: number, minute: number) => void;
    label: string;
}

export const TimeInput: React.FC<TimeInputProps> = ({ hour, minute, onChange, label }) => {
    return (
        <div className="flex items-center justify-between bg-[var(--color-bg-primary)] rounded-lg p-3 border border-[var(--color-border)]">
            <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
            <div className="flex items-center gap-1">
                <input
                    type="number"
                    value={hour.toString().padStart(2, '0')}
                    onChange={(e) => {
                        const h = parseInt(e.target.value, 10) || 0;
                        if (h >= 0 && h <= 23) onChange(h, minute);
                    }}
                    min={0}
                    max={23}
                    className="w-20 text-center text-lg font-mono font-bold bg-[var(--color-bg-secondary)] rounded px-1 outline-none text-[var(--color-text-primary)]"
                />
                <span className="text-xl font-bold text-[var(--color-text-secondary)]">:</span>
                <input
                    type="number"
                    value={minute.toString().padStart(2, '0')}
                    onChange={(e) => {
                        const m = parseInt(e.target.value, 10) || 0;
                        if (m >= 0 && m <= 59) onChange(hour, m);
                    }}
                    min={0}
                    max={59}
                    className="w-20 text-center text-lg font-mono font-bold bg-[var(--color-bg-secondary)] rounded px-1 outline-none text-[var(--color-text-primary)]"
                />
            </div>
        </div>
    );
};
