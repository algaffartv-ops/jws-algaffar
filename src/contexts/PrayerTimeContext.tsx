import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo, useRef } from 'react';
import { Coordinates, CalculationMethod, PrayerTimes, Madhab } from 'adhan';
import { differenceInSeconds } from 'date-fns';
import {
    PrayerSettings,
    PrayerCorrections,
    DEFAULT_PRAYER_SETTINGS,
    DEFAULT_PRAYER_CORRECTIONS
} from '../types/prayerSettings';
import { loadSettings, saveSettings } from '../utils/storage';

const SETTINGS_KEY = 'prayer-settings';
const CORRECTIONS_KEY = 'prayer-corrections';

// 1. Static Context for data that changes rarely (daily, on next-prayer shift, or on settings update)
interface PrayerTimeDataContextType {
    prayerTimes: PrayerTimes | null;
    prayerItems: Array<{ id: string; name: string; time: Date }>;
    nextPrayer: { name: string; time: Date } | null;
    dateString: string;
    prayerSettings: PrayerSettings;
    prayerCorrections: PrayerCorrections;
    setPrayerSettings: (settings: PrayerSettings) => void;
    setPrayerCorrections: (corrections: PrayerCorrections) => void;
}

// 2. Ticker Context for data that changes every second
interface PrayerTimeTickerContextType {
    now: Date;
    nextPrayer: { name: string; time: Date } | null;
    countdown: string;
}

const PrayerTimeDataContext = createContext<PrayerTimeDataContextType | undefined>(undefined);
const PrayerTimeTickerContext = createContext<PrayerTimeTickerContextType | undefined>(undefined);

// Get calculation method params from string
const getCalculationParams = (method: string, madhab: string) => {
    let params;
    switch (method) {
        case 'MuslimWorldLeague': params = CalculationMethod.MuslimWorldLeague(); break;
        case 'Egyptian': params = CalculationMethod.Egyptian(); break;
        case 'Karachi': params = CalculationMethod.Karachi(); break;
        case 'UmmAlQura': params = CalculationMethod.UmmAlQura(); break;
        case 'Dubai': params = CalculationMethod.Dubai(); break;
        case 'MoonsightingCommittee': params = CalculationMethod.MoonsightingCommittee(); break;
        case 'NorthAmerica': params = CalculationMethod.NorthAmerica(); break;
        case 'Kuwait': params = CalculationMethod.Kuwait(); break;
        case 'Qatar': params = CalculationMethod.Qatar(); break;
        case 'Tehran': params = CalculationMethod.Tehran(); break;
        case 'Turkey': params = CalculationMethod.Turkey(); break;
        default: params = CalculationMethod.Singapore(); break;
    }
    params.madhab = madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
    return params;
};

// Hooks for cleaner access
export const usePrayerTime = () => {
    const data = useContext(PrayerTimeDataContext);
    const ticker = useContext(PrayerTimeTickerContext);
    if (!data || !ticker) {
        throw new Error('usePrayerTime must be used within a PrayerTimeProvider');
    }
    return useMemo(() => ({ ...data, ...ticker }), [data, ticker]);
};

export const usePrayerTimeData = () => {
    const context = useContext(PrayerTimeDataContext);
    if (context === undefined) throw new Error('usePrayerTimeData must be used within Provider');
    return context;
};

const FALLBACK_TICKER: PrayerTimeTickerContextType = {
    now: new Date(),
    nextPrayer: null,
    countdown: ''
};

export const usePrayerTimeTicker = (): PrayerTimeTickerContextType => {
    const context = useContext(PrayerTimeTickerContext);
    if (context === undefined) {
        return FALLBACK_TICKER;
    }
    return context;
};

