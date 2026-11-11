/// <reference types="vitest" />
import 'vitest';
import {
    DEFAULT_PRAYER_SETTINGS,
    DEFAULT_PRAYER_CORRECTIONS,
    CALCULATION_METHODS,
    MADHAB_LIST,
    PRAYER_LABELS,
    getPrayerLabel,
} from '../../types/prayerSettings';

describe('Prayer Settings', () => {
    describe('DEFAULT_PRAYER_SETTINGS', () => {
        it('should have valid default coordinates', () => {
            expect(DEFAULT_PRAYER_SETTINGS.latitude).toBe(-4.062860);
            expect(DEFAULT_PRAYER_SETTINGS.longitude).toBe(121.610059);
        });

        it('should have Singapore as default calculation method', () => {
            expect(DEFAULT_PRAYER_SETTINGS.calculationMethod).toBe('Singapore');
        });

        it('should have Shafi as default madhab', () => {
            expect(DEFAULT_PRAYER_SETTINGS.madhab).toBe('Shafi');
        });
    });

    describe('DEFAULT_PRAYER_CORRECTIONS', () => {
        it('should have all prayer corrections set to zero', () => {
            expect(DEFAULT_PRAYER_CORRECTIONS.fajr).toBe(0);
            expect(DEFAULT_PRAYER_CORRECTIONS.dhuhr).toBe(0);
            expect(DEFAULT_PRAYER_CORRECTIONS.asr).toBe(0);
            expect(DEFAULT_PRAYER_CORRECTIONS.maghrib).toBe(0);
            expect(DEFAULT_PRAYER_CORRECTIONS.isha).toBe(0);
        });
    });

    describe('CALCULATION_METHODS', () => {
        it('should have Singapore as first option', () => {
            expect(CALCULATION_METHODS[0].id).toBe('Singapore');
        });

        it('should contain MuslimWorldLeague method', () => {
            const methods = CALCULATION_METHODS.map(m => m.id);
            expect(methods).toContain('MuslimWorldLeague');
        });
    });

    describe('MADHAB_LIST', () => {
        it('should have Shafi as first option', () => {
            expect(MADHAB_LIST[0].id).toBe('Shafi');
        });

        it('should contain Hanafi option', () => {
            const madhabs = MADHAB_LIST.map(m => m.id);
            expect(madhabs).toContain('Hanafi');
        });
    });

    describe('PRAYER_LABELS', () => {
        it('should have labels for all 5 prayers', () => {
            expect(Object.keys(PRAYER_LABELS)).toHaveLength(5);
        });

        it('should have correct label for fajr', () => {
            expect(PRAYER_LABELS.fajr).toBe('Subuh');
        });

        it('should have correct label for dhuhr', () => {
            expect(PRAYER_LABELS.dhuhr).toBe('Dzuhur');
        });
    });

    describe('getPrayerLabel', () => {
        it('should return normal prayer label on non-Friday', () => {
            const monday = new Date('2024-01-01');
            expect(getPrayerLabel('dhuhr', monday)).toBe('Dzuhur');
        });

        it('should return "Jum\'at" for dhuhr on Friday', () => {
            const friday = new Date('2024-01-05');
            expect(getPrayerLabel('dhuhr', friday)).toBe("Jum'at");
        });

        it('should return normal label for other prayers on Friday', () => {
            const friday = new Date('2024-01-05');
            expect(getPrayerLabel('fajr', friday)).toBe('Subuh');
            expect(getPrayerLabel('asr', friday)).toBe('Ashar');
        });
    });
});
