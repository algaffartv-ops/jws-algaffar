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
    isForbidden?: boolean;
    isSunnah?: boolean;
}

export interface DetailedFastingDayStatus {
    isFasting: boolean;
    isForbidden: boolean;
    title: string;
    description: string;
    isSunnah: boolean;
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
 * Check whether a Hijri date is strictly forbidden for fasting (Haram Berpuasa):
 * - 1 Syawal (Hari Raya Idul Fitri)
 * - 10 Dzulhijjah (Hari Raya Idul Adha)
 * - 11, 12, 13 Dzulhijjah (Hari Tasyrik)
 */
export const isForbiddenFastingDay = (hijri: HijriDate): { forbidden: boolean; title?: string; description?: string } => {
    if (hijri.month === 10 && hijri.day === 1) {
        return {
            forbidden: true,
            title: 'Hari Raya Idul Fitri',
            description: 'Diharamkan berpuasa pada 1 Syawal (Hari Raya Idul Fitri).'
        };
    }
    if (hijri.month === 12 && hijri.day === 10) {
        return {
            forbidden: true,
            title: 'Hari Raya Idul Adha',
            description: 'Diharamkan berpuasa pada 10 Dzulhijjah (Hari Raya Idul Adha).'
        };
    }
    if (hijri.month === 12 && [11, 12, 13].includes(hijri.day)) {
        return {
            forbidden: true,
            title: `Hari Tasyrik (${hijri.day} Dzulhijjah)`,
            description: 'Diharamkan berpuasa pada Hari Tasyrik (11, 12, 13 Dzulhijjah).'
        };
    }
    return { forbidden: false };
};

/**
 * Evaluate detailed fasting status (Wajib, Sunnah, or Haram) for a single date.
 * Mirrors HijriCalculator.evaluateSingleDayFasting in alGaffar_tv.
 */
export const evaluateSingleDayFasting = (date: Date, adjustment: number = 0): DetailedFastingDayStatus => {
    const hijri = toHijri(date, adjustment);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, 4 = Thursday

    // 1. Forbidden fasting days (Haram berpuasa) - overrides ALL sunnah fasts including Senin/Kamis
    const forbidden = isForbiddenFastingDay(hijri);
    if (forbidden.forbidden) {
        return {
            isFasting: false,
            isForbidden: true,
            title: forbidden.title || 'Hari Haram Berpuasa',
            description: forbidden.description || 'Diharamkan berpuasa pada hari ini.',
            isSunnah: false
        };
    }

    // 2. Ramadhan Wajib Fasting
    if (hijri.month === 9) {
        return {
            isFasting: true,
            isForbidden: false,
            title: `Puasa Ramadhan (Hari ke-${hijri.day})`,
            description: `Ibadah Puasa Wajib Bulan Suci Ramadhan ${hijri.year} H`,
            isSunnah: false
        };
    }

    // 3. Major Annual Sunnah Fasts
    if (hijri.month === 12 && hijri.day === 9) {
        return {
            isFasting: true,
            isForbidden: false,
            title: 'Puasa Arafah',
            description: '9 Dzulhijjah — Menghapus dosa setahun yang lalu dan yang akan datang',
            isSunnah: true
        };
    }
    if (hijri.month === 12 && hijri.day === 8) {
        return {
            isFasting: true,
            isForbidden: false,
            title: 'Puasa Tarwiyah',
            description: '8 Dzulhijjah — Amalan sunnah menjelang Hari Arafah',
            isSunnah: true
        };
    }
    if (hijri.month === 1 && hijri.day === 9) {
        return {
            isFasting: true,
            isForbidden: false,
            title: "Puasa Tasu'a",
            description: '9 Muharram — Puasa sunnah mengiringi Hari Asyura',
            isSunnah: true
        };
    }
    if (hijri.month === 1 && hijri.day === 10) {
        return {
            isFasting: true,
            isForbidden: false,
            title: 'Puasa Asyura',
            description: '10 Muharram — Menghapus dosa setahun yang telah lalu',
            isSunnah: true
        };
    }

    // 4. Puasa 6 Hari Syawal (2-7 Syawal)
    if (hijri.month === 10 && hijri.day >= 2 && hijri.day <= 7) {
        return {
            isFasting: true,
            isForbidden: false,
            title: 'Puasa 6 Hari Syawal',
            description: `Sunnah Syawal — ${hijri.day} ${hijri.monthName}`,
            isSunnah: true
        };
    }

    // 5. Senin - Kamis & Ayyamul Bidh (13, 14, 15)
    const reasons: string[] = [];
    if (dayOfWeek === 1) reasons.push('Puasa Sunnah Senin');
    else if (dayOfWeek === 4) reasons.push('Puasa Sunnah Kamis');
    if ([13, 14, 15].includes(hijri.day)) reasons.push('Puasa Ayyamul Bidh');

    if (reasons.length > 0) {
        return {
            isFasting: true,
            isForbidden: false,
            title: reasons.join(' & '),
            description: `${hijri.day} ${hijri.monthName} — Sunnah Muakkad`,
            isSunnah: true
        };
    }

    return {
        isFasting: false,
        isForbidden: false,
        title: '',
        description: '',
        isSunnah: false
    };
};

/**
 * Check for Sunnah Fasting (Puasa Sunnah)
 * Returns structured object or null. Strictly blocks Hari Haram Berpuasa.
 */
export const getFastingInfo = (date: Date, adjustment: number = 0): FastingInfo | null => {
    // 1. Check Today
    const todayStatus = evaluateSingleDayFasting(date, adjustment);
    if (todayStatus.isFasting && todayStatus.isSunnah) {
        return {
            name: todayStatus.title,
            type: 'today',
            date,
            description: todayStatus.description,
            isForbidden: false,
            isSunnah: true
        };
    }

    // 2. Check Tomorrow (Besok)
    const tomorrow = new Date(date);
    tomorrow.setDate(date.getDate() + 1);
    const tomorrowStatus = evaluateSingleDayFasting(tomorrow, adjustment);
    if (tomorrowStatus.isFasting && tomorrowStatus.isSunnah) {
        return {
            name: tomorrowStatus.title,
            type: 'tomorrow',
            date: tomorrow,
            description: tomorrowStatus.description,
            isForbidden: false,
            isSunnah: true
        };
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
): Array<{ name: string; date: Date; daysUntil: number; customSubtitle?: string; fontScale?: number }> => {
    const events: Array<{ name: string; date: Date; daysUntil: number; customSubtitle?: string; fontScale?: number }> = [];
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
                        fontScale: ev.fontScale,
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
            fontScale: ev.fontScale,
        });
    }

    return events;
};

export interface RamadhanNightInfo {
    malamKe: number;
    hijriYear: number;
    isRamadhanMonth: boolean;
}

/**
 * Resolve Malam Ramadhan (1-30) automatically from Hijri date.
 * Islamic day advances at Maghrib; if outside Ramadhan, returns fallbackNight.
 */
export const getRamadhanNightFromHijri = (
    date: Date,
    adjustment: number = 0,
    maghribTime?: Date,
    fallbackNight: number = 1
): RamadhanNightInfo => {
    const isPastMaghrib = maghribTime ? date >= maghribTime : date.getHours() >= 18;
    const hj = toHijri(date, adjustment + (isPastMaghrib ? 1 : 0));
    if (hj.month === 9) {
        return {
            malamKe: Math.min(30, Math.max(1, hj.day)),
            hijriYear: hj.year,
            isRamadhanMonth: true,
        };
    }
    return {
        malamKe: Math.min(30, Math.max(1, fallbackNight || 1)),
        hijriYear: hj.year,
        isRamadhanMonth: false,
    };
};

