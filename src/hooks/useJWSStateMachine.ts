import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateSettings, PrayerId } from '../types/appState';
import { getActiveIdulAdhaSlotKey, getActiveIdulFitriSlotKey, processStateMachine } from '../contexts/appState/stateMachine';
import { COUNTDOWN_STATES } from '../contexts/appState/helpers';
import { logger } from '../utils/logger';
import { loadSettings, saveSettings } from '../utils/storage';
import { extractYouTubeId } from '../utils/youtube';
import { invoke } from '@tauri-apps/api/core';

const STORAGE_KEY_JUMAT_STATE = 'jumat-state';

interface UseJWSStateMachineProps {
    now: Date;
    prayerItems: Array<{ id: string; time: Date }>;
    prayerContextNextPrayer: { name: string; time: Date } | null;
    settings: AppStateSettings;
    isLoaded: boolean;
    tarhimDuration: number | null;
    adzanFileDuration: number | null;
    jumatStateLoaded?: boolean; // Flag to indicate Jumat state has been loaded from storage
}

// Minimum time (ms) a countdown state must remain active before allowing countdown=0 transitions
const MIN_COUNTDOWN_STATE_DURATION = 5000; // 5 seconds

export const useJWSStateMachine = ({
    now,
    prayerItems,
    prayerContextNextPrayer,
    settings,
    isLoaded,
    tarhimDuration,
    adzanFileDuration,
    jumatStateLoaded = true
}: UseJWSStateMachineProps) => {
    // Core state (combined for atomic transitions — prevents 1-frame flicker)
    const [coreState, setCoreState] = useState<{ state: AppState; prayer: PrayerId | null }>({
        state: 'standby',
        prayer: null,
    });
    const currentState = coreState.state;
    const currentPrayer = coreState.prayer;

    // Wrapper setters for backward compatibility
    const setCurrentState = useCallback((s: AppState) => setCoreState(prev => ({ ...prev, state: s })), []);
    const setCurrentPrayer = useCallback((p: PrayerId | null) => setCoreState(prev => ({ ...prev, prayer: p })), []);

    const [countdown, setCountdown] = useState<number>(0);
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

    // Refs
    const lastTransitionRef = useRef<number>(0);
    const forceUntilRef = useRef<number>(0);
    // Track countdown via ref to avoid stale closure issues
    const countdownRef = useRef<number>(0);
    // Track when current state was entered (for minimum duration checks)
    const stateEnteredAtRef = useRef<number>(Date.now());
    // Mark completed Idul slot so it doesn't repeat within the same active slot
    const completedIdulFitriSlotKeyRef = useRef<string | null>(null);
    const completedIdulAdhaSlotKeyRef = useRef<string | null>(null);
    const triggeredBeepsRef = useRef<Set<number>>(new Set());
    const lastBeepCountdownRef = useRef<number>(-1);

    // Keep countdownRef in sync with countdown state
    useEffect(() => {
        countdownRef.current = countdown;
    }, [countdown]);

    // Helper to set countdown in both state and ref simultaneously (Ensure Integer)
    const setCountdownSync = useCallback((value: number) => {
        const rounded = Math.round(value);
        countdownRef.current = rounded;
        setCountdown(rounded);
    }, []);

    // Track state entry time
    useEffect(() => {
        stateEnteredAtRef.current = Date.now();
        triggeredBeepsRef.current.clear(); // Reset beep tracker on state change
        lastBeepCountdownRef.current = -1; // Reset transition tracker
        logger.info(`State entered: ${currentState}`, {
            countdown: countdownRef.current,
            currentPrayer
        });
    }, [currentState]);

    // Save Jumat state to storage when state changes (for persistence across restarts)
    useEffect(() => {
        if (!isLoaded || !jumatStateLoaded) return;

        const isCurrentJumatState = ['waktu_jumat', 'khutbah', 'pelaksanaan_jumat'].includes(currentState);

        const jumatState = {
            state: currentState,
            prayer: currentPrayer,
            countdown: countdownRef.current,
            timestamp: Date.now()
        };

        // Save or clear Friday state (debounced)
        const timeoutId = setTimeout(() => {
            // CRITICAL: Don't save to storage if the state was forced via Debug
            // This prevents "Debug" states from persisting across reloads
            if (Date.now() < forceUntilRef.current) {
                return;
            }

            if (isCurrentJumatState) {
                saveSettings(STORAGE_KEY_JUMAT_STATE, jumatState).catch((err) => {
                    logger.error('Failed to save Jumat state', err instanceof Error ? err : new Error(String(err)));
                });
            } else {
                // If we're NOT in a Friday state, clear the persistent state
                // This allows the app to return to standby properly after a reload
                saveSettings(STORAGE_KEY_JUMAT_STATE, { state: 'standby', timestamp: 0 }).catch(() => {});
            }
        }, 1000);

        return () => clearTimeout(timeoutId);
    }, [currentState, currentPrayer, countdown, isLoaded, jumatStateLoaded]);

    // Restore Jumat state from storage on initial load
    useEffect(() => {
        if (!isLoaded || !jumatStateLoaded) return;

        const now = new Date();
        const isFridayToday = now.getDay() === 5; // Friday

        if (!isFridayToday || !settings.jumat.enabled) return;

        loadSettings<{ state: AppState; prayer: PrayerId | null; countdown: number; timestamp: number }>(
            STORAGE_KEY_JUMAT_STATE,
            { state: 'standby', prayer: null, countdown: 0, timestamp: 0 }
        ).then((savedJumatState) => {
            const timeSinceSave = (now.getTime() - savedJumatState.timestamp) / 1000; // seconds
            const isJumatState = ['waktu_jumat', 'khutbah', 'pelaksanaan_jumat'].includes(savedJumatState.state);
            const isRecent = timeSinceSave < 7200; // 2 hours

            if (isJumatState && isRecent && savedJumatState.state !== 'standby') {
                logger.info('Restoring Jumat state from persistence', {
                    state: savedJumatState.state,
                    prayer: savedJumatState.prayer,
                    countdown: savedJumatState.countdown,
                    timeSinceSave: Math.round(timeSinceSave)
                });

                // Restore the state (atomic)
                setCoreState({
                    state: savedJumatState.state,
                    prayer: savedJumatState.prayer || null,
                });
                setCountdownSync(savedJumatState.countdown);
                lastTransitionRef.current = Date.now();
                stateEnteredAtRef.current = Date.now();
            }
        }).catch((err) => {
            logger.error('Failed to restore Jumat state', err instanceof Error ? err : new Error(String(err)));
        });
    }, [isLoaded, jumatStateLoaded, setCountdownSync]);

    // Force state (for testing or manual override)
    const forceState = useCallback((state: AppState, prayer?: PrayerId, id?: string) => {
        logger.info(`Force State triggered: ${state}`, { prayer, id });
        // Atomic state + prayer update
        setCoreState(prev => ({
            state: state,
            prayer: prayer ?? prev.prayer,
        }));
        lastTransitionRef.current = Date.now();

        // Lock state machine for 5s to prevent immediate transitions
        forceUntilRef.current = Date.now() + 5000;
        logger.info(`State machine locked until: ${new Date(forceUntilRef.current).toLocaleTimeString()}`);

        // Initial countdown logic based on state
        const prayerToUse = prayer || currentPrayer;

        // Handle states that don't strictly require a prayerId
        if (state === 'tarawih') {
            setCountdownSync((settings.ramadhan?.tarawihDuration || 15) * 60);
        } else if (state === 'ceramah_tarawih') {
            setCountdownSync(((settings.ramadhan?.ceramahDuration ?? 15) || 15) * 60);
        } else if (state === 'sholat_tarawih') {
            setCountdownSync((settings.ramadhan?.sholatTarawihDuration || 45) * 60);
        } else if (state === 'idul_fitri_standby') {
            setCountdownSync(settings.standbySlideshow.durationMain);
        } else if (state === 'sholat_idul_fitri') {
            setCountdownSync((settings.idulFitri?.sholatIdulFitriDuration || 45) * 60);
        } else if (state === 'khutbah_idul_fitri') {
            setCountdownSync((settings.idulFitri?.khutbahIdulFitriDuration || 30) * 60);
        } else if (state === 'idul_adha_standby') {
            setCountdownSync(settings.standbySlideshow.durationMain);
        } else if (state === 'sholat_idul_adha') {
            setCountdownSync((settings.idulAdha?.sholatIdulAdhaDuration || 45) * 60);
        } else if (state === 'khutbah_idul_adha') {
            setCountdownSync((settings.idulAdha?.khutbahIdulAdhaDuration || 30) * 60);
        } else if (state === 'live') {
            // Priority: 1. Manual ID passed, 2. Direct Live settings, 3. Manual settings, 4. Automated slots, 5. Presets
            let videoId = id ? extractYouTubeId(id) : null;
            if (!videoId && settings.liveMode?.directLive?.enabled) {
                const dl = settings.liveMode.directLive;
                if (dl.channelType === 'madinah') {
                    videoId = extractYouTubeId(settings.liveMode.presets?.madinahId) || '9A1S0xAPVIs';
                } else if (dl.channelType === 'custom') {
                    videoId = extractYouTubeId(dl.customId);
                } else {
                    videoId = extractYouTubeId(settings.liveMode.presets?.makkahId) || 'Cm1v4bteXbI';
                }
            }
            if (!videoId && settings.activeLiveVideoId) {
                videoId = extractYouTubeId(settings.activeLiveVideoId);
            }
            if (!videoId && settings.liveMode?.slots?.length > 0) {
                const activeSlot = settings.liveMode.slots.find(s => s.enabled) || settings.liveMode.slots[0];
                if (activeSlot) {
                    if (activeSlot.channelType === 'madinah' || activeSlot.channelId === '9A1S0xAPVIs') {
                        videoId = extractYouTubeId(settings.liveMode.presets?.madinahId) || '9A1S0xAPVIs';
                    } else if (activeSlot.channelType === 'makkah' || activeSlot.channelId === 'Cm1v4bteXbI') {
                        videoId = extractYouTubeId(settings.liveMode.presets?.makkahId) || 'Cm1v4bteXbI';
                    } else {
                        videoId = extractYouTubeId(activeSlot.channelId);
                    }
                }
            }
            if (!videoId) {
                videoId = extractYouTubeId(settings.liveMode?.presets?.makkahId) || 'Cm1v4bteXbI';
            }

            setActiveVideoId(videoId || null);

            // Calculate countdown for direct live if duration configured
            if (settings.liveMode?.directLive?.enabled && settings.liveMode.directLive.duration > 0 && settings.liveMode.directLive.startTime) {
                const elapsedSeconds = Math.floor((Date.now() - settings.liveMode.directLive.startTime) / 1000);
                const remaining = (settings.liveMode.directLive.duration * 60) - elapsedSeconds;
                setCountdownSync(remaining > 0 ? remaining : 356400);
            } else {
                setCountdownSync(356400); // 99 hours (virtually indefinite until manual stop)
            }
        } else if (state === 'masjid_qr' || state === 'finance_qr' || state === 'online_finance') {
            setCountdownSync(356400); // 99 hours (virtually indefinite)
        } else if (prayerToUse) {
            const result = settings.prayerSettings[prayerToUse];
            switch (state) {
                case 'tarhim':
                    const trhDuration = (result.isTarhim && tarhimDuration) ? tarhimDuration : (result.tarhimDuration * 60);
                    setCountdownSync(trhDuration);
                    break;
                case 'tartil':
                    const trhStartThreshold = (result.isTarhim && tarhimDuration) ? tarhimDuration : (result.tarhimDuration * 60);
                    setCountdownSync((result.tartilDuration * 60) - trhStartThreshold);
                    break;
                case 'adzan':
                    if (result.isAdzan && adzanFileDuration) {
                        setCountdownSync(adzanFileDuration);
                    } else {
                        setCountdownSync(result.adzanDuration * 60);
                    }
                    break;
                case 'doa_adzan':
                    const doaDuration = settings.media?.doaAdzanDuration ?? 45;
                    setCountdownSync(doaDuration);
                    break;
                case 'menunggu_iqomah':
                    setCountdownSync(result.iqomahDuration * 60);
                    break;
                case 'pelaksanaan_sholat':
                    setCountdownSync(result.sholatDuration * 60);
                    break;
                case 'waktu_jumat':
                    setCountdownSync(settings.jumat.waktuJumatDuration * 60);
                    break;
                case 'khutbah':
                    setCountdownSync(settings.jumat.khutbahDuration * 60);
                    break;
                case 'pelaksanaan_jumat':
                    setCountdownSync(settings.jumat.sholatJumatDuration * 60);
                    break;
                default:
                    setCountdownSync(0);
            }
        } else {
            setCountdownSync(0);
        }
    }, [settings, currentPrayer, tarhimDuration, adzanFileDuration, setCountdownSync]);

    // Reset to standby and clear all persistence
    const resetToStandby = useCallback(() => {
        logger.info('System Reset to Standby triggered');
        
        // 1. Force state to standby immediately (atomic)
        setCoreState({ state: 'standby', prayer: null });
        setCountdownSync(0);
        
        // 2. Unlock state machine
        forceUntilRef.current = 0;
        
        // 3. Clear storage persistence
        saveSettings(STORAGE_KEY_JUMAT_STATE, { state: 'standby', timestamp: 0 }).catch(() => {});
        
        lastTransitionRef.current = Date.now();
        stateEnteredAtRef.current = Date.now();
    }, [setCountdownSync]);

    // Cleanup audio/transition handler
    const handleAudioEnd = useCallback((audioType: 'tartil' | 'tarhim' | 'adzan') => {
        const timeInState = Date.now() - stateEnteredAtRef.current;
        logger.info(`Audio ended: ${audioType}`, {
            currentState,
            countdown: countdownRef.current,
            timeInState,
            forceUntil: forceUntilRef.current
        });

        if (Date.now() < forceUntilRef.current) return;

        switch (audioType) {
            case 'tartil':
                // Loop or let state machine handle transition
                break;
            case 'tarhim':
                // Tarhim waits for prayer time - let state machine handle
                break;
            case 'adzan':
                // DON'T directly transition state!
                // Instead, set countdown to 0 so the state machine handles it properly.
                // But ONLY if we've been in adzan state long enough (prevents race conditions)
                if (currentState === 'adzan' && timeInState > MIN_COUNTDOWN_STATE_DURATION) {
                    logger.info('Audio adzan ended, setting countdown to 0');
                    setCountdownSync(0);
                } else {
                    logger.warn('Audio end ignored: not in adzan or too soon', {
                        currentState,
                        timeInState
                    });
                }
                break;
        }
    }, [currentState, setCountdownSync]);

    // 5. Main State Machine Processor
    const lastProcessedMinuteRef = useRef<number>(-1);
    
    useEffect(() => {
        if (!isLoaded) return;
        if (Date.now() < forceUntilRef.current) return;

        const currentCountdown = countdownRef.current;
        const currentMinute = now.getMinutes();
        
        // Critical states that need second-by-second processing
        const isCriticalState = COUNTDOWN_STATES.includes(currentState) || 
                               ['tarawih', 'standby_slideshow', 'standby'].includes(currentState);
        
        // Only run logic if:
        // 1. It's a critical state (needs second precision for transitions)
        // 2. OR a minute has passed (check for new prayer times, live slots, etc.)
        // 3. OR countdown is low
        const shouldProcess = isCriticalState || 
                             currentMinute !== lastProcessedMinuteRef.current ||
                             currentCountdown <= 1;

        if (!shouldProcess) return;
        lastProcessedMinuteRef.current = currentMinute;

        if (currentCountdown <= 1 && COUNTDOWN_STATES.includes(currentState)) {
            logger.info('Checking state transition', { currentState, currentCountdown });
        }

        const result = processStateMachine({
            now,
            currentState,
            currentPrayer,
            countdown: currentCountdown,
            settings,
            prayerItems,
            prayerContextNextPrayer,
            lastTransitionTime: lastTransitionRef.current,
            stateEnteredAt: stateEnteredAtRef.current,
            tarhimDurationOverride: tarhimDuration,
            adzanFileDuration,
            activeVideoId,
            completedIdulFitriSlotKey: completedIdulFitriSlotKeyRef.current,
            completedIdulAdhaSlotKey: completedIdulAdhaSlotKeyRef.current
        });

        if (result.shouldTransition) {
            logger.info('State machine transition', {
                from: currentState,
                to: result.newState,
                newCountdown: result.newCountdown,
                currentCountdown
            });

            if (result.newState === 'idul_fitri_standby') {
                completedIdulFitriSlotKeyRef.current = getActiveIdulFitriSlotKey(now, settings);
            }
            if (result.newState === 'idul_adha_standby') {
                completedIdulAdhaSlotKeyRef.current = getActiveIdulAdhaSlotKey(now, settings);
            }

            // Atomic state + prayer transition (prevents 1-frame flicker)
            if (result.newState !== undefined || result.newPrayer !== undefined) {
                setCoreState(prev => ({
                    state: result.newState ?? prev.state,
                    prayer: result.newPrayer !== undefined ? result.newPrayer : prev.prayer,
                }));
            }
            if (result.newCountdown !== undefined) setCountdownSync(result.newCountdown);
            if (result.videoID !== undefined) setActiveVideoId(result.videoID);
            lastTransitionRef.current = Date.now();
        } else if (result.newCountdown !== undefined) {
            setCountdownSync(result.newCountdown);
        }

        // Reset completion marker when outside active slot
        if (!getActiveIdulFitriSlotKey(now, settings)) {
            completedIdulFitriSlotKeyRef.current = null;
        }
        if (!getActiveIdulAdhaSlotKey(now, settings)) {
            completedIdulAdhaSlotKeyRef.current = null;
        }
    }, [now, currentState, currentPrayer, prayerItems, settings, isLoaded, tarhimDuration, adzanFileDuration, prayerContextNextPrayer, setCountdownSync]);

    // Countdown Timer
    useEffect(() => {
        if (!COUNTDOWN_STATES.includes(currentState)) return;

        const timer = setInterval(() => {
            setCountdown((prev) => {
                const next = Math.max(0, prev - 1);
                countdownRef.current = next; // Keep ref in sync
                return next;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [currentState]);

    // Beep Watcher (Reliable Trigger with unmount/state cleanup)
    const beepTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
    useEffect(() => {
        return () => {
            beepTimersRef.current.forEach((id) => clearTimeout(id));
            beepTimersRef.current.clear();
        };
    }, [currentState]);

    useEffect(() => {
        // Only beep for Tarhim and Iqomah countdowns
        const beepStates: AppState[] = ['tarhim', 'menunggu_iqomah'];
        if (!beepStates.includes(currentState)) return;
        
        const current = countdown;
        // tarhim: 3 beeps progressively at 3s, 2s, 1s before Adzan
        // menunggu_iqomah: 5 beeps strictly at 5s, 4s, 3s, 2s, 1s before Pelaksanaan Sholat
        const targets = currentState === 'tarhim' ? [3, 2, 1] : [5, 4, 3, 2, 1];

        // 1. Initial Load / State Change Guard
        // If we just entered the state and the current countdown is already at or below a target,
        // we "mute" that target to prevent a beep on reload/transition.
        if (lastBeepCountdownRef.current === -1) {
            targets.forEach(target => {
                if (current <= target && current > target - 1.5) {
                    triggeredBeepsRef.current.add(target);
                }
            });
            lastBeepCountdownRef.current = current;
            return;
        }
        
        // 2. Transition-Based Trigger
        targets.forEach((target) => {
            // Check if countdown just crossed or entered the target range
            const isAtTarget = current <= target && current > target - 1.5;
            const wasAboveTarget = lastBeepCountdownRef.current > target;
            
            if (isAtTarget && wasAboveTarget && !triggeredBeepsRef.current.has(target)) {
                triggeredBeepsRef.current.add(target);
                logger.info(`Beep Trigger: ${currentState} @ ${target}s`);
                
                // Delay 300ms agar HDMI siap menerima stream audio, dengan cleanup timer aman
                const timerId = setTimeout(() => {
                    beepTimersRef.current.delete(timerId);
                    invoke('play_beep').catch((err) => {
                        logger.error('Failed to play beep', err instanceof Error ? err : new Error(String(err)));
                    });
                }, 300);
                beepTimersRef.current.add(timerId);
            }
        });
        
        lastBeepCountdownRef.current = current;
    }, [currentState, countdown]);

    return {
        currentState,
        setCurrentState,
        currentPrayer,
        setCurrentPrayer,
        countdown,
        setCountdown,
        activeVideoId,
        forceState,
        resetToStandby,
        handleAudioEnd
    };
};
