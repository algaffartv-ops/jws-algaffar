import { useEffect, useRef } from 'react';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { RemoteCommandEvent } from '../types/remote';
import { AppState, AppStateSettings, PrayerId } from '../types/appState';
import { logger } from '../utils/logger';
import { extractYouTubeId } from '../utils/youtube';
import { cleanOrphanMedia, inspectMediaStorage } from '../utils/mediaStorageCleaner';

import { PrayerSettings, PrayerCorrections } from '../types/prayerSettings';
import { LayoutPosition } from '../types/layout';

const CLOCK_STYLES: Array<AppStateSettings['clockStyle']> = ['classic', 'golden', 'glass', 'wood', 'neon', 'segmented', 'emerald', 'monochrome'];

interface UseRemoteControlProps {
    currentState: AppState;
    audioPlaying: boolean;
    currentTheme: string;
    isAutoTheme?: boolean;
    setIsAutoTheme?: (enabled: boolean) => void;
    setCurrentTheme?: (themeId: string) => void;
    currentLayout: string;
    isAutoLayout?: boolean;
    setIsAutoLayout?: (enabled: boolean) => void;
    setCurrentLayout?: (layout: LayoutPosition) => void;
    prayerSettings?: PrayerSettings;
    prayerCorrections?: PrayerCorrections;
    setPrayerSettings?: (settings: PrayerSettings) => void;
    setPrayerCorrections?: (corrections: PrayerCorrections) => void;
    settings: AppStateSettings;
    setSettings: (update: AppStateSettings | ((prev: AppStateSettings) => AppStateSettings)) => void;
    forceState: (state: AppState, prayer?: PrayerId, id?: string) => void;
    resetToStandby: () => void;
    setRandomTheme: () => void;
    setRandomLayout: () => void;
    onOpenSettings: () => void;
    onCloseModals: () => void;
}

