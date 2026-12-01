import { memo, useCallback } from 'react';
import { 
    Radio, Video, Clock, ExternalLink, Plus, Trash2, Play, Square, 
    RotateCcw, Tv, Sparkles 
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { 
    LiveModeSettings, AppStateSettings, LiveModeSlot, 
    PRAYER_IDS, PrayerId, DEFAULT_LIVE_PRESETS, DEFAULT_DIRECT_LIVE_SETTINGS 
} from '../../types/appState';
import DebouncedNumberInput from './Shared/DebouncedNumberInput';
import { extractYouTubeId } from '../../utils/youtube';

const PRAYER_LABELS: Record<PrayerId, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya'
};

const DURATION_PRESETS = [
    { label: '15 Mnt', value: 15 },
    { label: '30 Mnt', value: 30 },
    { label: '60 Mnt', value: 60 },
    { label: 'Non-stop', value: 0 },
];

const LiveSettingsForm = memo(() => {
    const { settings, setSettings, currentState, setCurrentState, forceState } = useAppState();
    
    // Fallback safe values
    const liveMode = settings.liveMode || {
        enabled: false,
        presets: DEFAULT_LIVE_PRESETS,
        directLive: DEFAULT_DIRECT_LIVE_SETTINGS,
        slots: []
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

    // Helper update state
    const updateLiveMode = useCallback((updates: Partial<LiveModeSettings>) => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                ...updates
            }
        }));
    }, [setSettings]);

    // Update Presets (YouTube ID & HLS .m3u8)
    const updatePresets = useCallback((updates: Partial<typeof presets>) => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                presets: {
                    ...prev.liveMode.presets,
                    ...updates
                }
            }
        }));
    }, [setSettings]);

    // Update Direct Live Settings
    const updateDirectLive = useCallback((updates: Partial<typeof directLive>) => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                directLive: {
                    ...prev.liveMode.directLive,
                    ...updates
                }
            }
        }));
    }, [setSettings]);

    // Resolve active direct live video source (HLS .m3u8 prioritized if filled, else YouTube ID)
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

    // Start Direct Live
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
                    startTime: Date.now()
                }
            }
        }));

        forceState('live', undefined, videoId);
    }, [resolveDirectVideoId, setSettings, forceState]);

    // Stop Direct Live
    const handleStopDirectLive = useCallback(() => {
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                directLive: {
                    ...prev.liveMode.directLive,
                    enabled: false,
                    startTime: undefined
                }
            }
        }));

        setCurrentState('standby');
    }, [setSettings, setCurrentState]);

    // Update Slot
    const updateSlot = useCallback((index: number, updates: Partial<LiveModeSlot>) => {
        setSettings((prev: AppStateSettings) => {
            const newSlots = [...(prev.liveMode.slots || [])];
            newSlots[index] = { ...newSlots[index], ...updates };
            return {
                ...prev,
                liveMode: { ...prev.liveMode, slots: newSlots }
            };
        });
    }, [setSettings]);

    // Add Slot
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
                    }
                ]
            }
        }));
    }, [setSettings]);

    // Remove Slot
    const removeSlot = useCallback((index: number) => {
        if (!confirm('Anda yakin ingin menghapus jadwal tayang ini?')) return;
        setSettings((prev: AppStateSettings) => ({
            ...prev,
            liveMode: {
                ...prev.liveMode,
                slots: prev.liveMode.slots.filter((_, i) => i !== index)
            }
        }));
    }, [setSettings]);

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
                        Kelola siaran langsung Makkah & Madinah, pemutaran langsung on-demand, dan jadwal otomatis sholat.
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
                        <span className={`text-xs font-black uppercase tracking-wider ${isFeatureEnabled ? 'text-emerald-400' : 'text-[var(--color-text-secondary)]'}`}>
                            {isFeatureEnabled ? 'Live Aktif' : 'Live Non-Aktif'}
                        </span>
                        <button
                            type="button"
                            onClick={handleToggleFeature}
                            className={`relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${isFeatureEnabled ? 'bg-emerald-500' : 'bg-slate-600'}`}
                            title={isFeatureEnabled ? 'Nonaktifkan Fitur Live Streaming' : 'Aktifkan Fitur Live Streaming'}
                        >
                            <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${isFeatureEnabled ? 'translate-x-7' : ''}`} />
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
                
                {/* ======================================================== */}
                {/* LEFT COLUMN: PUTAR LANGSUNG + KONFIGURASI PRESET (6 col) */}
                {/* ======================================================== */}
                <div className="xl:col-span-6 space-y-8 w-full">
                    
                    {/* CARD 1: POLA PUTAR LANGSUNG (LIVE ON-DEMAND) */}
                    <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-7 space-y-6 shadow-sm">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                                    <Tv className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-base font-black text-[var(--color-text-primary)]">
                                        Pola 1: Putar Langsung (On-Demand)
                                    </h4>
                                    <p className="text-xs text-[var(--color-text-secondary)]">
                                        Putar tayangan live seketika tanpa menunggu jadwal sholat.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Channel Selector for Direct Play */}
                        <div className="space-y-3">
                            <label className="text-[11px] font-black text-[var(--color-text-secondary)] uppercase tracking-widest">
                                Pilih Saluran Tayang:
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <button
                                    type="button"
                                    onClick={() => updateDirectLive({ channelType: 'makkah' })}
                                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${directLive.channelType === 'makkah'
                                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-sm'
                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-emerald-500/30 text-[var(--color-text-secondary)]'
                                        }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-lg">🕋</span>
                                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Makkah Live</span>
                                    </div>
                                    <span className="text-[10px] font-mono opacity-60 truncate">
                                        ID: {extractYouTubeId(presets.makkahId) || 'Cm1v4bteXbI'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => updateDirectLive({ channelType: 'madinah' })}
                                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${directLive.channelType === 'madinah'
                                        ? 'bg-teal-500/10 border-teal-500 text-teal-400 shadow-sm'
                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-teal-500/30 text-[var(--color-text-secondary)]'
                                        }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-lg">🕌</span>
                                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Madinah Live</span>
                                    </div>
                                    <span className="text-[10px] font-mono opacity-60 truncate">
                                        ID: {extractYouTubeId(presets.madinahId) || '9A1S0xAPVIs'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => updateDirectLive({ channelType: 'custom' })}
                                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${directLive.channelType === 'custom'
                                        ? 'bg-blue-500/10 border-blue-500 text-blue-400 shadow-sm'
                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-blue-500/30 text-[var(--color-text-secondary)]'
                                        }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <ExternalLink className="w-4 h-4 text-blue-400" />
                                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Kustom</span>
                                    </div>
                                    <span className="text-[10px] opacity-60">URL / ID Bebas</span>
                                </button>
                            </div>

                            {directLive.channelType === 'makkah' && (
                                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-emerald-500/30 space-y-3 animate-slide-up">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                                🕋 Link / ID Video YouTube — Makkah Live:
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => updatePresets({ makkahId: DEFAULT_LIVE_PRESETS.makkahId, makkahHlsUrl: '' })}
                                                className="text-[11px] text-[var(--color-text-secondary)] hover:text-emerald-400 flex items-center gap-1 transition-colors"
                                                title="Kembalikan ke default"
                                            >
                                                <RotateCcw className="w-3 h-3" />
                                                Reset Default
                                            </button>
                                        </div>
                                        <input
                                            type="text"
                                            value={presets.makkahId || ''}
                                            onChange={(e) => updatePresets({ makkahId: e.target.value })}
                                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-emerald-500 outline-none transition-all"
                                        />
                                        <p className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                                            ID YouTube Aktif: <strong className="text-emerald-400">{extractYouTubeId(presets.makkahId) || '-'}</strong>
                                        </p>
                                    </div>
                                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                                            📡 URL Stream HLS (.m3u8) — Makkah Live (Opsional / Prioritas):
                                        </label>
                                        <input
                                            type="text"
                                            value={presets.makkahHlsUrl || ''}
                                            onChange={(e) => updatePresets({ makkahHlsUrl: e.target.value })}
                                            placeholder="https://.../makkah.m3u8 (kosongkan jika pakai YouTube)"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            )}

                            {directLive.channelType === 'madinah' && (
                                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-teal-500/30 space-y-3 animate-slide-up">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-black text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                                                🕌 Link / ID Video YouTube — Madinah Live:
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => updatePresets({ madinahId: DEFAULT_LIVE_PRESETS.madinahId, madinahHlsUrl: '' })}
                                                className="text-[11px] text-[var(--color-text-secondary)] hover:text-teal-400 flex items-center gap-1 transition-colors"
                                                title="Kembalikan ke default"
                                            >
                                                <RotateCcw className="w-3 h-3" />
                                                Reset Default
                                            </button>
                                        </div>
                                        <input
                                            type="text"
                                            value={presets.madinahId || ''}
                                            onChange={(e) => updatePresets({ madinahId: e.target.value })}
                                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-teal-500 outline-none transition-all"
                                        />
                                        <p className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                                            ID YouTube Aktif: <strong className="text-teal-400">{extractYouTubeId(presets.madinahId) || '-'}</strong>
                                        </p>
                                    </div>
                                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                                            📡 URL Stream HLS (.m3u8) — Madinah Live (Opsional / Prioritas):
                                        </label>
                                        <input
                                            type="text"
                                            value={presets.madinahHlsUrl || ''}
                                            onChange={(e) => updatePresets({ madinahHlsUrl: e.target.value })}
                                            placeholder="https://.../madinah.m3u8 (kosongkan jika pakai YouTube)"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            )}

                            {directLive.channelType === 'custom' && (
                                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-blue-500/30 space-y-3 animate-slide-up">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-black text-blue-400 uppercase tracking-wider block">
                                            Link / ID Video YouTube — Kustom:
                                        </label>
                                        <input
                                            type="text"
                                            value={directLive.customId || ''}
                                            onChange={(e) => updateDirectLive({ customId: e.target.value })}
                                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-blue-500 outline-none transition-all"
                                        />
                                        {directLive.customId && (
                                            <p className="text-[11px] text-blue-400 font-mono">
                                                ID Terdeteksi: <strong>{extractYouTubeId(directLive.customId)}</strong>
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                                            📡 URL Stream HLS (.m3u8) — Kustom (Opsional / Prioritas):
                                        </label>
                                        <input
                                            type="text"
                                            value={directLive.customHlsUrl || ''}
                                            onChange={(e) => updateDirectLive({ customHlsUrl: e.target.value })}
                                            placeholder="https://.../stream.m3u8 (kosongkan jika pakai YouTube)"
                                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Duration Configuration */}
                        <div className="space-y-3">
                            <label className="text-[11px] font-black text-[var(--color-text-secondary)] uppercase tracking-widest flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-blue-400" />
                                Durasi Pemutaran Langsung:
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {DURATION_PRESETS.map((d) => (
                                    <button
                                        key={d.value}
                                        type="button"
                                        onClick={() => updateDirectLive({ duration: d.value })}
                                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${directLive.duration === d.value
                                            ? 'bg-blue-500/20 border-blue-500 text-blue-400 shadow-sm'
                                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-blue-500/30'
                                            }`}
                                    >
                                        {d.label}
                                    </button>
                                ))}
                            </div>
                            {directLive.duration > 0 && (
                                <div className="w-full sm:w-56 pt-2">
                                    <DebouncedNumberInput
                                        label="Kustom Durasi (Menit):"
                                        value={directLive.duration}
                                        onChange={(v) => updateDirectLive({ duration: v })}
                                        min={1}
                                        max={360}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Action Trigger Buttons */}
                        <div className="pt-4 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-4">
                            <p className="text-xs text-[var(--color-text-secondary)] text-center sm:text-left">
                                {isLiveCurrentlyActive
                                    ? 'Siaran langsung saat ini sedang tayang di layar display.'
                                    : 'Klik tombol untuk langsung memutar siaran live di layar display.'}
                            </p>

                            <div className="w-full sm:w-auto">
                                {isLiveCurrentlyActive ? (
                                    <button
                                        type="button"
                                        onClick={handleStopDirectLive}
                                        className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 active:scale-95 text-white px-6 py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-rose-500/25"
                                    >
                                        <Square className="w-4 h-4 fill-current" />
                                        Hentikan Live
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleStartDirectLive}
                                        className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white px-6 py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-emerald-500/25"
                                    >
                                        <Play className="w-4 h-4 fill-current" />
                                        Mulai Putar Langsung
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ======================================================== */}
                {/* RIGHT COLUMN: POLA TERJADWAL OTOMATIS + PANDUAN (6 col)  */}
                {/* ======================================================== */}
                <div className="xl:col-span-6 space-y-8 w-full">
                    
                    {/* CARD 3: POLA TERJADWAL OTOMATIS (MULTI-SLOT SCHEDULE) */}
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
                                onClick={() => updateLiveMode({ enabled: !liveMode.enabled })}
                                className={`relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${liveMode.enabled ? 'bg-emerald-500' : 'bg-slate-600'}`}
                                title={liveMode.enabled ? 'Jadwal Otomatis Aktif' : 'Jadwal Otomatis Nonaktif'}
                            >
                                <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${liveMode.enabled ? 'translate-x-7' : ''}`} />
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
                                        {slots.map((slot, index) => {
                                            const currentChannelType = slot.channelType || 
                                                (slot.channelId === presets.madinahId || slot.channelId === '9A1S0xAPVIs' ? 'madinah' : 
                                                 slot.channelId === presets.makkahId || slot.channelId === 'Cm1v4bteXbI' ? 'makkah' : 'custom');

                                            return (
                                                <div key={slot.id} className="bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                                    {/* Slot Header */}
                                                    <div className="px-5 py-3 bg-[var(--color-bg-secondary)]/70 border-b border-[var(--color-border)] flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <span className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-black text-xs">
                                                                {index + 1}
                                                            </span>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateSlot(index, { enabled: !slot.enabled })}
                                                                    className={`w-9 h-5 rounded-full relative transition-colors outline-none ${slot.enabled ? 'bg-emerald-500' : 'bg-slate-600'}`}
                                                                >
                                                                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${slot.enabled ? 'translate-x-4' : ''}`} />
                                                                </button>
                                                                <span className={`text-[10px] font-black uppercase tracking-wider ${slot.enabled ? 'text-emerald-500' : 'text-slate-500'}`}>
                                                                    {slot.enabled ? 'Aktif' : 'Off'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeSlot(index)}
                                                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                                                            title="Hapus Jadwal"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>

                                                    {/* Slot Body */}
                                                    <div className="p-5 space-y-4">
                                                        {/* Saluran */}
                                                        <div className="space-y-2">
                                                            <label className="text-[10px] font-black text-[var(--color-text-secondary)] uppercase tracking-wider">
                                                                Pilih Saluran:
                                                            </label>
                                                            <div className="grid grid-cols-3 gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateSlot(index, { 
                                                                        channelType: 'makkah', 
                                                                        channelName: 'Makkah Live',
                                                                        channelId: extractYouTubeId(presets.makkahId) || DEFAULT_LIVE_PRESETS.makkahId 
                                                                    })}
                                                                    className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${currentChannelType === 'makkah'
                                                                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                                                                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                                        }`}
                                                                >
                                                                    🕋 Makkah
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateSlot(index, { 
                                                                        channelType: 'madinah', 
                                                                        channelName: 'Madinah Live',
                                                                        channelId: extractYouTubeId(presets.madinahId) || DEFAULT_LIVE_PRESETS.madinahId 
                                                                    })}
                                                                    className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${currentChannelType === 'madinah'
                                                                        ? 'bg-teal-500/10 border-teal-500 text-teal-400 font-bold'
                                                                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                                        }`}
                                                                >
                                                                    🕌 Madinah
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateSlot(index, { 
                                                                        channelType: 'custom', 
                                                                        channelName: 'Custom Live' 
                                                                    })}
                                                                    className={`py-2 px-2 rounded-xl border transition-all text-center text-xs ${currentChannelType === 'custom'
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
                                                                    onChange={(e) => updateSlot(index, { channelId: e.target.value })}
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
                                                                        onClick={() => updateSlot(index, { triggerState: 'tartil' })}
                                                                        className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold transition-all text-center ${slot.triggerState === 'tartil'
                                                                            ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                                                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                                            }`}
                                                                    >
                                                                        Sebelum Tartil
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSlot(index, { triggerState: 'sholat' })}
                                                                        className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold transition-all text-center ${slot.triggerState === 'sholat'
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
                                                                                        ? current.filter(id => id !== p)
                                                                                        : [...current, p];
                                                                                    updateSlot(index, { targetPrayers: next });
                                                                                }}
                                                                                className={`py-1 px-0.5 rounded-lg border text-[9px] font-black uppercase transition-all ${isSelected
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
                                                                    onChange={(v) => updateSlot(index, { startOffset: v })}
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
                                                                    onChange={(v) => updateSlot(index, { stopOffset: v })}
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
                                        })}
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

                    {/* CARD 4: PANDUAN DAN INFORMASI PENTING */}
                    <div className="p-6 bg-slate-500/5 border border-[var(--color-border)] rounded-3xl space-y-3">
                        <div className="flex items-center gap-2 text-[var(--color-text-primary)] font-bold text-sm">
                            <Radio className="w-4 h-4 text-emerald-400" />
                            Panduan & Informasi Penting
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

export default LiveSettingsForm;
