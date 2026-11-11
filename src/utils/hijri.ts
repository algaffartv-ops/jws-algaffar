/**
 * Hijri Date Utilities using Intl.DateTimeFormat
 */

export interface HijriDate {
    day: number;
    month: number;
    year: number;
    monthName: string;
}

export interface FastingInfo {
    name: string;
    type: 'today' | 'tomorrow';
    date: Date;
    description?: string;
}

import { IslamicEventItem, DEFAULT_ISLAMIC_EVENTS } from '../types/appState';

// Islamic Month Names (Standard)
export const HIJRI_MONTHS = [
    'Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir',
    'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Sya\'ban',
    'Ramadhan', 'Syawal', 'Dzulqa\'dah', 'Dzulhijjah'
];

// Cache the formatter for massive performance improvement when called in tight loops
let formatter: Intl.DateTimeFormat | null = null;
const getFormatter = () => {
    if (!formatter) {
        try {
            formatter = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
                day: 'numeric', month: 'numeric', year: 'numeric'
            });
        } catch {
            // Fallback for extreme cases where Umalqura is unsupported
            formatter = new Intl.DateTimeFormat('en-US', {
                day: 'numeric', month: 'numeric', year: 'numeric'
            });
        }
    }
    return formatter;
};

// Cache Hijri conversions by YYYY-M-D:adjustment to avoid repeated Intl formatToParts calls
const hijriCache = new Map<string, HijriDate>();
const MAX_HIJRI_CACHE_SIZE = 400;

/**
 * Convert Date to Hijri
 */