export const useRemoteControl = ({
    currentState,
    audioPlaying,
    currentTheme,
    isAutoTheme = false,
    setIsAutoTheme,
    setCurrentTheme,
    currentLayout,
    isAutoLayout = false,
    setIsAutoLayout,
    setCurrentLayout,
    prayerSettings,
    prayerCorrections,
    setPrayerSettings,
    setPrayerCorrections,
    settings,
    setSettings,
    forceState,
    resetToStandby,
    setRandomTheme,
    setRandomLayout,
    onOpenSettings,
    onCloseModals,
}: UseRemoteControlProps) => {
    const settingsRef = useRef(settings);
    settingsRef.current = settings;

    // 0. Sync media storage health telemetry to Rust backend cache for /api/status
    useEffect(() => {
        const timer = window.setTimeout(() => {
            inspectMediaStorage(settingsRef.current).catch(() => {});
        }, 600);
        return () => window.clearTimeout(timer);
    }, [settings.brand?.logo, settings.slides?.slides, settings.media, settings.masjidQr]);

    // 1. Sync runtime & settings status to backend HTTP server (/api/status)
    useEffect(() => {
        const statusPayload = {
            state: currentState,
            audio: audioPlaying,
            customAudio: Boolean(settings.customAudio?.live?.enabled),
            theme: currentTheme,
            isAutoTheme,
            layout: currentLayout,
            isAutoLayout,
            lowPowerMode: Boolean(settings.performanceMode),
            scaleMode: settings.scaleMode || 'auto',
            carouselInterval: settings.slides?.defaultDuration || 10,
            clockStyle: settings.clockStyle || 'classic',
            globalCycleDuration: settings.prayerTimeScrollInterval || 15,
            jumatEnabled: Boolean(settings.jumat?.enabled),
            jumat: settings.jumat,
            ramadhanEnabled: Boolean(settings.ramadhan?.isRamadhan),
            ramadhan: settings.ramadhan,
            idulFitriEnabled: Boolean(settings.idulFitri?.enabled),
            idulFitri: settings.idulFitri,
            idulAdhaEnabled: Boolean(settings.idulAdha?.enabled),
            idulAdha: settings.idulAdha,
            slideshowEnabled: Boolean(settings.standbySlideshow?.enabled),
            standbySlideshow: settings.standbySlideshow,
            audioEngine: settings.audioEngine || 'backend',
            activeLiveVideoId: settings.activeLiveVideoId || null,
            live: settings.liveMode,
            switches: settings.switches?.switches || [],
            prayerSettings: settings.prayerSettings,
            prayerCalculation: prayerSettings,
            prayerCorrections: prayerCorrections,
            screensaver: settings.screensaver,
            brand: settings.brand,
            masjidQr: settings.masjidQr,
            onlineFinance: settings.onlineFinance,
            globalVolume: settings.globalVolume ?? 1.0,
            overlayText: settings.overlayText || '',
        };

        invoke('update_remote_status', { status: statusPayload }).catch((err) => {
            logger.warn('Failed to sync remote status', { error: String(err) });
        });
    }, [
        currentState,
        audioPlaying,
        currentTheme,
        isAutoTheme,
        currentLayout,
        isAutoLayout,
        settings.performanceMode,
        settings.scaleMode,
        settings.slides?.defaultDuration,
        settings.clockStyle,
        settings.prayerTimeScrollInterval,
        settings.customAudio?.live?.enabled,
        settings.jumat,
        settings.ramadhan,
        settings.idulFitri,
        settings.idulAdha,
        settings.standbySlideshow,
        settings.audioEngine,
        settings.activeLiveVideoId,
        settings.liveMode,
        settings.switches,
        settings.prayerSettings,
        prayerSettings,
        prayerCorrections,
        settings.screensaver,
        settings.brand,
        settings.masjidQr,
        settings.onlineFinance,
        settings.globalVolume,
        settings.overlayText,
    ]);

    // 2. Listen and handle all incoming remote commands
    useEffect(() => {
        let unlisten: (() => void) | undefined;

        const setup = async () => {
            unlisten = await listen<RemoteCommandEvent>('remote-command', (event) => {
                const payload = event.payload;
                const { action } = payload;
                logger.info(`Received remote command: ${action}`, { payload });

                switch (action) {
                    case 'screensaver':
                        forceState('screensaver');
                        break;
                    case 'refresh':
                        window.location.reload();
                        break;
                    case 'next_theme':
                        setRandomTheme();
                        break;
                    case 'next_layout':
                        setRandomLayout();
                        break;
                    case 'next_clock_style':
                        setSettings((prev) => {
                            const currentIdx = CLOCK_STYLES.indexOf(prev.clockStyle || 'classic');
                            const nextStyle = CLOCK_STYLES[(currentIdx + 1) % CLOCK_STYLES.length];
                            return { ...prev, clockStyle: nextStyle };
                        });
                        break;
                    case 'open_settings':
                        onOpenSettings();
                        break;
                    case 'play_slideshow':
                        forceState('standby_slideshow');
                        break;
                    case 'play_jumat':
                        forceState('waktu_jumat', 'dhuhr');
                        break;
                    case 'play_ramadhan':
                        forceState('tarawih', 'isha');
                        break;
                    case 'play_idul_fitri':
                        forceState('idul_fitri');
                        break;
                    case 'play_idul_adha':
                        forceState('idul_adha');
                        break;
                    case 'play_info_qurban':
                        forceState('info_qurban');
                        break;
                    case 'simulate_state': {
                        const targetState = (payload.state || 'standby') as AppState;
                        if (targetState === 'standby') {
                            resetToStandby();
                        } else {
                            forceState(targetState, payload.prayer);
                        }
                        break;
                    }
                    case 'test_beep':
                        invoke('play_beep').catch((e) => logger.error('Play beep failed', e instanceof Error ? e : new Error(String(e))));
                        break;
                    case 'clear_logs':
                        logger.clearLogs();
                        break;
                    case 'play_infaq':
                        forceState('masjid_qr');
                        break;
                    case 'play_finance_qr':
                        forceState('finance_qr');
                        break;
                    case 'play_online_finance':
                        forceState('online_finance');
                        break;
                    case 'play_custom_audio':
                        setSettings((prev) => {
                            const currentlyEnabled = Boolean(prev.customAudio?.live?.enabled);
                            return {
                                ...prev,
                                customAudio: {
                                    ...prev.customAudio,
                                    live: {
                                        ...prev.customAudio.live,
                                        enabled: !currentlyEnabled,
                                        startTime: !currentlyEnabled ? Date.now() : undefined,
                                    },
                                },
                            };
                        });
                        break;
                    case 'nav_up': {
                        const target = document.activeElement || window;
                        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', code: 'ArrowUp', bubbles: true, cancelable: true }));
                        break;
                    }
                    case 'nav_down': {
                        const target = document.activeElement || window;
                        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true, cancelable: true }));
                        break;
                    }
                    case 'nav_left': {
                        const target = document.activeElement || window;
                        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', code: 'ArrowLeft', bubbles: true, cancelable: true }));
                        break;
                    }
                    case 'nav_right': {
                        const target = document.activeElement || window;
                        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true, cancelable: true }));
                        break;
                    }
                    case 'nav_enter': {
                        const active = document.activeElement as HTMLElement | null;
                        if (active && typeof active.click === 'function') {
                            active.click();
                        } else {
                            const target = document.activeElement || window;
                            target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
                        }
                        break;
                    }
                    case 'nav_back': {
                        const target = document.activeElement || window;
                        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
                        break;
                    }
                    case 'test_adzan':
                        forceState('adzan', payload.prayer || 'dhuhr');
                        break;
                    case 'play_live':
                        forceState('live');
                        break;
                    case 'stop_live':
                        resetToStandby();
                        break;
                    case 'set_live_source':
                        if (payload.videoId) {
                            const videoId = extractYouTubeId(payload.videoId);
                            if (videoId) {
                                setSettings((prev) => ({
                                    ...prev,
                                    activeLiveVideoId: videoId,
                                }));
                                forceState('live', undefined, videoId);
                            }
                        }
                        break;
                    case 'update_live_presets':
                    case 'save_live_presets':
                        setSettings((prev) => {
                            const rawMakkah = payload.makkahId ?? payload.makkahVideoId;
                            const rawMadinah = payload.madinahId ?? payload.madinahVideoId;
                            const makkahId = rawMakkah !== undefined ? (extractYouTubeId(rawMakkah) || String(rawMakkah).trim()) : prev.liveMode?.presets?.makkahId;
                            const madinahId = rawMadinah !== undefined ? (extractYouTubeId(rawMadinah) || String(rawMadinah).trim()) : prev.liveMode?.presets?.madinahId;
                            return {
                                ...prev,
                                liveMode: {
                                    ...prev.liveMode,
                                    presets: {
                                        ...prev.liveMode?.presets,
                                        ...(makkahId ? { makkahId } : {}),
                                        ...(madinahId ? { madinahId } : {}),
                                    }
                                }
                            };
                        });
                        break;
                    case 'set_audio_engine':
                        if (payload.engine === 'backend' || payload.engine === 'browser') {
                            setSettings((prev) => ({
                                ...prev,
                                audioEngine: payload.engine!,
                            }));
                        }
                        break;
                    case 'toggle_mode':
                        if (payload.mode) {
                            setSettings((prev) => {
                                switch (payload.mode) {
                                    case 'jumat':
                                        return { ...prev, jumat: { ...prev.jumat, enabled: !prev.jumat.enabled } };
                                    case 'ramadhan':
                                        return { ...prev, ramadhan: { ...prev.ramadhan, isRamadhan: !prev.ramadhan.isRamadhan } };
                                    case 'idul_fitri':
                                        return { ...prev, idulFitri: { ...prev.idulFitri, enabled: !prev.idulFitri.enabled } };
                                    case 'idul_adha':
                                        return { ...prev, idulAdha: { ...prev.idulAdha, enabled: !prev.idulAdha.enabled } };
                                    case 'slideshow':
                                        return {
                                            ...prev,
                                            standbySlideshow: {
                                                ...prev.standbySlideshow,
                                                enabled: !prev.standbySlideshow.enabled,
                                            },
                                        };
                                    default:
                                        return prev;
                                }
                            });
                        }
                        break;
                    case 'toggle_prayer_setting':
                        if (payload.prayer && payload.setting) {
                            const prayerId = payload.prayer;
                            const settingKey = payload.setting;
                            setSettings((prev) => {
                                const currentPrayerSettings = prev.prayerSettings[prayerId];
                                if (!currentPrayerSettings) return prev;
                                return {
                                    ...prev,
                                    prayerSettings: {
                                        ...prev.prayerSettings,
                                        [prayerId]: {
                                            ...currentPrayerSettings,
                                            [settingKey]: !currentPrayerSettings[settingKey],
                                        },
                                    },
                                };
                            });
                        }
                        break;
                    case 'update_identity':
                        setSettings((prev) => ({
                            ...prev,
                            brand: {
                                ...prev.brand,
                                name: payload.name?.trim() || prev.brand.name,
                                address: payload.address?.trim() || prev.brand.address,
                            },
                        }));
                        break;
                    case 'add_overlay_text':
                        if (payload.text?.trim()) {
                            const newText = payload.text.trim();
                            setSettings((prev) => {
                                const existingList = prev.overlayTextList || [];
                                const updatedList = [
                                    ...existingList,
                                    {
                                        id: `rt-${Date.now()}`,
                                        content: newText,
                                        enabled: true,
                                        duration: 5,
                                    },
                                ];
                                return {
                                    ...prev,
                                    overlayText: updatedList.filter((i) => i.enabled).map((i) => i.content).join(' - '),
                                    overlayTextList: updatedList,
                                };
                            });
                        }
                        break;
                    case 'clear_overlay_text':
                        setSettings((prev) => ({
                            ...prev,
                            overlayText: '',
                            overlayTextList: [],
                        }));
                        break;
                    case 'update_overlay_speed':
                        if (typeof payload.speed === 'number' && payload.speed >= 1 && payload.speed <= 10) {
                            setSettings((prev) => ({
                                ...prev,
                                overlayTextSpeed: payload.speed!,
                            }));
                        }
                        break;
                    case 'add_info':
                        if (payload.content?.trim()) {
                            setSettings((prev) => ({
                                ...prev,
                                info: {
                                    ...prev.info,
                                    items: [
                                        ...(prev.info?.items || []),
                                        {
                                            id: `info-${Date.now()}`,
                                            title: payload.title?.trim() || 'PENGUMUMAN',
                                            subtitle: payload.subtitle?.trim() || '',
                                            content: payload.content!.trim(),
                                            enabled: true,
                                        },
                                    ],
                                },
                            }));
                        }
                        break;
                    case 'clear_info':
                        setSettings((prev) => ({
                            ...prev,
                            info: {
                                ...prev.info,
                                items: [],
                            },
                        }));
                        break;
                    case 'update_volume':
                        if (typeof payload.volume === 'number') {
                            const clampedVolume = Math.min(1, Math.max(0, payload.volume));
                            setSettings((prev) => ({
                                ...prev,
                                globalVolume: clampedVolume,
                            }));
                        }
                        break;
                    case 'update_iqomah':
                    case 'update_prayer_iqomah':
                    case 'update_prayer_stage': {
                        const targetPrayer = payload.prayer;
                        if (targetPrayer) {
                            setSettings((prev) => {
                                const cur = prev.prayerSettings[targetPrayer];
                                if (!cur) return prev;
                                const iqomahDur = typeof payload.iqomahDuration === 'number'
                                    ? payload.iqomahDuration
                                    : typeof payload.duration === 'number'
                                        ? payload.duration
                                        : cur.iqomahDuration;
                                return {
                                    ...prev,
                                    prayerSettings: {
                                        ...prev.prayerSettings,
                                        [targetPrayer]: {
                                            ...cur,
                                            ...(typeof payload.tartilDuration === 'number' ? { tartilDuration: payload.tartilDuration } : {}),
                                            ...(typeof payload.adzanDuration === 'number' ? { adzanDuration: payload.adzanDuration } : {}),
                                            ...(iqomahDur > 0 ? { iqomahDuration: iqomahDur } : {}),
                                            ...(typeof payload.sholatDuration === 'number' ? { sholatDuration: payload.sholatDuration } : {}),
                                            ...((payload.imam ?? payload.imamName) !== undefined ? { imamName: String(payload.imam ?? payload.imamName) } : {}),
                                            ...((payload.muadzin ?? payload.muadzinName) !== undefined ? { muadzinName: String(payload.muadzin ?? payload.muadzinName) } : {}),
                                            ...(payload.adzanTagline !== undefined ? { adzanTagline: String(payload.adzanTagline) } : {}),
                                            ...(payload.adzanMessage !== undefined ? { adzanMessage: String(payload.adzanMessage) } : {}),
                                            ...(payload.sholatMessage !== undefined ? { sholatMessage: String(payload.sholatMessage) } : {}),
                                        },
                                    },
                                };
                            });
                            if (typeof payload.correction === 'number' && setPrayerCorrections && prayerCorrections) {
                                setPrayerCorrections({
                                    ...prayerCorrections,
                                    [targetPrayer]: payload.correction,
                                });
                            }
                        }
                        break;
                    }
                    case 'update_masjid_qr':
                        setSettings((prev) => ({
                            ...prev,
                            masjidQr: {
                                ...prev.masjidQr,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.masjidQr.enabled,
                                link: payload.link !== undefined ? String(payload.link).trim() : prev.masjidQr.link,
                                label: payload.label !== undefined ? String(payload.label).trim() : prev.masjidQr.label,
                                bankName: payload.bankName !== undefined ? String(payload.bankName).trim() : prev.masjidQr.bankName,
                                nomorRekening: payload.nomorRekening !== undefined ? String(payload.nomorRekening).trim() : prev.masjidQr.nomorRekening,
                                atasNama: payload.atasNama !== undefined ? String(payload.atasNama).trim() : prev.masjidQr.atasNama,
                            }
                        }));
                        break;
                    case 'update_online_finance':
                        setSettings((prev) => ({
                            ...prev,
                            onlineFinance: {
                                ...prev.onlineFinance,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.onlineFinance.enabled,
                                url: payload.url !== undefined ? String(payload.url).trim() : prev.onlineFinance.url,
                                reportUrl: payload.reportUrl !== undefined ? String(payload.reportUrl).trim() : prev.onlineFinance.reportUrl,
                                bankName: payload.bankName !== undefined ? String(payload.bankName).trim() : prev.onlineFinance.bankName,
                                nomorRekening: payload.nomorRekening !== undefined ? String(payload.nomorRekening).trim() : prev.onlineFinance.nomorRekening,
                                rekening: payload.rekening !== undefined ? String(payload.rekening).trim() : prev.onlineFinance.rekening,
                                atasNama: payload.atasNama !== undefined ? String(payload.atasNama).trim() : prev.onlineFinance.atasNama,
                            }
                        }));
                        break;
                    case 'update_prayer_calculation':
                    case 'update_prayer_config':
                        if (setPrayerSettings && prayerSettings) {
                            const update = payload.calculation || payload;
                            setPrayerSettings({
                                ...prayerSettings,
                                ...(update.provinceName ? { provinceName: String(update.provinceName) } : {}),
                                ...(update.cityName ? { cityName: String(update.cityName) } : {}),
                                ...(update.method ? { calculationMethod: update.method } : {}),
                                ...(update.calculationMethod ? { calculationMethod: update.calculationMethod } : {}),
                                ...(update.madhab ? { madhab: update.madhab } : {}),
                                ...(update.timezone ? { timezone: String(update.timezone) } : {}),
                                ...(typeof update.latitude === 'number' ? { latitude: update.latitude } : {}),
                                ...(typeof update.longitude === 'number' ? { longitude: update.longitude } : {}),
                                ...(typeof update.ihtiyat === 'number' ? { ihtiyati: update.ihtiyat } : {}),
                                ...(typeof update.ihtiyati === 'number' ? { ihtiyati: update.ihtiyati } : {}),
                                ...(typeof update.hijriAdjustment === 'number' ? { hijriAdjustment: update.hijriAdjustment } : {}),
                            });
                        }
                        break;
                    case 'update_prayer_corrections':
                        if (setPrayerCorrections && prayerCorrections && payload.corrections) {
                            setPrayerCorrections({
                                ...prayerCorrections,
                                ...payload.corrections
                            });
                        }
                        break;
                    case 'update_screensaver':
                        setSettings((prev) => ({
                            ...prev,
                            screensaver: {
                                ...prev.screensaver,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.screensaver.enabled,
                                ...(payload.schedules ? { schedules: payload.schedules } : {}),
                            }
                        }));
                        break;
                    case 'toggle_low_power_mode':
                        setSettings((prev) => ({
                            ...prev,
                            performanceMode: payload.enabled !== undefined ? Boolean(payload.enabled) : !prev.performanceMode,
                        }));
                        break;
                    case 'set_auto_theme':
                        if (setIsAutoTheme) setIsAutoTheme(Boolean(payload.enabled));
                        break;
                    case 'set_theme': {
                        const targetTheme = payload.theme || payload.themeId;
                        if (setCurrentTheme && targetTheme) setCurrentTheme(targetTheme);
                        break;
                    }
                    case 'set_auto_layout':
                        if (setIsAutoLayout) setIsAutoLayout(Boolean(payload.enabled));
                        break;
                    case 'set_layout': {
                        const targetLayout = payload.layout || payload.position;
                        if (setCurrentLayout && targetLayout) setCurrentLayout(targetLayout as LayoutPosition);
                        break;
                    }
                    case 'set_scale_mode':
                        if (payload.scaleMode && (payload.scaleMode === 'contain' || payload.scaleMode === 'cover' || payload.scaleMode === 'stretch')) {
                            setSettings((prev) => ({ ...prev, scaleMode: payload.scaleMode as 'contain' | 'cover' | 'stretch' }));
                        }
                        break;
                    case 'set_carousel_interval':
                        if (typeof payload.interval === 'number') {
                            setSettings((prev) => ({
                                ...prev,
                                slides: {
                                    ...prev.slides,
                                    defaultDuration: payload.interval
                                }
                            }));
                        }
                        break;
                    case 'set_clock_style':
                        if (payload.style && CLOCK_STYLES.includes(payload.style)) {
                            setSettings((prev) => ({ ...prev, clockStyle: payload.style }));
                        }
                        break;
                    case 'set_global_cycle_duration':
                        if (typeof payload.duration === 'number') {
                            const dur: number = payload.duration;
                            setSettings((prev) => ({ ...prev, prayerTimeScrollInterval: dur }));
                        }
                        break;
                    case 'set_fullscreen_standby':
                    case 'update_standby_slideshow':
                        setSettings((prev) => {
                            const resolvedDur = typeof payload.durationMainMinutes === 'number'
                                ? payload.durationMainMinutes * 60
                                : typeof payload.slideDuration === 'number'
                                    ? payload.slideDuration
                                    : typeof payload.duration === 'number'
                                        ? payload.duration
                                        : prev.standbySlideshow.durationMain;
                            return {
                                ...prev,
                                standbySlideshow: {
                                    ...prev.standbySlideshow,
                                    enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.standbySlideshow.enabled,
                                    durationMain: resolvedDur,
                                    ...(typeof payload.repeatCount === 'number' ? { repeatCount: payload.repeatCount } : {}),
                                    ...(payload.showNextPrayerCard !== undefined ? { showNextPrayerCard: Boolean(payload.showNextPrayerCard) } : {}),
                                    ...(typeof payload.nextPrayerThresholdMinutes === 'number' ? { nextPrayerThresholdMinutes: payload.nextPrayerThresholdMinutes } : {}),
                                }
                            };
                        });
                        break;
                    case 'update_jumat':
                    case 'update_jumat_stage':
                    case 'update_jumat_petugas':
                        setSettings((prev) => ({
                            ...prev,
                            jumat: {
                                ...prev.jumat,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.jumat.enabled,
                                ...(typeof payload.waktuJumatDuration === 'number' ? { waktuJumatDuration: payload.waktuJumatDuration } : {}),
                                ...(typeof payload.khutbahDuration === 'number' ? { khutbahDuration: payload.khutbahDuration } : {}),
                                ...(typeof payload.durationMinutes === 'number' ? { khutbahDuration: payload.durationMinutes } : {}),
                                ...(typeof payload.sholatJumatDuration === 'number' ? { sholatJumatDuration: payload.sholatJumatDuration } : {}),
                                ...(payload.khutbahMessage !== undefined ? { khutbahMessage: String(payload.khutbahMessage) } : {}),
                                ...(payload.sholatMessage !== undefined ? { sholatMessage: String(payload.sholatMessage) } : {}),
                                petugas: {
                                    ...prev.jumat.petugas,
                                    ...(payload.khotib !== undefined ? { khotib: payload.khotib } : {}),
                                    ...(payload.imam !== undefined ? { imam: payload.imam } : {}),
                                    ...(payload.muadzin !== undefined ? { muadzin: payload.muadzin } : {}),
                                }
                            }
                        }));
                        break;
                    case 'update_ramadhan':
                    case 'update_ramadhan_night':
                        setSettings((prev) => ({
                            ...prev,
                            ramadhan: {
                                ...prev.ramadhan,
                                isRamadhan: payload.enabled !== undefined ? Boolean(payload.enabled) : (payload.isRamadhan !== undefined ? Boolean(payload.isRamadhan) : prev.ramadhan.isRamadhan),
                                ...(typeof payload.duration === 'number' ? { tarawihDuration: payload.duration } : {}),
                                ...(typeof payload.currentNight === 'number' ? {
                                    keuangan: {
                                        ...prev.ramadhan.keuangan,
                                        malamKe: Math.min(30, Math.max(1, payload.currentNight)),
                                    }
                                } : {}),
                            }
                        }));
                        break;
                    case 'update_info_qurban':
                        setSettings((prev) => ({
                            ...prev,
                            infoQurban: {
                                ...prev.infoQurban,
                                ...(payload.enabled !== undefined ? { enabled: Boolean(payload.enabled) } : {}),
                                ...(typeof payload.slideDuration === 'number' ? { slideDuration: payload.slideDuration } : {}),
                                ...(Array.isArray(payload.timeSlots) ? { timeSlots: payload.timeSlots } : {}),
                            }
                        }));
                        break;
                    case 'update_idul_fitri':
                        setSettings((prev) => ({
                            ...prev,
                            idulFitri: {
                                ...prev.idulFitri,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.idulFitri.enabled,
                                petugas: {
                                    ...prev.idulFitri.petugas,
                                    ...(payload.khotib !== undefined ? { khotib: payload.khotib } : {}),
                                    ...(payload.imam !== undefined ? { imam: payload.imam } : {}),
                                }
                            }
                        }));
                        break;
                    case 'update_idul_adha':
                        setSettings((prev) => ({
                            ...prev,
                            idulAdha: {
                                ...prev.idulAdha,
                                enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.idulAdha.enabled,
                                petugas: {
                                    ...prev.idulAdha.petugas,
                                    ...(payload.khotib !== undefined ? { khotib: payload.khotib } : {}),
                                    ...(payload.imam !== undefined ? { imam: payload.imam } : {}),
                                }
                            }
                        }));
                        break;
                    case 'toggle_switch_master':
                        setSettings((prev) => ({
                            ...prev,
                            switches: {
                                ...prev.switches,
                                ...(payload.connectionType ? { relayMode: payload.connectionType === 'wifi' ? 'wifi' : 'serial' } : {}),
                                ...(payload.wifiIp ? { relayIp: String(payload.wifiIp).trim() } : {}),
                                ...(payload.usbPort ? { usbPort: String(payload.usbPort).trim() } : {}),
                                ...(typeof payload.baudRate === 'number' ? { baudRate: payload.baudRate } : {}),
                            }
                        }));
                        break;
                    case 'toggle_switch':
                    case 'toggle_switch_channel':
                        if (payload.id !== undefined || payload.index !== undefined) {
                            setSettings((prev) => {
                                const currentSwitches = [...(prev.switches?.switches || [])];
                                const idx = payload.index !== undefined ? payload.index : currentSwitches.findIndex(s => s.id === payload.id);
                                if (idx >= 0 && idx < currentSwitches.length) {
                                    currentSwitches[idx] = { ...currentSwitches[idx], enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : !currentSwitches[idx].enabled };
                                }
                                return {
                                    ...prev,
                                    switches: {
                                        ...prev.switches,
                                        switches: currentSwitches
                                    }
                                };
                            });
                        }
                        break;
                    case 'update_switch_config':
                    case 'update_switch_channel': {
                        const target = payload.switch || (payload.id || payload.pin ? payload : null);
                        if (target) {
                            setSettings((prev) => {
                                const currentSwitches = [...(prev.switches?.switches || [])];
                                const idx = currentSwitches.findIndex(s => (target.id && s.id === target.id) || (target.pin !== undefined && s.pin === target.pin));
                                if (idx >= 0) {
                                    const { action: _ignoredAction, ...cleanFields } = target;
                                    currentSwitches[idx] = { ...currentSwitches[idx], ...cleanFields };
                                }
                                return {
                                    ...prev,
                                    switches: {
                                        ...prev.switches,
                                        switches: currentSwitches
                                    }
                                };
                            });
                        }
                        break;
                    }
                    case 'test_switch':
                    case 'test_switch_pin':
                        if (payload.pin !== undefined) {
                            const pin = Number(payload.pin);
                            const swMode = settings.switches?.relayMode || 'serial';
                            const swIp = settings.switches?.relayIp || '192.168.1.50';
                            const swPort = settings.switches?.usbPort || '/dev/ttyUSB0';
                            const swBaud = settings.switches?.baudRate || 9600;

                            if (typeof payload.turnOn === 'boolean') {
                                invoke('control_relay', { pin, status: payload.turnOn, mode: swMode, ip: swIp, port: swPort, baud: swBaud })
                                    .catch((e) => logger.error('Test switch pin failed', e instanceof Error ? e : new Error(String(e))));
                            } else {
                                invoke('control_relay', { pin, status: true, mode: swMode, ip: swIp, port: swPort, baud: swBaud })
                                    .then(() => {
                                        setTimeout(() => {
                                            invoke('control_relay', { pin, status: false, mode: swMode, ip: swIp, port: swPort, baud: swBaud }).catch(() => {});
                                        }, 2000);
                                    })
                                    .catch((e) => logger.error('Test switch relay failed', e instanceof Error ? e : new Error(String(e))));
                            }
                        }
                        break;
                    case 'cleanup_orphan_media':
                        cleanOrphanMedia(settingsRef.current)
                            .then((res) => {
                                logger.info(
                                    res.deletedCount === 0
                                        ? 'Remote orphan media cleanup: storage already clean'
                                        : `Remote orphan media cleanup: removed ${res.deletedCount} files (${res.freedFormatted})`
                                );
                            })
                            .catch((e) =>
                                logger.error(
                                    'Remote orphan media cleanup failed',
                                    e instanceof Error ? e : new Error(String(e))
                                )
                            );
                        break;
                    case 'stop':
                        resetToStandby();
                        break;
                    case 'reboot':
                        invoke('system_reboot').catch((e) => logger.error('Reboot failed', e instanceof Error ? e : new Error(String(e))));
                        break;
                    case 'shutdown':
                        invoke('system_shutdown').catch((e) => logger.error('Shutdown failed', e instanceof Error ? e : new Error(String(e))));
                        break;
                }
            });
        };

        setup();
        return () => {
            if (unlisten) unlisten();
        };
    }, [
        forceState,
        resetToStandby,
        setRandomTheme,
        setRandomLayout,
        setCurrentTheme,
        setIsAutoTheme,
        setCurrentLayout,
        setIsAutoLayout,
        setPrayerSettings,
        setPrayerCorrections,
        setSettings,
        onOpenSettings,
        onCloseModals
    ]);
};
