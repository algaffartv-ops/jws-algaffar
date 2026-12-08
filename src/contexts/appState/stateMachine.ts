import { AppState, AppStateSettings, PrayerId } from '../../types/appState';
import { getCurrentActivePrayer, getNextObligatoryPrayer, MIN_TRANSITION_INTERVAL, COUNTDOWN_STATES } from './helpers';
import { processHolidayTransitions } from './logic/holidayTransitions';
import { processSpecialTransitions } from './logic/specialTransitions';
import { processCoreTransitions } from './logic/coreTransitions';

export interface StateMachineContext {
    now: Date;
    currentState: AppState;
    currentPrayer: PrayerId | null;
    countdown: number;
    settings: AppStateSettings;
    prayerItems: Array<{ id: string; time: Date }>;
    prayerContextNextPrayer: { name: string; time: Date } | null;
    lastTransitionTime: number;
    stateEnteredAt: number;
    tarhimDurationOverride?: number | null;
    adzanFileDuration?: number | null;
    activeVideoId?: string | null;
    completedIdulFitriSlotKey?: string | null;
    completedIdulAdhaSlotKey?: string | null;
}

export interface StateMachineResult {
    newState?: AppState;
    newPrayer?: PrayerId | null;
    newCountdown?: number;
    shouldTransition: boolean;
    videoID?: string | null;
    cctvScheduleId?: string | null;
}

/**
 * Process state machine transitions
 */
export const processStateMachine = (ctx: StateMachineContext): StateMachineResult => {
    const {
        now, currentState, settings, prayerItems,
        lastTransitionTime, countdown
    } = ctx;

    // 0. Prevent rapid state changes (deterministic via ctx.now, compatible with wall-clock mocks)
    const nowMs = now.getTime();
    const refClockMs = lastTransitionTime > nowMs ? Date.now() : nowMs;
    if (lastTransitionTime > 0 && refClockMs - lastTransitionTime < MIN_TRANSITION_INTERVAL) {
        return { shouldTransition: false };
    }

    // 1. Holiday Transitions (Idul Fitri, Idul Adha) - Highest priority
    const holidayResult = processHolidayTransitions(ctx);
    if (holidayResult?.shouldTransition) return holidayResult;

    // 2. Special Transitions (Info Qurban, Live, CCTV)
    const specialResult = processSpecialTransitions(ctx);
    if (specialResult?.shouldTransition) return specialResult;

    // 3. Core Transitions (Screensaver, Standby, Prayer Sequence)
    // Determine target prayer
    const activePrayer = getCurrentActivePrayer(prayerItems, now, settings);
    let targetPrayer: { id: PrayerId; time: Date } | null = null;

    if (activePrayer) {
        targetPrayer = activePrayer;
    } else {
        // Find the actual next obligatory prayer (skipping imsak, syuruq, dhuha)
        targetPrayer = getNextObligatoryPrayer(prayerItems, now);
    }

    const coreResult = processCoreTransitions(ctx, targetPrayer);
    if (coreResult?.shouldTransition) return coreResult;

    // 4. Manual/State-specific overrides and final defaults
    if (countdown <= 0 && COUNTDOWN_STATES.includes(currentState)) {
        // Handle transitions for any countdown state that reached 0 but wasn't handled in core
        switch (currentState) {
            case 'tarawih': {
                const ceramahDur = settings.ramadhan.ceramahDuration ?? 15;
                if (ceramahDur > 0) {
                    return {
                        newState: 'ceramah_tarawih',
                        newCountdown: ceramahDur * 60,
                        shouldTransition: true
                    };
                }
                return {
                    newState: 'sholat_tarawih',
                    newCountdown: (settings.ramadhan.sholatTarawihDuration || 45) * 60,
                    shouldTransition: true
                };
            }
            case 'ceramah_tarawih':
                return {
                    newState: 'sholat_tarawih',
                    newCountdown: (settings.ramadhan.sholatTarawihDuration || 45) * 60,
                    shouldTransition: true
                };
            case 'sholat_idul_fitri':
                return {
                    newState: 'khutbah_idul_fitri',
                    newCountdown: settings.idulFitri.khutbahIdulFitriDuration * 60,
                    shouldTransition: true
                };
            case 'khutbah_idul_fitri':
                return { newState: 'idul_fitri_standby', newCountdown: settings.standbySlideshow.durationMain, shouldTransition: true };
            case 'sholat_idul_adha':
                return {
                    newState: 'khutbah_idul_adha',
                    newCountdown: settings.idulAdha.khutbahIdulAdhaDuration * 60,
                    shouldTransition: true
                };
            case 'khutbah_idul_adha':
                return { newState: 'idul_adha_standby', newCountdown: settings.standbySlideshow.durationMain, shouldTransition: true };
            case 'online_finance':
            case 'finance_qr':
            case 'masjid_qr':
            case 'live':
                return { newState: 'standby', newCountdown: 0, shouldTransition: true };
        }
    }

    return { shouldTransition: false };
};

// Re-export utility helpers that might be used by hooks
export { getActiveIdulFitriSlotKey } from './logic/holidayTransitions';
export { getActiveIdulAdhaSlotKey } from './logic/holidayTransitions';
