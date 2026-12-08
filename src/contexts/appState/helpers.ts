/**
 * AppState Helper Functions
 * Utility functions for app state management
 */

import { getDay, addDays, startOfDay } from 'date-fns';
import { AppState, AppStateSettings, PrayerId } from '../../types/appState';

/**
 * Get current date string in YYYY-MM-DD format
 */
export const getCurrentDateString = (now: Date): string => {
    return now.toISOString().split('T')[0];
};

/**
 * Find the most appropriate Friday Finance date to display automatically.
 * It returns the most recent existing record that is not in the future.
 * This ensures that if today's record is missing, it shows the previous latest one.
 */
export const findEffectiveJumatKeuanganDate = (records: Record<string, any> | undefined, now: Date): string | null => {
    if (!records) return null;
    const dates = Object.keys(records).sort().reverse(); // Newest first (e.g. 2026-04-10, 2026-04-03)

    // Current date for comparison in Local timezone (YYYY-MM-DD)
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const currentDateStr = `${year}-${month}-${day}`;

    for (const dateStr of dates) {
        // Find the most recent record that is not in the future
        if (dateStr <= currentDateStr) {
            return dateStr;
        }
    }
    return null;
};



/**
 * Check if a Friday Petugas record is within its effective range.
 * A record for a Friday is valid from 6 days before until that Friday.
 * Example: For Friday April 3, it's shown from Saturday March 28 to Friday April 3.
 */
export const isPetugasJumatInEffectiveRange = (reportDateStr: string, now: Date): boolean => {
    try {
        if (!reportDateStr) return false;
        
        const [year, month, day] = reportDateStr.split('-').map(Number);
        const fridayDate = new Date(year, month - 1, day);
        fridayDate.setHours(23, 59, 59, 999);

        const currentContextDate = new Date(now);
        currentContextDate.setHours(0, 0, 0, 0);

        // Start date (Friday - 6 days)
        const startOfEffectiveRange = new Date(fridayDate);
        startOfEffectiveRange.setDate(fridayDate.getDate() - 6);
        startOfEffectiveRange.setHours(0, 0, 0, 0);

        return currentContextDate >= startOfEffectiveRange && currentContextDate <= fridayDate;
    } catch (e) {
        return false;
    }
};

/**
 * Find the most appropriate Friday Petugas date to display automatically.
 * Returns the date string if found in records and in range.
 */
export const findEffectivePetugasJumatDate = (records: Record<string, any> | undefined, now: Date): string | null => {
    if (!records) return null;
    const dates = Object.keys(records).sort();

    for (const dateStr of dates) {
        if (isPetugasJumatInEffectiveRange(dateStr, now)) {
            return dateStr;
        }
    }
    return null;
};


/**
 * Check if current time is in screensaver range
 */
export const isInScreensaverTime = (now: Date, settings: AppStateSettings): boolean => {
    if (!settings.screensaver.enabled) return false;

    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinute;

    // Check schedules
    const schedules = settings.screensaver.schedules || [];
    if (schedules.length > 0) {
        return schedules.some(schedule => {
            if (!schedule.enabled) return false;
            const startTime = schedule.startHour * 60 + schedule.startMinute;
            const endTime = schedule.endHour * 60 + schedule.endMinute;

            // Handle overnight range (e.g., 21:30 - 03:00)
            if (startTime > endTime) {
                return currentTime >= startTime || currentTime < endTime;
            }
            return currentTime >= startTime && currentTime < endTime;
        });
    }

    // Fallback to legacy fields
    const startTime = settings.screensaver.startHour * 60 + settings.screensaver.startMinute;
    const endTime = settings.screensaver.endHour * 60 + settings.screensaver.endMinute;

    if (startTime > endTime) {
        return currentTime >= startTime || currentTime < endTime;
    }
    return currentTime >= startTime && currentTime < endTime;
};

/**
 * Check if today is Friday
 */
export const isFriday = (now: Date): boolean => {
    return getDay(now) === 5; // 5 = Friday (0 = Sunday, 6 = Saturday)
};

/**
 * Get the date of the next Friday (or today if it's Friday)
 */
export const getNextFridayDate = (now: Date): Date => {
    const day = getDay(now);
    if (day === 5) return startOfDay(now);

    // Calculate days until next Friday
    // Sunday (0) -> 5 days
    // Monday (1) -> 4 days
    // Tuesday (2) -> 3 days
    // Wednesday (3) -> 2 days
    // Thursday (4) -> 1 day
    // Friday (5) -> 0 days (handled above)
    // Saturday (6) -> 6 days
    const daysToAdd = (5 - day + 7) % 7;
    return startOfDay(addDays(now, daysToAdd));
};