export const PrayerTimeProvider = ({ children }: { children: ReactNode }) => {
    const [now, setNow] = useState(new Date());
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
    const [nextPrayer, setNextPrayer] = useState<{ name: string; time: Date } | null>(null);
    const [countdown, setCountdown] = useState("");
    const [isLoaded, setIsLoaded] = useState(false);
    
    const [prayerSettings, setPrayerSettingsState] = useState<PrayerSettings>(DEFAULT_PRAYER_SETTINGS);
    const [prayerCorrections, setPrayerCorrectionsState] = useState<PrayerCorrections>(DEFAULT_PRAYER_CORRECTIONS);

    useEffect(() => {
        Promise.all([
            loadSettings<PrayerSettings>(SETTINGS_KEY, DEFAULT_PRAYER_SETTINGS),
            loadSettings<PrayerCorrections>(CORRECTIONS_KEY, DEFAULT_PRAYER_CORRECTIONS)
        ]).then(([savedSettings, savedCorrections]) => {
            setPrayerSettingsState(savedSettings);
            setPrayerCorrectionsState(savedCorrections);
            setIsLoaded(true);
        });
    }, []);

    const setPrayerSettings = useCallback((settings: PrayerSettings) => {
        setPrayerSettingsState(settings);
        saveSettings(SETTINGS_KEY, settings);
    }, []);

    const setPrayerCorrections = useCallback((corrections: PrayerCorrections) => {
        setPrayerCorrectionsState(corrections);
        saveSettings(CORRECTIONS_KEY, corrections);
    }, []);

    const applyOffset = useCallback((time: Date, correction: number, ihtiyati: number): Date => {
        return new Date(time.getTime() + (correction + ihtiyati) * 60 * 1000);
    }, []);

    // 1. Prayer Times (Daily/Settings update)
    const dateString = now.toDateString();
    useEffect(() => {
        if (!isLoaded) return;
        const coords = new Coordinates(prayerSettings.latitude, prayerSettings.longitude);
        const params = getCalculationParams(prayerSettings.calculationMethod, prayerSettings.madhab);
        setPrayerTimes(new PrayerTimes(coords, new Date(), params));
    }, [isLoaded, prayerSettings, dateString]);

    // 2. Precompute obligatory schedule + tomorrow's Fajr once per day/settings change
    const dailySchedule = useMemo(() => {
        if (!prayerTimes) return null;
        const pt = prayerTimes;
        const ps = prayerSettings;
        const pc = prayerCorrections;

        const correctedPrayers = [
            { id: 'fajr', time: applyOffset(pt.fajr, pc.fajr, ps.ihtiyati) },
            { id: 'dhuhr', time: applyOffset(pt.dhuhr, pc.dhuhr, ps.ihtiyati) },
            { id: 'asr', time: applyOffset(pt.asr, pc.asr, ps.ihtiyati) },
            { id: 'maghrib', time: applyOffset(pt.maghrib, pc.maghrib, ps.ihtiyati) },
            { id: 'isha', time: applyOffset(pt.isha, pc.isha, ps.ihtiyati) },
        ];

        const tomorrow = new Date(pt.date);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const prayersTomorrow = new PrayerTimes(
            new Coordinates(ps.latitude, ps.longitude),
            tomorrow,
            getCalculationParams(ps.calculationMethod, ps.madhab)
        );
        const tomorrowFajr = {
            name: 'fajr',
            time: applyOffset(prayersTomorrow.fajr, pc.fajr, ps.ihtiyati)
        };

        return { correctedPrayers, tomorrowFajr };
    }, [prayerTimes, prayerSettings, prayerCorrections, applyOffset]);

    const dailyScheduleRef = useRef(dailySchedule);
    useEffect(() => {
        dailyScheduleRef.current = dailySchedule;
    }, [dailySchedule]);

    // 3. Unified Ticker Effect (Zero object/PrayerTimes allocations per second)
    useEffect(() => {
        const updateTicker = () => {
            const d = new Date();
            setNow(d);

            const schedule = dailyScheduleRef.current;
            if (!schedule) return;

            let foundNext: { name: string; time: Date } | null = null;
            for (const p of schedule.correctedPrayers) {
                if (p.time > d) {
                    foundNext = { name: p.id, time: p.time };
                    break;
                }
            }

            if (!foundNext) {
                foundNext = schedule.tomorrowFajr;
            }

            setNextPrayer(prev =>
                prev?.name === foundNext?.name && prev?.time.getTime() === foundNext?.time.getTime()
                    ? prev
                    : foundNext
            );

            const diff = differenceInSeconds(foundNext.time, d);
            if (diff > 0) {
                const h = Math.floor(diff / 3600);
                const m = Math.floor((diff % 3600) / 60);
                const s = diff % 60;
                const newCountdown = `${h > 0 ? h + ':' : ''}${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
                setCountdown(prev => (prev === newCountdown ? prev : newCountdown));
            } else {
                setCountdown(prev => (prev === '00:00' ? prev : '00:00'));
            }
        };

        updateTicker();
        const timer = setInterval(updateTicker, 1000);
        return () => clearInterval(timer);
    }, [dailySchedule]);

    // 4. Memoized Data
    const prayerItems = useMemo(() => {
        if (!prayerTimes) return [];
        const pt = prayerTimes;
        const pc = prayerCorrections;
        const ps = prayerSettings;
        return [
            { id: 'imsak', name: 'Imsak', time: applyOffset(new Date(pt.fajr.getTime() - 10 * 60 * 1000), pc.fajr, ps.ihtiyati) },
            { id: 'fajr', name: 'Subuh', time: applyOffset(pt.fajr, pc.fajr, ps.ihtiyati) },
            { id: 'sunrise', name: 'Syuruq', time: pt.sunrise },
            { id: 'dhuha', name: 'Dhuha', time: new Date(pt.sunrise.getTime() + 20 * 60 * 1000) },
            { id: 'dhuhr', name: 'Dzuhur', time: applyOffset(pt.dhuhr, pc.dhuhr, ps.ihtiyati) },
            { id: 'asr', name: 'Ashar', time: applyOffset(pt.asr, pc.asr, ps.ihtiyati) },
            { id: 'maghrib', name: 'Maghrib', time: applyOffset(pt.maghrib, pc.maghrib, ps.ihtiyati) },
            { id: 'isha', name: 'Isya', time: applyOffset(pt.isha, pc.isha, ps.ihtiyati) },
        ];
    }, [prayerTimes, prayerCorrections, prayerSettings, applyOffset]);

    const dataValue = useMemo(() => ({
        prayerTimes,
        prayerItems,
        nextPrayer,
        dateString,
        prayerSettings,
        prayerCorrections,
        setPrayerSettings,
        setPrayerCorrections
    }), [prayerTimes, prayerItems, nextPrayer, dateString, prayerSettings, prayerCorrections, setPrayerSettings, setPrayerCorrections]);

    const tickerValue = useMemo(() => ({
        now,
        nextPrayer,
        countdown
    }), [now, nextPrayer, countdown]);

    if (!isLoaded) return null;

    return (
        <PrayerTimeDataContext.Provider value={dataValue}>
            <PrayerTimeTickerContext.Provider value={tickerValue}>
                {children}
            </PrayerTimeTickerContext.Provider>
        </PrayerTimeDataContext.Provider>
    );
};