export const toHijri = (date: Date, adjustment: number = 0): HijriDate => {
    const cacheKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}:${adjustment}`;
    const cached = hijriCache.get(cacheKey);
    if (cached) {
        return cached;
    }

    // Apply adjustment
    const adjustedDate = new Date(date);
    adjustedDate.setDate(date.getDate() + adjustment);

    // Use cached formatter
    const currentFormatter = getFormatter();
    const parts = currentFormatter.formatToParts(adjustedDate);
    let day = parseInt(parts.find(p => p.type === 'day')?.value || '1');
    let month = parseInt(parts.find(p => p.type === 'month')?.value || '1');
    let year = parseInt(parts.find(p => p.type === 'year')?.value || '1446');

    // FALLBACK for WebKitGTK/Old Android WebViews which lack Islamic calendar support
    if (year > 2000) {
        // Kuwati algorithm fallback (acceptable approximation)
        let m = adjustedDate.getMonth() + 1;
        let y = adjustedDate.getFullYear();
        let d = adjustedDate.getDate();

        if (m < 3) {
            y -= 1;
            m += 12;
        }

        let a = Math.floor(y / 100);
        let b = 2 - a + Math.floor(a / 4);
        if (y < 1583) b = 0;
        if (y === 1582 && m > 10) b = -10;
        if (y === 1582 && m === 10 && d > 4 && d < 15) b = 0;

        let jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;
        let bjd = jd - 1948440 + 10632;
        let n = Math.floor((bjd - 1) / 10631);
        bjd = bjd - 10631 * n + 354;
        let j = (Math.floor((10985 - bjd) / 5316)) * (Math.floor((50 * bjd) / 17719)) + (Math.floor(bjd / 5670)) * (Math.floor((43 * bjd) / 15238));
        bjd = bjd - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) - (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
        m = Math.floor((24 * bjd) / 709);
        d = bjd - Math.floor((709 * m) / 24);
        y = 30 * n + j - 30;

        day = d;
        month = m;
        year = y;
    }

    const result: HijriDate = {
        day,
        month, // 1-12
        year,
        monthName: HIJRI_MONTHS[month - 1]
    };

    if (hijriCache.size >= MAX_HIJRI_CACHE_SIZE) {
        hijriCache.clear();
    }
    hijriCache.set(cacheKey, result);

    return result;
};

/**
 * Check for Sunnah Fasting (Puasa Sunnah)
 * Returns structured object or null
 */
export const getFastingInfo = (date: Date, adjustment: number = 0): FastingInfo | null => {
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ...
    const hijri = toHijri(date, adjustment);

    // 1. Check Today
    // Puasa Senin & Kamis
    if (dayOfWeek === 1) return { name: "Puasa Sunnah Senin", type: 'today', date: date, description: "Sunnah Muakkad" };
    if (dayOfWeek === 4) return { name: "Puasa Sunnah Kamis", type: 'today', date: date, description: "Sunnah Muakkad" };

    // Ayyamul Bidh (13, 14, 15)
    // Kecuali hari Tasyrik (11,12,13 Dzulhijjah) -> Haram Puasa
    if (hijri.month === 12 && [11, 12, 13].includes(hijri.day)) {
        // Haram puasa, return null strictly
    } else if ([13, 14, 15].includes(hijri.day)) {
        return {
            name: `Puasa Ayyamul Bidh`,
            type: 'today',
            date: date,
            description: `${hijri.day} ${hijri.monthName}`
        };
    }

    // Puasa 6 Hari Syawal (2-7 Syawal)
    if (hijri.month === 10 && hijri.day >= 2 && hijri.day <= 7) {
        return {
            name: "Puasa 6 Hari Syawal",
            type: 'today',
            date: date,
            description: "Sunnah Syawal"
        };
    }

    // 2. Check Tomorrow (Besok)
    const tomorrow = new Date(date);
    tomorrow.setDate(date.getDate() + 1);
    const hijriTomorrow = toHijri(tomorrow, adjustment);
    const tomorrowDay = tomorrow.getDay();

    // Check Tasyrik for tomorrow first (if tomorrow is Tasyrik, don't recommend fasting)
    const isTomorrowTasyrik = hijriTomorrow.month === 12 && [11, 12, 13].includes(hijriTomorrow.day);

    if (!isTomorrowTasyrik) {
        // Check Puasa 6 Hari Syawal for Tomorrow
        if (hijriTomorrow.month === 10 && hijriTomorrow.day >= 2 && hijriTomorrow.day <= 7) {
            return {
                name: "Puasa 6 Hari Syawal",
                type: 'tomorrow',
                date: tomorrow,
                description: "Sunnah Syawal"
            };
        }

        if ([13, 14, 15].includes(hijriTomorrow.day)) {
            return {
                name: `Puasa Ayyamul Bidh`,
                type: 'tomorrow', // Will be displayed as "Besok"
                date: tomorrow,
                description: `${hijriTomorrow.day} ${hijriTomorrow.monthName}`
            };
        }

        if (tomorrowDay === 1) return { name: "Puasa Sunnah Senin", type: 'tomorrow', date: tomorrow, description: "Sunnah Muakkad" };
        if (tomorrowDay === 4) return { name: "Puasa Sunnah Kamis", type: 'tomorrow', date: tomorrow, description: "Sunnah Muakkad" };
    }

    return null;
};

/**
 * Get Islamic Holiday / Important Event for a specific date using configurable event list
 */
export const getIslamicEvent = (
    date: Date,
    adjustment: number = 0,
    customEvents: IslamicEventItem[] = DEFAULT_ISLAMIC_EVENTS
): string | null => {
    const hijri = toHijri(date, adjustment);
    const { day, month } = hijri;

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;

    for (const ev of customEvents) {
        if (!ev.enabled) continue;
        if (ev.type === 'hijri' && ev.hijriMonth === month && ev.hijriDay === day) {
            return ev.name;
        }
        if (ev.type === 'gregorian' && ev.gregorianDate === dateStr) {
            return ev.name;
        }
    }

    if (month === 9) return `Ramadhan Hari ke-${day}`;
    if (month === 10 && day === 2) return "Idul Fitri Hari ke-2";
    if (month === 12 && [11, 12, 13].includes(day)) return "Hari Tasyrik";

    return null;
};

/**
 * Get Upcoming Islamic Events (within next lookaheadDays)
 * Supports configurable Hijri, Gregorian, and Custom text Islamic agendas.
 */
export const getUpcomingIslamicEvents = (
    date: Date,
    adjustment: number = 0,
    customEvents: IslamicEventItem[] = DEFAULT_ISLAMIC_EVENTS,
    lookaheadDays: number = 60
): Array<{ name: string; date: Date; daysUntil: number; customSubtitle?: string }> => {
    const events: Array<{ name: string; date: Date; daysUntil: number; customSubtitle?: string }> = [];
    const maxDays = Math.max(1, lookaheadDays);
    const activeEvents = customEvents || DEFAULT_ISLAMIC_EVENTS;

    // 1. Check date-based events (Hijri & Gregorian) across 0..maxDays
    for (let i = 0; i <= maxDays; i++) {
        const checkDate = new Date(date);
        checkDate.setDate(date.getDate() + i);

        const hijri = toHijri(checkDate, adjustment);
        const yyyy = checkDate.getFullYear();
        const mm = String(checkDate.getMonth() + 1).padStart(2, '0');
        const dd = String(checkDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        for (const ev of activeEvents) {
            if (!ev.enabled || !ev.name.trim()) continue;

            const isHijriMatch = ev.type === 'hijri' && ev.hijriMonth === hijri.month && ev.hijriDay === hijri.day;
            const isGregorianMatch = ev.type === 'gregorian' && ev.gregorianDate === dateStr;

            if (isHijriMatch || isGregorianMatch) {
                if (!events.some(e => e.name === ev.name)) {
                    events.push({
                        name: ev.name,
                        date: checkDate,
                        daysUntil: i,
                    });
                }
            }
        }
    }

    // 2. Append custom text-based Islamic agendas (always shown when enabled)
    for (const ev of activeEvents) {
        if (!ev.enabled || ev.type !== 'custom' || !ev.name.trim()) continue;
        events.push({
            name: ev.name,
            date: new Date(date),
            daysUntil: -1,
            customSubtitle: ev.customSubtitle || 'Agenda Masjid',
        });
    }

    return events;
};
