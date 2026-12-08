import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef, useMemo } from 'react';
import {
    AppState,
    AppStateSettings,
    PrayerId,
    DEFAULT_APP_STATE_SETTINGS,
    DEFAULT_JUMAT_SETTINGS,
    DEFAULT_RAMADHAN_SETTINGS,
    DEFAULT_INFO_SETTINGS,
    DEFAULT_LIVE_MODE_SETTINGS,
    DEFAULT_LIVE_PRESETS,
    DEFAULT_DIRECT_LIVE_SETTINGS,
    DEFAULT_STANDBY_SLIDESHOW_SETTINGS,
    DEFAULT_SLIDE_SETTINGS,
    DEFAULT_ONLINE_FINANCE_SETTINGS,
    SlideType,
} from '../types/appState';
import { usePrayerTimeData, usePrayerTimeTicker } from './PrayerTimeContext';
import { loadSettings, saveSettings } from '../utils/storage';
import { useJWSStateMachine } from '../hooks/useJWSStateMachine';
import { useAssetPreloader } from '../hooks/useAssetPreloader';
import { getPrayerAssetPath, getAudioDuration, getVideoDuration } from '../utils/assetManager';
import { mergeWithDefaults } from '../utils/deepMerge';
import { logger } from '../utils/logger';

const STORAGE_KEY = 'app-state-settings';

/**
 * Perform any necessary manual migrations after deep merging with defaults
 */
