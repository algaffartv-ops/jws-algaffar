import { Moon, Plus, Trash2 } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { AppStateSettings } from '../../types/appState';
import { TimeInput, ToggleSwitch, Button } from '../ui';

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
                    <ToggleSwitch
                        checked={settings.screensaver.enabled}
                        onChange={(enabled) => updateScreensaver({ enabled })}
                        accentColor="accent"
                        label="Aktifkan Screensaver"
                        description="Tampilkan screensaver pada jam tertentu"
                    />

                    {settings.screensaver.enabled && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Jadwal Screensaver</h4>
                                <Button
                                    size="xs"
                                    variant="outline"
                                    leftIcon={<Plus className="w-3 h-3" />}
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
                                    className="text-[10px] font-bold bg-[var(--color-accent)]/10 hover:bg-[var(--color-accent)]/20 text-[var(--color-accent)] border-[var(--color-accent)]/30"
                                >
                                    TAMBAH JADWAL
                                </Button>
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
                                                    <ToggleSwitch
                                                        size="sm"
                                                        accentColor="emerald"
                                                        checked={schedule.enabled}
                                                        ariaLabel={`Aktifkan Jadwal #${idx + 1}`}
                                                        onChange={(enabled) => {
                                                            const newSchedules = [...settings.screensaver.schedules];
                                                            newSchedules[idx] = { ...schedule, enabled };
                                                            updateScreensaver({ schedules: newSchedules });
                                                        }}
                                                    />
                                                    <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase">Jadwal #{idx + 1}</span>
                                                </div>
                                                <button
                                                    type="button"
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
        </div>
    );
};

export default AppStateSettingsForm;