/**
 * Get the current active prayer (prayer that is in progress or about to start)
 * This checks if we're in the middle of a prayer sequence (tartil -> adzan -> iqomah -> sholat)
 */
export const getCurrentActivePrayer = (
    prayerItems: Array<{ id: string; time: Date }>,
    now: Date,
    settings: AppStateSettings
): { id: PrayerId; time: Date } | null => {
    const prayerIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

    for (const item of prayerItems) {
        if (prayerIds.includes(item.id as PrayerId)) {
            const prayerId = item.id as PrayerId;
            const prayerSettings = settings.prayerSettings[prayerId];
            if (!prayerSettings) continue;

            // Calculate full time window:
            // Start: (tartilDuration + tarhimDuration) minutes BEFORE prayer time
            // We must include tarhimDuration to capture the very beginning of the sequence
            const effectiveTarhimDuration = prayerSettings.isTarhim ? (prayerSettings.tarhimDuration || 5) : 0;
            const totalStartOffset = prayerSettings.tartilDuration + effectiveTarhimDuration;
            
            const windowStart = new Date(item.time.getTime() - totalStartOffset * 60 * 1000);
            const doaSecs = (settings.media?.doaAdzanEnabled ?? true) ? (settings.media?.doaAdzanDuration ?? 45) : 0;
            let windowEndSeconds = (prayerSettings.adzanDuration + prayerSettings.iqomahDuration + prayerSettings.sholatDuration) * 60 + doaSecs;

            // Special handling for Friday Dhuhr
            if (prayerId === 'dhuhr' && isFriday(now) && settings.jumat.enabled) {
                windowEndSeconds = (settings.jumat.waktuJumatDuration +
                    settings.jumat.khutbahDuration +
                    settings.jumat.sholatJumatDuration) * 60;
            } else if (prayerId === 'isha' && settings.ramadhan?.isRamadhan) {
                // Add Tarawih durations to Isha's active window
                windowEndSeconds += ((settings.ramadhan.tarawihDuration || 15) +
                    (settings.ramadhan.ceramahDuration ?? 15) +
                    (settings.ramadhan.sholatTarawihDuration || 45)) * 60;
            }

            const windowEnd = new Date(item.time.getTime() + windowEndSeconds * 1000);

            // If now is within this window, this is the active prayer
            if (now >= windowStart && now <= windowEnd) {
                return { id: prayerId, time: item.time };
            }
        }
    }
    return null;
};

/**
 * Get the next obligatory prayer (fajr, dhuhr, asr, maghrib, isha)
 * Ignorning non-obligatory slots like imsak, syuruq, dhuha
 */
export const getNextObligatoryPrayer = (prayerItems: Array<{ id: string; time: Date }>, now: Date): { id: PrayerId; time: Date } | null => {
    const prayerIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    
    for (const item of prayerItems) {
        if (prayerIds.includes(item.id as PrayerId) && item.time > now) {
            return { id: item.id as PrayerId, time: item.time };
        }
    }
    
    // If we reach here, the next obligatory prayer is Fajr tomorrow
    const tomorrowFajr = prayerItems.find(p => p.id === 'fajr');
    if (tomorrowFajr) {
        const tomorrowTime = new Date(tomorrowFajr.time);
        tomorrowTime.setDate(tomorrowTime.getDate() + 1);
        return { id: 'fajr', time: tomorrowTime };
    }
    
    return null;
};

/**
 * Countdown states that require a timer
 */
export const COUNTDOWN_STATES: AppState[] = [
    'tartil',
    'tarhim',
    'adzan',
    'doa_adzan',
    'menunggu_iqomah',
    'pelaksanaan_sholat',
    'waktu_jumat',
    'khutbah',
    'pelaksanaan_jumat',
    'tarawih',
    'ceramah_tarawih',
    'sholat_tarawih',
    'idul_fitri',
    'sholat_idul_fitri',
    'khutbah_idul_fitri',
    'idul_fitri_standby',
    'idul_adha',
    'sholat_idul_adha',
    'khutbah_idul_adha',
    'idul_adha_standby',
    'info_qurban',
    'standby_slideshow',
    'live',
    'masjid_qr',
    'finance_qr',
    'online_finance'
];

/**
 * Minimum interval between state transitions (ms)
 */
export const MIN_TRANSITION_INTERVAL = 500;