function migrateAppStateSettings(saved: Partial<AppStateSettings> & Record<string, any>): AppStateSettings {
    const mergedSettings = mergeWithDefaults(DEFAULT_APP_STATE_SETTINGS, saved);
    
    if (saved?.jumat) {
        mergedSettings.jumat = {
            ...DEFAULT_JUMAT_SETTINGS,
            ...mergedSettings.jumat,
            petugas: { ...DEFAULT_JUMAT_SETTINGS.petugas, ...(mergedSettings.jumat?.petugas || {}) },
            keuangan: { ...DEFAULT_JUMAT_SETTINGS.keuangan, ...(mergedSettings.jumat?.keuangan || {}) }
        };
    }

    if (saved?.ramadhan) {
        mergedSettings.ramadhan = {
            ...DEFAULT_RAMADHAN_SETTINGS,
            ...mergedSettings.ramadhan,
            petugas: { ...DEFAULT_RAMADHAN_SETTINGS.petugas, ...(mergedSettings.ramadhan?.petugas || {}) },
            keuangan: { ...DEFAULT_RAMADHAN_SETTINGS.keuangan, ...(mergedSettings.ramadhan?.keuangan || {}) },
        };
    }

    // Idul Fitri timeSlots migration
    if (saved?.idulFitri && !saved.idulFitri.timeSlots && (saved.idulFitri as Record<string, any>).startHour !== undefined) {
        mergedSettings.idulFitri.timeSlots = [{
            id: '1',
            startHour: (saved.idulFitri as Record<string, any>).startHour,
            startMinute: (saved.idulFitri as Record<string, any>).startMinute,
            endHour: (saved.idulFitri as Record<string, any>).endHour,
            endMinute: (saved.idulFitri as Record<string, any>).endMinute,
            enabled: true
        }];
    }

    // Custom Audio Migration
    if (saved?.customAudio && !(saved.customAudio as any).live && (saved.customAudio as any).enabled !== undefined) {
        const legacy = saved.customAudio as any;
        mergedSettings.customAudio = {
            live: {
                enabled: legacy.enabled || false,
                selectedFile: legacy.selectedFile || null,
                duration: legacy.duration || 5,
            },
            schedules: (legacy.schedule || []).map((s: any, idx: number) => ({
                id: `migrated-${idx}`,
                enabled: s.enabled || false,
                type: 'weekly',
                hour: s.hour || 0,
                minute: s.minute || 0,
                days: s.days || [],
                selectedFile: legacy.selectedFile || '',
                duration: legacy.duration || 5
            }))
        };
    }

    // Reset Live Audio on reload (as per user request: posisi default audio mati/stop)
    if (mergedSettings.customAudio?.live) {
        mergedSettings.customAudio.live.enabled = false;
        mergedSettings.customAudio.live.startTime = undefined;
    }

    // Initialize & Reset Live Mode settings on reload
    if (!mergedSettings.liveMode) {
        mergedSettings.liveMode = DEFAULT_LIVE_MODE_SETTINGS;
    } else {
        if (!mergedSettings.liveMode.presets) {
            mergedSettings.liveMode.presets = { ...DEFAULT_LIVE_PRESETS };
        } else {
            mergedSettings.liveMode.presets = {
                makkahId: mergedSettings.liveMode.presets.makkahId || DEFAULT_LIVE_PRESETS.makkahId,
                madinahId: mergedSettings.liveMode.presets.madinahId || DEFAULT_LIVE_PRESETS.madinahId,
            };
        }
        if (!mergedSettings.liveMode.directLive) {
            mergedSettings.liveMode.directLive = { ...DEFAULT_DIRECT_LIVE_SETTINGS };
        } else {
            // Reset direct live on reload
            mergedSettings.liveMode.directLive.enabled = false;
            mergedSettings.liveMode.directLive.startTime = undefined;
        }
        if (!Array.isArray(mergedSettings.liveMode.slots)) {
            mergedSettings.liveMode.slots = [];
        }
    }

    // Ensure Info items are not empty (to avoid "Blank" content on first load or after reset)
    if (!mergedSettings.info?.items || mergedSettings.info.items.length === 0) {
        mergedSettings.info = DEFAULT_INFO_SETTINGS;
    }

    // Prayer Toggles Migration: Set default Tartil, Tarhim, and Adzan toggles to disabled (false)
    if (!saved?.prayerTogglesDefaultDisabled) {
        if (mergedSettings.prayerSettings) {
            const prayerIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
            for (const pid of prayerIds) {
                if (mergedSettings.prayerSettings[pid]) {
                    mergedSettings.prayerSettings[pid].isTartil = false;
                    mergedSettings.prayerSettings[pid].isTarhim = false;
                    mergedSettings.prayerSettings[pid].isAdzan = false;
                }
            }
        }
        mergedSettings.prayerTogglesDefaultDisabled = true;
    }

    // Standby Slideshow migration: enforce default enabled: true, durationMain: 180, repeatCount: 1
    if (!saved?.standbySlideshowV2) {
        mergedSettings.standbySlideshow = {
            ...DEFAULT_STANDBY_SLIDESHOW_SETTINGS,
            ...(saved?.standbySlideshow || {}),
            enabled: true,
            durationMain: 180,
            repeatCount: 1,
        };
        mergedSettings.standbySlideshowV2 = true;
    }

    // Default Slides migration: ensure Greeting & Jam Analog are present (without Image Banner)
    if (!saved?.defaultSlidesV5 || !mergedSettings.slides?.slides || mergedSettings.slides.slides.length === 0) {
        if (!mergedSettings.slides?.slides || mergedSettings.slides.slides.length === 0) {
            mergedSettings.slides = {
                ...DEFAULT_SLIDE_SETTINGS,
                ...(saved?.slides || {}),
                slides: DEFAULT_SLIDE_SETTINGS.slides,
            };
        } else {
            // Enable mode flags for existing welcome & analog_clock slides
            mergedSettings.slides.slides = mergedSettings.slides.slides.map((s: any) => {
                if (s.type === 'welcome' || s.type === 'analog_clock') {
                    return {
                        ...s,
                        showInRamadhan: s.showInRamadhan ?? true,
                        showInIdulFitri: s.showInIdulFitri ?? true,
                        showInIdulAdha: s.showInIdulAdha ?? true,
                        showInJumat: s.showInJumat ?? true,
                    };
                }
                return s;
            });
        }
        mergedSettings.defaultSlidesV5 = true;
    }

    // Ensure any welcome slide content with 'KHIDMAD' is corrected to 'KHIDMAT' & strip removed qr_jumat slides
    if (mergedSettings.slides?.slides) {
        const hadQrJumat = mergedSettings.slides.slides.some((s: any) => s.type === 'qr_jumat');
        mergedSettings.slides.slides = mergedSettings.slides.slides
            .filter((s: any) => s.type !== 'qr_jumat')
            .map((s: any) => {
                if (s.type === 'welcome' && typeof s.content === 'string' && s.content.includes('KHIDMAD')) {
                    return { ...s, content: s.content.replace(/KHIDMAD/g, 'KHIDMAT') };
                }
                return s;
            });
        if (hadQrJumat && Array.isArray(mergedSettings.slideshowGroups)) {
            const validIds = new Set(mergedSettings.slides.slides.map((s: any) => s.id));
            mergedSettings.slideshowGroups = mergedSettings.slideshowGroups.map((grp: any) => ({
                ...grp,
                slideIds: Array.isArray(grp.slideIds) ? grp.slideIds.filter((id: string) => validIds.has(id)) : [],
            }));
        }
    }

    // Online Finance Default Migration: Ensure Masjid Babul Gaffar Google Sheet & Netlify Report URL are configured and enabled
    if (!saved?.onlineFinanceDefaultV1 || !mergedSettings.onlineFinance?.url?.trim()) {
        const currentUrl = mergedSettings.onlineFinance?.url?.trim() || '';
        const currentReportUrl = mergedSettings.onlineFinance?.reportUrl?.trim() || '';
        mergedSettings.onlineFinance = {
            ...DEFAULT_ONLINE_FINANCE_SETTINGS,
            ...(mergedSettings.onlineFinance || {}),
            enabled: saved?.onlineFinanceDefaultV1 ? (mergedSettings.onlineFinance?.enabled ?? true) : true,
            url: currentUrl || DEFAULT_ONLINE_FINANCE_SETTINGS.url,
            reportUrl: (!currentReportUrl || currentReportUrl.includes('algaffar-jws.web.app'))
                ? DEFAULT_ONLINE_FINANCE_SETTINGS.reportUrl
                : currentReportUrl,
            rekening: mergedSettings.onlineFinance?.rekening || DEFAULT_ONLINE_FINANCE_SETTINGS.rekening,
            atasNama: mergedSettings.onlineFinance?.atasNama || DEFAULT_ONLINE_FINANCE_SETTINGS.atasNama,
        };
        mergedSettings.onlineFinanceDefaultV1 = true;
    } else {
        if (!mergedSettings.onlineFinance.rekening) {
            mergedSettings.onlineFinance.rekening = DEFAULT_ONLINE_FINANCE_SETTINGS.rekening;
        }
        if (!mergedSettings.onlineFinance.atasNama) {
            mergedSettings.onlineFinance.atasNama = DEFAULT_ONLINE_FINANCE_SETTINGS.atasNama;
        }
    }

    // Force Browser Audio Engine on Android (Backend is a dummy on Android)
    const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
    if (isAndroid) {
        mergedSettings.audioEngine = 'browser';
    }

    return mergedSettings;
}

