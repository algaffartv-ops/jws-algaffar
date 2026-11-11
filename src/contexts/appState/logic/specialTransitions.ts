import { differenceInSeconds, isAfter, isBefore, setHours, setMinutes } from 'date-fns';
import { AppStateSettings, PrayerId } from '../../../types/appState';
import { getCurrentActivePrayer, getNextObligatoryPrayer } from '../helpers';
import { StateMachineContext, StateMachineResult } from '../stateMachine';

/**
 * Check if now is within any active Info Qurban time slot
 */
export const isInInfoQurbanTime = (now: Date, settings: AppStateSettings): boolean => {
    const { infoQurban } = settings;
    if (!infoQurban?.enabled) return false;

    for (const slot of infoQurban.timeSlots) {
        if (!slot.enabled) continue;
        const startTime = setMinutes(setHours(now, slot.startHour), slot.startMinute);
        const endTime = setMinutes(setHours(now, slot.endHour), slot.endMinute);
        if ((isAfter(now, startTime) || now.getTime() === startTime.getTime()) && isBefore(now, endTime)) {
            return true;
        }
    }
    return false;
};

import { extractYouTubeId } from '../../../utils/youtube';

/**
 * Check if now is within any active Mode Live time window (Direct Live or Scheduled Slots)
 */
export const getLiveModeState = (ctx: StateMachineContext): { state: 'live', countdown: number, videoID: string } | null => {
    const { settings, now, prayerItems } = ctx;
    const { liveMode } = settings;
    if (!liveMode) return null;

    // 1. Direct Live (Manual / On-Demand Live playback) takes precedence
    if (liveMode.directLive?.enabled) {
        let channelId = '';
        if (liveMode.directLive.channelType === 'madinah') {
            channelId = extractYouTubeId(liveMode.presets?.madinahId) || '9A1S0xAPVIs';
        } else if (liveMode.directLive.channelType === 'custom') {
            channelId = extractYouTubeId(liveMode.directLive.customId);
        } else {
            // default: makkah
            channelId = extractYouTubeId(liveMode.presets?.makkahId) || 'Cm1v4bteXbI';
        }

        if (channelId) {
            const durationMinutes = liveMode.directLive.duration || 0;
            if (durationMinutes > 0 && liveMode.directLive.startTime) {
                const elapsedSeconds = Math.floor((now.getTime() - liveMode.directLive.startTime) / 1000);
                const totalSeconds = durationMinutes * 60;
                const remainingSeconds = totalSeconds - elapsedSeconds;

                if (remainingSeconds > 0) {
                    return {
                        state: 'live',
                        countdown: remainingSeconds,
                        videoID: channelId
                    };
                }
                // Duration expired for direct live
                return null;
            } else {
                // Indefinite manual live
                return {
                    state: 'live',
                    countdown: 356400,
                    videoID: channelId
                };
            }
        }
    }

    // 2. Scheduled Multi-Slot Live Mode
    if (!liveMode.enabled || !liveMode.slots || liveMode.slots.length === 0) return null;

    const activePrayer = getCurrentActivePrayer(prayerItems, now, settings);
    let target: { id: PrayerId; time: Date } | null = null;

    if (activePrayer) {
        target = activePrayer;
    } else {
        target = getNextObligatoryPrayer(prayerItems, now);
    }

    if (!target) return null;

    const prayerSettings = settings.prayerSettings[target.id];
    const diffSeconds = differenceInSeconds(now, target.time);

    for (const slot of liveMode.slots) {
        if (!slot.enabled) continue;
        if (slot.targetPrayers && !slot.targetPrayers.includes(target.id)) continue;

        let liveStartSecs = 0;
        let liveStopSecs = 0;

        if (slot.triggerState === 'tartil') {
            const refPoint = -(prayerSettings.tartilDuration * 60);
            liveStartSecs = refPoint - (slot.startOffset * 60);
            liveStopSecs = refPoint - (slot.stopOffset * 60);
        } else {
            const adzanSecs = prayerSettings.adzanDuration * 60;
            const iqomahSecs = prayerSettings.iqomahDuration * 60;
            const sholatSecs = prayerSettings.sholatDuration * 60;
            const refPoint = adzanSecs + iqomahSecs + sholatSecs;
            liveStartSecs = refPoint + (slot.startOffset * 60);
            liveStopSecs = refPoint + (slot.stopOffset * 60);
        }

        if (diffSeconds >= liveStartSecs && diffSeconds < liveStopSecs) {
            // Resolve channel video ID dynamically from presets if Makkah / Madinah
            let resolvedVideoId = '';
            if (slot.channelType === 'madinah' || slot.channelId === '9A1S0xAPVIs') {
                resolvedVideoId = extractYouTubeId(liveMode.presets?.madinahId) || '9A1S0xAPVIs';
            } else if (slot.channelType === 'makkah' || slot.channelId === 'Cm1v4bteXbI') {
                resolvedVideoId = extractYouTubeId(liveMode.presets?.makkahId) || 'Cm1v4bteXbI';
            } else {
                resolvedVideoId = extractYouTubeId(slot.channelId) || extractYouTubeId(liveMode.presets?.makkahId) || 'Cm1v4bteXbI';
            }

            return {
                state: 'live',
                countdown: liveStopSecs - diffSeconds,
                videoID: resolvedVideoId
            };
        }
    }
    return null;
};

/**
 * Handle Special Mode Transitions (Info Qurban, Live)
 */
export const processSpecialTransitions = (ctx: StateMachineContext): StateMachineResult | null => {
    const { now, currentState, settings, countdown } = ctx;

    // 1. Info Qurban
    if (isInInfoQurbanTime(now, settings)) {
        if (currentState === 'standby') return { newState: 'info_qurban', shouldTransition: true };
        if (currentState === 'info_qurban_standby' && countdown <= 0) return { newState: 'info_qurban', shouldTransition: true };
    } else if (currentState === 'info_qurban' || currentState === 'info_qurban_standby') {
        return { newState: 'standby', shouldTransition: true };
    }

    // 2. Mode Live
    const liveResult = getLiveModeState(ctx);
    if (liveResult) {
        if (currentState !== 'live' || settings.activeLiveVideoId !== liveResult.videoID) {
            return {
                newState: 'live',
                newCountdown: liveResult.countdown,
                shouldTransition: true,
                videoID: liveResult.videoID
            };
        }
    } else if (currentState === 'live' && countdown <= 0) {
        return { newState: 'standby', newCountdown: 0, shouldTransition: true, videoID: null };
    }

    return null;
};
