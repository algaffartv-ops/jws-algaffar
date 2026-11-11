import { Moon, Plus, Trash2, Volume2 } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { AppStateSettings } from '../../types/appState';

// Time input component
interface TimeInputProps {
    hour: number;
    minute: number;
    onChange: (hour: number, minute: number) => void;
    label: string;
}

const TimeInput = ({ hour, minute, onChange, label }: TimeInputProps) => {
    return (
        <div className="flex items-center justify-between bg-[var(--color-bg-primary)] rounded-lg p-3 border border-[var(--color-border)]">
            <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
            <div className="flex items-center gap-1">
                <input
                    type="number"
                    value={hour.toString().padStart(2, '0')}
                    onChange={(e) => {
                        const h = parseInt(e.target.value) || 0;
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
                        const m = parseInt(e.target.value) || 0;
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



const AppStateSettingsForm = () => {
    const { settings, setSettings } = useAppState();

    const updateScreensaver = (updates: Partial<AppStateSettings['screensaver']>) => {
        setSettings({
            ...settings,
            screensaver: {
                ...settings.screensaver,
                ...updates,
            },
        });
    };

    return (
        <div className="space-y-8">
            {/* Screensaver Settings */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <Moon className="w-5 h-5 text-[var(--color-accent)]" />
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Screensaver</h3>
                </div>

                <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] space-y-4">
                    {/* Enable toggle */}
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-[var(--color-text-primary)]">Aktifkan Screensaver</p>
                            <p className="text-sm text-[var(--color-text-secondary)]">Tampilkan screensaver pada jam tertentu</p>
                        </div>
                        <div
                            className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${settings.screensaver.enabled ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-border)]'
                                }`}
                            onClick={() => updateScreensaver({ enabled: !settings.screensaver.enabled })}
                        >
                            <div
                                className={`w-4 h-4 rounded-full bg-white transition-transform ${settings.screensaver.enabled ? 'translate-x-6' : 'translate-x-0'
                                    }`}
                            />
                        </div>
                    </div>

                    {settings.screensaver.enabled && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Jadwal Screensaver</h4>
                                <button
                                    onClick={() => {
                                        const newSchedules = [...(settings.screensaver.schedules || [])];
                                        newSchedules.push({
                                            enabled: true,
                                            startHour: 22,
                                            startMinute: 0,
                                            endHour: 4,
                                            endMinute: 0
                                        });
                                        updateScreensaver({ schedules: newSchedules });
                                    }}
                                    className="text-[10px] font-bold px-3 py-1.5 bg-[var(--color-accent)]/10 hover:bg-[var(--color-accent)]/20 text-[var(--color-accent)] rounded-lg border border-[var(--color-accent)]/30 transition-all flex items-center gap-1"
                                >
                                    <Plus className="w-3 h-3" /> TAMBAH JADWAL
                                </button>
                            </div>

                            <div className="space-y-3">
                                {!(settings.screensaver.schedules?.length) ? (
                                    <div className="text-center py-4 bg-[var(--color-bg-primary)] rounded-xl border border-dashed border-[var(--color-border)] opacity-60">
                                        <p className="text-xs text-[var(--color-text-secondary)]">Belum ada jadwal screensaver.</p>
                                    </div>
                                ) : (
                                    settings.screensaver.schedules.map((schedule, idx) => (
                                        <div key={idx} className="bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl p-3 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${schedule.enabled ? 'bg-emerald-500' : 'bg-[var(--color-border)]'}`}
                                                        onClick={() => {
                                                            const newSchedules = [...settings.screensaver.schedules];
                                                            newSchedules[idx] = { ...schedule, enabled: !schedule.enabled };
                                                            updateScreensaver({ schedules: newSchedules });
                                                        }}
                                                    >
                                                        <div className={`w-3 h-3 rounded-full bg-white transition-transform ${schedule.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                                                    </div>
                                                    <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase">Jadwal #{idx + 1}</span>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const newSchedules = settings.screensaver.schedules.filter((_, i) => i !== idx);
                                                        updateScreensaver({ schedules: newSchedules });
                                                    }}
                                                    className="p-1 text-red-500/50 hover:text-red-500 transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <TimeInput
                                                    label="Mulai"
                                                    hour={schedule.startHour}
                                                    minute={schedule.startMinute}
                                                    onChange={(h, m) => {
                                                        const newSchedules = [...settings.screensaver.schedules];
                                                        newSchedules[idx] = { ...schedule, startHour: h, startMinute: m };
                                                        updateScreensaver({ schedules: newSchedules });
                                                    }}
                                                />
                                                <TimeInput
                                                    label="Selesai"
                                                    hour={schedule.endHour}
                                                    minute={schedule.endMinute}
                                                    onChange={(h, m) => {
                                                        const newSchedules = [...settings.screensaver.schedules];
                                                        newSchedules[idx] = { ...schedule, endHour: h, endMinute: m };
                                                        updateScreensaver({ schedules: newSchedules });
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Audio Settings Preview */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <Volume2 className="w-5 h-5 text-[var(--color-accent)]" />
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Info Folder Audio</h3>
                </div>
                <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] mb-8">
                    <p className="text-sm text-[var(--color-text-secondary)]">
                        File audio disimpan di:
                    </p>
                    <code className="block mt-2 p-2 bg-[var(--color-bg-primary)] rounded text-xs text-[var(--color-text-primary)] font-mono">
                        appDataDir/jws-assets/audio/
                    </code>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                        Struktur: tartil/, tarhim/, adzan/, custom/
                    </p>
                </div>
            </section>
        </div>
    );
};

export default AppStateSettingsForm;