const SettingsContext = createContext<{ settings: AppStateSettings; setSettings: (u: AppStateSettings | ((p: AppStateSettings) => AppStateSettings)) => void } | undefined>(undefined);
const RuntimeStateContext = createContext<{
    currentState: AppState;
    currentPrayer: PrayerId | null;
    audioPlaying: boolean;
    isLoaded: boolean;
    activeSlideType: SlideType | null;
    activeSlideGroupId: string | null;
    activeVideoId: string | null;
    setCurrentState: (s: AppState) => void;
    setActiveSlideType: (t: SlideType | null) => void;
    setActiveSlideGroupId: (id: string | null) => void;
    setAudioPlaying: (p: boolean) => void;
    forceState: (state: AppState, prayer?: PrayerId, id?: string) => void; // For testing/debug
    resetToStandby: () => void;
    handleAudioEnd: (t: 'tartil' | 'tarhim' | 'adzan') => void;
} | undefined>(undefined);
const RuntimeCountdownContext = createContext<number | undefined>(undefined);

interface AppStateRuntimeProviderProps {
    children: ReactNode;
    settings: AppStateSettings;
    isLoaded: boolean;
    jumatStateLoaded: boolean;
    tarhimDuration: number | null;
    adzanFileDuration: number | null;
    prayerItems: Array<{ id: string; name: string; time: Date }>;
    prayerContextNextPrayer: { name: string; time: Date } | null;
}

/**
 * Isolates the 1Hz `now` ticker from `SettingsContext` so consumers of `useSettings()`
 * and `useRuntimeState()` do NOT re-render every second while in idle `standby`.
 */
