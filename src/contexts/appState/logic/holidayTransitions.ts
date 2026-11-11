import { differenceInSeconds, isAfter, isBefore, setHours, setMinutes } from 'date-fns';
import { AppState, AppStateSettings } from '../../../types/appState';
import { StateMachineContext, StateMachineResult } from '../stateMachine';

/**
 * Get active Idul Fitri slot key (date+slotId) if now is within active slot
 */
export const getActiveIdulFitriSlotKey = (now: Date, settings: AppStateSettings): string | null => {
    const { idulFitri } = settings;
    if (!idulFitri?.enabled) return null;
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    for (const slot of idulFitri.timeSlots) {
        if (!slot.enabled) continue;
        const startTime = setMinutes(setHours(now, slot.startHour), slot.startMinute);
        const endTime = setMinutes(setHours(now, slot.endHour), slot.endMinute);
        if ((isAfter(now, startTime) || now.getTime() === startTime.getTime()) && isBefore(now, endTime)) {
            return `${dateKey}-${slot.id}`;
        }
    }
    return null;
};

/**
 * Check if we just finished an Idul Fitri slot and should be in Sholat/Khutbah
 */
export const getPostIdulFitriSequence = (now: Date, settings: AppStateSettings) => {
    const { idulFitri } = settings;
    if (!idulFitri?.enabled) return null;

    for (const slot of idulFitri.timeSlots) {
        if (!slot.enabled) continue;
        const endTime = setMinutes(setHours(now, slot.endHour), slot.endMinute);
        if (isAfter(now, endTime) || now.getTime() === endTime.getTime()) {
            const secondsSinceEnd = differenceInSeconds(now, endTime);
            const sholatSecs = idulFitri.sholatIdulFitriDuration * 60;
            const khutbahSecs = idulFitri.khutbahIdulFitriDuration * 60;

            if (secondsSinceEnd < sholatSecs) {
                return { state: 'sholat_idul_fitri' as AppState, countdown: sholatSecs - secondsSinceEnd };
            } else if (secondsSinceEnd < (sholatSecs + khutbahSecs)) {
                return { state: 'khutbah_idul_fitri' as AppState, countdown: (sholatSecs + khutbahSecs) - secondsSinceEnd };
            }
        }
    }
    return null;
};

/**
 * Get active Idul Adha slot key (date+slotId) if now is within active slot
 */
export const getActiveIdulAdhaSlotKey = (now: Date, settings: AppStateSettings): string | null => {
    const { idulAdha } = settings;
    if (!idulAdha?.enabled) return null;
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    for (const slot of idulAdha.timeSlots) {
        if (!slot.enabled) continue;
        const startTime = setMinutes(setHours(now, slot.startHour), slot.startMinute);
        const endTime = setMinutes(setHours(now, slot.endHour), slot.endMinute);
        if ((isAfter(now, startTime) || now.getTime() === startTime.getTime()) && isBefore(now, endTime)) {
            return `${dateKey}-${slot.id}`;
        }
    }
    return null;
};

/**
 * Check if we just finished an Idul Adha slot and should be in Sholat/Khutbah
 */
export const getPostIdulAdhaSequence = (now: Date, settings: AppStateSettings) => {
    const { idulAdha } = settings;
    if (!idulAdha?.enabled) return null;

    for (const slot of idulAdha.timeSlots) {
        if (!slot.enabled) continue;
        const endTime = setMinutes(setHours(now, slot.endHour), slot.endMinute);
        if (isAfter(now, endTime) || now.getTime() === endTime.getTime()) {
            const secondsSinceEnd = differenceInSeconds(now, endTime);
            const sholatSecs = idulAdha.sholatIdulAdhaDuration * 60;
            const khutbahSecs = idulAdha.khutbahIdulAdhaDuration * 60;

            if (secondsSinceEnd < sholatSecs) {
                return { state: 'sholat_idul_adha' as AppState, countdown: sholatSecs - secondsSinceEnd };
            } else if (secondsSinceEnd < (sholatSecs + khutbahSecs)) {
                return { state: 'khutbah_idul_adha' as AppState, countdown: (sholatSecs + khutbahSecs) - secondsSinceEnd };
            }
        }
    }
    return null;
};

/**
 * Handle Idul Fitri Transitions
 */
export const processHolidayTransitions = (ctx: StateMachineContext): StateMachineResult | null => {
    const { now, currentState, settings, countdown, completedIdulFitriSlotKey, completedIdulAdhaSlotKey } = ctx;

    // 1. Idul Adha
    const activeIdulAdhaSlotKey = getActiveIdulAdhaSlotKey(now, settings);
    const postIdulAdha = getPostIdulAdhaSequence(now, settings);

    if (activeIdulAdhaSlotKey) {
        if ((currentState === 'standby' || currentState === 'info_qurban' || currentState === 'info_qurban_standby')
            && completedIdulAdhaSlotKey !== activeIdulAdhaSlotKey) {
            return { newState: 'idul_adha', shouldTransition: true };
        }
        if (currentState === 'idul_adha_standby' && countdown <= 0) {
            return { newState: 'idul_adha', shouldTransition: true };
        }
    } else if (postIdulAdha) {
        if (currentState !== postIdulAdha.state) {
            return {
                newState: postIdulAdha.state,
                newCountdown: postIdulAdha.countdown,
                shouldTransition: true
            };
        }
    }

    // 2. Idul Fitri
    const activeIdulFitriSlotKey = getActiveIdulFitriSlotKey(now, settings);
    const postIdulFitri = getPostIdulFitriSequence(now, settings);

    if (activeIdulFitriSlotKey) {
        if ((currentState === 'standby' || currentState === 'info_qurban' || currentState === 'info_qurban_standby')
            && completedIdulFitriSlotKey !== activeIdulFitriSlotKey) {
            return { newState: 'idul_fitri', shouldTransition: true };
        }
        if (currentState === 'idul_fitri_standby' && countdown <= 0) {
            return { newState: 'idul_fitri', shouldTransition: true };
        }
    } else if (postIdulFitri) {
        if (currentState !== postIdulFitri.state) {
            return {
                newState: postIdulFitri.state,
                newCountdown: postIdulFitri.countdown,
                shouldTransition: true
            };
        }
    }

    return null;
};
