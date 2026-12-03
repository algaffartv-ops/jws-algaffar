import { memo, useCallback } from 'react';
import { Radio, Video, Clock, Plus } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    LiveModeSettings,
    AppStateSettings,
    LiveModeSlot,
    PRAYER_IDS,
    DEFAULT_LIVE_PRESETS,
    DEFAULT_DIRECT_LIVE_SETTINGS,
} from '../../types/appState';
import { extractYouTubeId } from '../../utils/youtube';
import { LiveDirectPlayPanel } from './Live/LiveDirectPlayPanel';
import { LiveScheduleSlotCard } from './Live/LiveScheduleSlotCard';

const LiveSettingsForm = memo(() => {
    const { settings, setSettings, currentState, setCurrentState, forceState } = useAppState();

    const liveMode = settings.liveMode || {
        enabled: false,
        presets: DEFAULT_LIVE_PRESETS,
        directLive: DEFAULT_DIRECT_LIVE_SETTINGS,
        slots: [],
    };
    const presets = liveMode.presets || DEFAULT_LIVE_PRESETS;
    const directLive = liveMode.directLive || DEFAULT_DIRECT_LIVE_SETTINGS;
    const slots = liveMode.slots || [];

    const isLiveCurrentlyActive = currentState === 'live';
    const isFeatureEnabled = liveMode.featureEnabled ?? true;

    const handleToggleFeature = useCallback(() => {
        const next = !isFeatureEnabled;
        if (!next) {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: {
                    ...prev.liveMode,
                    featureEnabled: false,
                    enabled: false,
                    directLive: {
                        ...prev.liveMode.directLive,
                        enabled: false,
                        startTime: undefined,
                    },
                },
            }));
            if (isLiveCurrentlyActive) {
                setCurrentState('standby');
            }
        } else {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: {
                    ...prev.liveMode,
                    featureEnabled: true,
                },
            }));
        }
    }, [isFeatureEnabled, isLiveCurrentlyActive, setSettings, setCurrentState]);

    const updateLiveMode = useCallback(
        (updates: Partial<LiveModeSettings>) => {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: { ...prev.liveMode, ...updates },
            }));
        },
        [setSettings]
    );

    const updatePresets = useCallback(
        (updates: Partial<typeof presets>) => {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: {
                    ...prev.liveMode,
                    presets: { ...prev.liveMode.presets, ...updates },
                },
            }));
        },
        [setSettings]
    );

    const updateDirectLive = useCallback(
        (updates: Partial<typeof directLive>) => {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: {
                    ...prev.liveMode,
                    directLive: { ...prev.liveMode.directLive, ...updates },
                },
            }));
        },
        [setSettings]
    );

    const resolveDirectVideoId = useCallback(() => {
        if (directLive.channelType === 'madinah') {
            if (presets.madinahHlsUrl?.trim()) return presets.madinahHlsUrl.trim();
            return extractYouTubeId(presets.madinahId) || DEFAULT_LIVE_PRESETS.madinahId;
        }
        if (directLive.channelType === 'custom') {
            if (directLive.customHlsUrl?.trim()) return directLive.customHlsUrl.trim();
            if (/^https?:\/\/.+\.m3u8/i.test(directLive.customId || '')) return directLive.customId.trim();
            return extractYouTubeId(directLive.customId);
        }
        if (presets.makkahHlsUrl?.trim()) return presets.makkahHlsUrl.trim();
        return extractYouTubeId(presets.makkahId) || DEFAULT_LIVE_PRESETS.makkahId;
    }, [directLive, presets]);

    const handleStartDirectLive = useCallback(() => {
        const videoId = resolveDirectVideoId();
        if (!videoId) {
            alert('Masukkan ID Video atau URL YouTube yang valid terlebih dahulu!');
            return;
        }

        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                directLive: {
                    ...prev.liveMode.directLive,
                    enabled: true,
                    startTime: Date.now(),
                },
            },
        }));

        forceState('live', undefined, videoId);
    }, [resolveDirectVideoId, setSettings, forceState]);

    const handleStopDirectLive = useCallback(() => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                directLive: {
                    ...prev.liveMode.directLive,
                    enabled: false,
                    startTime: undefined,
                },
            },
        }));

        setCurrentState('standby');
    }, [setSettings, setCurrentState]);

    const updateSlot = useCallback(
        (index: number, updates: Partial<LiveModeSlot>) => {
            setSettings((prev: AppStateSettings) => {
                const newSlots = [...(prev.liveMode.slots || [])];
                newSlots[index] = { ...newSlots[index], ...updates };
                return {
                    ...prev,
                    liveMode: { ...prev.liveMode, slots: newSlots },
                };
            });
        },
        [setSettings]
    );

    const addSlot = useCallback(() => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                slots: [
                    ...(prev.liveMode.slots || []),
                    {
                        id: `slot-${Date.now()}`,
                        enabled: true,
                        channelType: 'makkah',
                        channelId: extractYouTubeId(prev.liveMode.presets?.makkahId) || DEFAULT_LIVE_PRESETS.makkahId,
                        channelName: 'Makkah Live',
                        triggerState: 'tartil',
                        targetPrayers: [...PRAYER_IDS],
                        startOffset: 15,
                        stopOffset: 1,
                    },
                ],
            },
        }));
    }, [setSettings]);

    const removeSlot = useCallback(
        (index: number) => {
            if (!confirm('Anda yakin ingin menghapus jadwal tayang ini?')) return;
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                liveMode: {
                    ...prev.liveMode,
                    slots: prev.liveMode.slots.filter((_, i) => i !== index),
                },
            }));
        },
        [setSettings]
    );

    return (
        <div className="w-full space-y-8 animate-fade-in pb-12">
            {/* Header info bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-6">
                <div className="space-y-1">
                    <h3 className="text-2xl font-black text-[var(--color-text-primary)] flex items-center gap-3">
                        <Video className="w-8 h-8 text-emerald-500" />
                        Pengaturan Mode Live YouTube
                    </h3>
                    <p className="text-[var(--color-text-secondary)] text-sm">
                        Kelola siaran langsung Makkah &amp; Madinah, pemutaran langsung on-demand, dan jadwal otomatis sholat.
                    </p>
                </div>

                <div className="flex items-center gap-4 self-start sm:self-auto">
                    {isLiveCurrentlyActive && (
                        <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-black uppercase tracking-wider animate-pulse">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                            SIARAN LANGSUNG AKTIF (LIVE)
                        </div>
                    )}
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)]">
                        <span
                            className={`text-xs font-black uppercase tracking-wider ${
                                isFeatureEnabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'
                            }`}
                        >
                            {isFeatureEnabled ? 'Live Aktif' : 'Live Non-Aktif'}
                        </span>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={isFeatureEnabled}
                            onClick={handleToggleFeature}
                            className={`relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${
                                isFeatureEnabled ? 'bg-emerald-500' : 'bg-slate-600'
                            }`}
                            title={isFeatureEnabled ? 'Nonaktifkan Fitur Live Streaming' : 'Aktifkan Fitur Live Streaming'}
                        >
                            <div
                                className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                                    isFeatureEnabled ? 'translate-x-7' : ''
                                }`}
                            />
                        </button>
                    </div>
                </div>
            </div>

            {!isFeatureEnabled ? (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-200/80">
                    Fitur <strong>Live Streaming (YouTube &amp; HLS .m3u8)</strong> sedang dinonaktifkan. Aktifkan saklar di atas untuk membuka pengaturan siaran langsung dan jadwal otomatis.
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start w-full">
                    <div className="xl:col-span-6 space-y-8 w-full">
                        <LiveDirectPlayPanel
                            presets={presets}
                            directLive={directLive}
                            isLiveCurrentlyActive={isLiveCurrentlyActive}
                            onUpdatePresets={updatePresets}
                            onUpdateDirectLive={updateDirectLive}
                            onStartDirectLive={handleStartDirectLive}
                            onStopDirectLive={handleStopDirectLive}
                        />
                    </div>

                    <div className="xl:col-span-6 space-y-8 w-full">
                        <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-7 space-y-6 shadow-sm">
                            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="text-base font-black text-[var(--color-text-primary)]">
                                            Pola 2: Live Terjadwal Otomatis
                                        </h4>
                                        <p className="text-xs text-[var(--color-text-secondary)]">
                                            Tayang otomatis sebelum Tartil atau sesudah Sholat.
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={liveMode.enabled}
                                    onClick={() => updateLiveMode({ enabled: !liveMode.enabled })}
                                    className={`relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${
                                        liveMode.enabled ? 'bg-emerald-500' : 'bg-slate-600'
                                    }`}
                                    title={liveMode.enabled ? 'Jadwal Otomatis Aktif' : 'Jadwal Otomatis Nonaktif'}
                                >
                                    <div
                                        className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                                            liveMode.enabled ? 'translate-x-7' : ''
                                        }`}
                                    />
                                </button>
                            </div>

                            {liveMode.enabled ? (
                                <div className="space-y-6 animate-slide-up">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                            Daftar Jadwal ({slots.length} Slot)
                                        </span>
                                        <button
                                            type="button"
                                            onClick={addSlot}
                                            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 active:scale-95"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Tambah Jadwal
                                        </button>
                                    </div>

                                    {slots.length === 0 ? (
                                        <div className="p-8 border-2 border-dashed border-[var(--color-border)] rounded-3xl text-center space-y-3">
                                            <Video className="w-10 h-10 text-[var(--color-text-secondary)] mx-auto opacity-25" />
                                            <p className="text-sm text-[var(--color-text-secondary)] font-medium">
                                                Belum ada slot tayang. Klik "Tambah Jadwal" untuk membuat jadwal baru.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-5">
                                            {slots.map((slot, index) => (
                                                <LiveScheduleSlotCard
                                                    key={slot.id}
                                                    slot={slot}
                                                    index={index}
                                                    presets={presets}
                                                    onUpdate={(patch) => updateSlot(index, patch)}
                                                    onRemove={() => removeSlot(index)}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="p-6 bg-slate-500/5 border border-[var(--color-border)] rounded-2xl text-center">
                                    <p className="text-xs text-[var(--color-text-secondary)]">
                                        Jadwal live otomatis saat ini dinonaktifkan. Aktifkan sakelar di atas jika ingin tayangan berputar otomatis sesuai waktu sholat.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-slate-500/5 border border-[var(--color-border)] rounded-3xl space-y-3">
                            <div className="flex items-center gap-2 text-[var(--color-text-primary)] font-bold text-sm">
                                <Radio className="w-4 h-4 text-emerald-400" />
                                Panduan &amp; Informasi Penting
                            </div>
                            <ul className="text-xs text-[var(--color-text-secondary)] space-y-2 opacity-85 list-disc pl-5">
                                <li>
                                    <strong>Pola Putar Langsung:</strong> Putar siaran live on-demand kapan saja melalui tombol di atas atau remote control.
                                </li>
                                <li>
                                    <strong>Pola Terjadwal:</strong> Berjalan otomatis dan selalu berhenti sebelum adzan/sholat dimulai demi ketertiban ibadah.
                                </li>
                                <li>
                                    <strong>Format ID / Link:</strong> Anda bisa langsung menempelkan URL YouTube lengkap dari browser (misal <code>https://youtube.com/live/...</code>) dan sistem otomatis mengekstrak ID-nya.
                                </li>
                                <li>
                                    <strong>Koneksi Internet:</strong> Pastikan Smart TV / Android Box terhubung ke internet yang stabil untuk streaming YouTube tanpa jeda.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

LiveSettingsForm.displayName = 'LiveSettingsForm';

export default LiveSettingsForm;
