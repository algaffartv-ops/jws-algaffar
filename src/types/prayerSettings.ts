export interface PrayerSettings {
    latitude: number;
    longitude: number;
    calculationMethod: string;
    madhab: string;
    timezone: string;
    ihtiyati: number; // Global ihtiyati offset for all 5 prayers (-5 to +5)
    hijriAdjustment: number; // Days to adjust Hijri date (-3 to +3)
}

// Per-prayer correction offsets (-10 to +10)
export interface PrayerCorrections {
    fajr: number;    // Subuh
    dhuhr: number;   // Dzuhur
    asr: number;     // Ashar
    maghrib: number; // Maghrib
    isha: number;    // Isya
}

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
    latitude: -4.062860,
    longitude: 121.610059,
    calculationMethod: 'Singapore',
    madhab: 'Shafi',
    timezone: 'Asia/Makassar',
    ihtiyati: 0,
    hijriAdjustment: 0,
};

export const DEFAULT_PRAYER_CORRECTIONS: PrayerCorrections = {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
};

export const CALCULATION_METHODS = [
    { id: 'Singapore', label: 'Kemenag RI / MABIMS (Indonesia, Singapura, Malaysia)' },
    { id: 'MuslimWorldLeague', label: 'Muslim World League' },
    { id: 'Egyptian', label: 'Egyptian General Authority' },
    { id: 'Karachi', label: 'University of Islamic Sciences, Karachi' },
    { id: 'UmmAlQura', label: 'Umm al-Qura University, Makkah' },
    { id: 'Dubai', label: 'Dubai' },
    { id: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
    { id: 'NorthAmerica', label: 'ISNA (North America)' },
    { id: 'Kuwait', label: 'Kuwait' },
    { id: 'Qatar', label: 'Qatar' },
    { id: 'Tehran', label: 'Tehran' },
    { id: 'Turkey', label: 'Turkey' },
];

export const MADHAB_LIST = [
    { id: 'Shafi', label: "Syafi'i / Maliki / Hambali" },
    { id: 'Hanafi', label: 'Hanafi' },
];

export const TIMEZONE_LIST = [
    { id: 'Asia/Jakarta', label: 'WIB (Jakarta, Sumatera, Jawa Barat)' },
    { id: 'Asia/Makassar', label: 'WITA (Makassar, Bali, Kalimantan)' },
    { id: 'Asia/Jayapura', label: 'WIT (Jayapura, Papua)' },
    { id: 'Asia/Singapore', label: 'Singapore' },
    { id: 'Asia/Kuala_Lumpur', label: 'Malaysia' },
];

// Prayer labels for correction form
export const PRAYER_LABELS: Record<keyof PrayerCorrections, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya',
};

/**
 * Get prayer label with Friday support
 * On Fridays, "Dzuhur" is replaced with "Jum'at"
 * @param prayerId - Prayer ID (fajr, dhuhr, asr, maghrib, isha)
 * @param date - Optional date to check (defaults to current date)
 * @param isFridayEnabled - Optional flag to enable/disable Friday special labeling
 * @returns Prayer label string
 */
export const getPrayerLabel = (
    prayerId: keyof PrayerCorrections | string,
    date: Date = new Date(),
    isFridayEnabled: boolean = true
): string => {
    // Check if it's Friday (getDay() returns 5 for Friday)
    const isFridayToday = date.getDay() === 5;

    // If it's Friday, the mode is enabled, and the prayer is Dhuhr, return "Jum'at"
    if (isFridayToday && isFridayEnabled && prayerId === 'dhuhr') {
        return "Jum'at";
    }

    // Otherwise return the normal label
    return PRAYER_LABELS[prayerId as keyof PrayerCorrections] || prayerId;
};