const AppStateRuntimeProvider = ({
    children,
    settings,
    isLoaded,
    jumatStateLoaded,
    tarhimDuration,
    adzanFileDuration,
    prayerItems,
    prayerContextNextPrayer,
}: AppStateRuntimeProviderProps) => {
    const { now } = usePrayerTimeTicker();
    const [audioPlaying, setAudioPlaying] = useState<boolean>(false);
    const [activeSlideType, setActiveSlideType] = useState<SlideType | null>(null);
    const [activeSlideGroupId, setActiveSlideGroupId] = useState<string | null>(null);

    useAssetPreloader({ nextPrayer: prayerContextNextPrayer, now });

    const {
        currentState, setCurrentState, currentPrayer, countdown, activeVideoId: smActiveVideoId,
        forceState, resetToStandby, handleAudioEnd: handleMachineAudioEnd
    } = useJWSStateMachine({
        now, prayerItems, prayerContextNextPrayer, settings, isLoaded, tarhimDuration, adzanFileDuration, jumatStateLoaded
    });

    const prevMachineStateRef = useRef<AppState>(currentState);
    useEffect(() => {
        if (prevMachineStateRef.current !== currentState) {
            prevMachineStateRef.current = currentState;
            setActiveSlideType(null);
            setActiveSlideGroupId(null);
        }
    }, [currentState]);

    const handleAudioEnd = useCallback((t: 'tartil' | 'tarhim' | 'adzan') => {
        setAudioPlaying(false);
        handleMachineAudioEnd(t);
    }, [handleMachineAudioEnd]);

    const activeVideoId = currentState === 'live' ? smActiveVideoId : null;

    const runtimeStateValue = useMemo(() => ({
        currentState, currentPrayer, audioPlaying, isLoaded, activeSlideType, activeSlideGroupId,
        activeVideoId,
        setCurrentState, setActiveSlideType, setActiveSlideGroupId, setAudioPlaying, forceState, resetToStandby, handleAudioEnd
    }), [currentState, currentPrayer, audioPlaying, isLoaded, activeSlideType, activeSlideGroupId, activeVideoId, setCurrentState, setActiveSlideType, setActiveSlideGroupId, setAudioPlaying, forceState, resetToStandby, handleAudioEnd]);

    const memoizedChildren = useMemo(() => children, [children]);

    return (
        <RuntimeStateContext.Provider value={runtimeStateValue}>
            <RuntimeCountdownContext.Provider value={countdown}>
                {memoizedChildren}
            </RuntimeCountdownContext.Provider>
        </RuntimeStateContext.Provider>
    );
};

