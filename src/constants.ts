export const prayerLabels: { [key: string]: string } = {
    imsak: 'Imsak',
    fajr: 'Subuh',
    sunrise: 'Syuruq',
    dhuha: 'Dhuha',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya',
};

/**
 * Get prayer label with Friday support
 * On Fridays, "Dzuhur" is replaced with "Jum'at"
 * @param prayerId - Prayer ID (fajr, dhuhr, asr, etc.)
 * @param date - Optional date to check (defaults to current date)
 * @param isFridayEnabled - Optional flag to enable/disable Friday special labeling
 * @returns Prayer label string
 */
export const getPrayerLabelWithFriday = (
    prayerId: string,
    date: Date = new Date(),
    isFridayEnabled: boolean = true
): string => {
    // Check if it's Friday (getDay() returns 5 for Friday)
    const isFridayToday = date.getDay() === 5;

    // If it's Friday and the prayer is Dhuhr, return "Jum'at"
    if (isFridayToday && isFridayEnabled && prayerId === 'dhuhr') {
        return "Jum'at";
    }

    // Otherwise return the normal label
    return prayerLabels[prayerId] || prayerId;
};