export const AppStateProvider = ({ children }: { children: ReactNode }) => {
    const { prayerItems, nextPrayer: prayerContextNextPrayer } = usePrayerTimeData();
    const [settings, setSettingsState] = useState<AppStateSettings>(DEFAULT_APP_STATE_SETTINGS);
    const [isLoaded, setIsLoaded] = useState(false);
    const [jumatStateLoaded, setJumatStateLoaded] = useState(false);

    const [tarhimDuration, setTarhimDuration] = useState<number | null>(null);
    const [adzanFileDuration, setAdzanFileDuration] = useState<number | null>(null);

    // Initial Load
    useEffect(() => {
        const init = async () => {
            const saved = await loadSettings<Partial<AppStateSettings>>(STORAGE_KEY, DEFAULT_APP_STATE_SETTINGS);
            const migrated = migrateAppStateSettings(saved);
            
            // Auto-enable performance mode (default active for smooth 24/7 TV/Box operation)
            if (migrated.performanceMode !== false) {
                document.body.classList.add('performance-mode');
                logger.info('Performance mode enabled for lightweight rendering');
            }

            if (!saved?.onlineFinanceDefaultV1) {
                saveSettings(STORAGE_KEY, migrated);
            }

            setSettingsState(migrated);
            setIsLoaded(true);
            setJumatStateLoaded(true);
        };
        init();
    }, []);

    const debounceSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingSettingsRef = useRef<AppStateSettings | null>(null);
    const setSettings = useCallback((update: AppStateSettings | ((prev: AppStateSettings) => AppStateSettings)) => {
        setSettingsState(prev => {
            const next = typeof update === 'function' ? update(prev) : update;
            pendingSettingsRef.current = next;
            if (debounceSaveRef.current) clearTimeout(debounceSaveRef.current);
            debounceSaveRef.current = setTimeout(() => {
                debounceSaveRef.current = null;
                const toSave = pendingSettingsRef.current;
                pendingSettingsRef.current = null;
                if (toSave) saveSettings(STORAGE_KEY, toSave);
            }, 1000);
            return next;
        });
    }, []);

    useEffect(() => {
        const flushPendingSave = () => {
            if (debounceSaveRef.current) {
                clearTimeout(debounceSaveRef.current);
                debounceSaveRef.current = null;
            }
            if (pendingSettingsRef.current) {
                const toSave = pendingSettingsRef.current;
                pendingSettingsRef.current = null;
                saveSettings(STORAGE_KEY, toSave);
            }
        };
        window.addEventListener('beforeunload', flushPendingSave);
        return () => {
            window.removeEventListener('beforeunload', flushPendingSave);
            flushPendingSave();
        };
    }, []);

    // Sync durations with settings (audio & video)
    const lastCheckedPrayerRef = useRef<string | null>(null);
    const lastCheckedTarhimKeyRef = useRef<string | null>(null);

    useEffect(() => {
        const fetchDurations = async () => {
            if (!isLoaded || !prayerContextNextPrayer) return;
            const prayerId = prayerContextNextPrayer.name as PrayerId;
            if (!['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(prayerId)) return;
            
            const tarhimVideoKey = `${settings.media?.tarhimMediaType || 'image'}:${settings.media?.tarhimVideo || ''}`;
            // Only check once per prayer change and tarhim media key change to avoid unnecessary re-checks
            if (lastCheckedPrayerRef.current === prayerId && lastCheckedTarhimKeyRef.current === tarhimVideoKey) {
                return;
            }
            lastCheckedPrayerRef.current = prayerId;
            lastCheckedTarhimKeyRef.current = tarhimVideoKey;

            try {
                let needsUpdate = false;
                const newSettings = JSON.parse(JSON.stringify(settings));
                const currentPrayerSetting = newSettings.prayerSettings[prayerId];

                // Cek apakah mode video tarhim aktif dan memiliki file video
                const isTarhimVideoMode = settings.media?.tarhimMediaType === 'video' && Boolean(settings.media?.tarhimVideo);

                if (isTarhimVideoMode) {
                    const videoSec = await getVideoDuration('tarhim', settings.media!.tarhimVideo!);
                    if (videoSec > 0) {
                        setTarhimDuration(videoSec);
                        const fileMinutes = videoSec / 60;
                        if (Math.abs(currentPrayerSetting.tarhimDuration - fileMinutes) > (0.5 / 60)) {
                            currentPrayerSetting.tarhimDuration = Math.round(fileMinutes * 10000) / 10000;
                            needsUpdate = true;
                        }
                    } else {
                        setTarhimDuration(null);
                    }
                } else {
                    const tarhimPath = await getPrayerAssetPath('audio', 'tarhim', prayerId);
                    if (tarhimPath) {
                        const tarhimSec = await getAudioDuration(tarhimPath);
                        setTarhimDuration(tarhimSec);
                        const fileMinutes = tarhimSec / 60;
                        if (Math.abs(currentPrayerSetting.tarhimDuration - fileMinutes) > (0.5 / 60)) {
                            currentPrayerSetting.tarhimDuration = Math.round(fileMinutes * 10000) / 10000;
                            needsUpdate = true;
                        }
                    } else {
                        setTarhimDuration(null);
                    }
                }

                const adzanPath = await getPrayerAssetPath('audio', 'adzan', prayerId);
                if (adzanPath) {
                    const adzanSec = await getAudioDuration(adzanPath);
                    setAdzanFileDuration(adzanSec);
                } else {
                    setAdzanFileDuration(null);
                }

                if (needsUpdate) setSettings(newSettings);
            } catch (err) {
                logger.error('Error fetching durations', err instanceof Error ? err : new Error(String(err)));
            }
        };
        fetchDurations();
    }, [prayerContextNextPrayer, isLoaded, settings.media?.tarhimMediaType, settings.media?.tarhimVideo]);

    const settingsValue = useMemo(() => ({ settings, setSettings }), [settings, setSettings]);

    if (!isLoaded) return null;

    return (
        <SettingsContext.Provider value={settingsValue}>
            <AppStateRuntimeProvider
                settings={settings}
                isLoaded={isLoaded}
                jumatStateLoaded={jumatStateLoaded}
                tarhimDuration={tarhimDuration}
                adzanFileDuration={adzanFileDuration}
                prayerItems={prayerItems}
                prayerContextNextPrayer={prayerContextNextPrayer}
            >
                {children}
            </AppStateRuntimeProvider>
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) throw new Error('useSettings must be used within AppStateProvider');
    return context;
};

// Returns stable runtime state (does NOT re-render every second on countdown ticks)
export const useRuntimeState = () => {
    const context = useContext(RuntimeStateContext);
    if (!context) throw new Error('useRuntimeState must be used within AppStateProvider');
    return context;
};

export const useRuntimeCountdown = () => {
    const context = useContext(RuntimeCountdownContext);
    if (context === undefined) throw new Error('useRuntimeCountdown must be used within AppStateProvider');
    return context;
};

// Returns runtime state + countdown (for fullscreen/countdown consumers)
export const useRuntimeStatus = () => {
    const state = useRuntimeState();
    const countdown = useRuntimeCountdown();
    return useMemo(() => ({ ...state, countdown }), [state, countdown]);
};

// Compatibility hook - returns merged values (LEGACY - use specialized hooks for performance)
export const useAppState = () => {
    const { settings, setSettings } = useSettings();
    const runtime = useRuntimeStatus();
    
    return useMemo(() => ({
        ...runtime,
        settings,
        setSettings,
        updateSettings: setSettings, // Alias
    }), [runtime, settings, setSettings]);
};
