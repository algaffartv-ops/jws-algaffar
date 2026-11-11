/// <reference types="vitest" />
import 'vitest';
import { toHijri, getFastingInfo, getIslamicEvent, getUpcomingIslamicEvents } from '../hijri';

describe('Hijri Date Utilities', () => {
    describe('toHijri', () => {
        it('should convert Gregorian date to Hijri', () => {
            const date = new Date('2024-01-15');
            const result = toHijri(date);
            expect(result).toHaveProperty('day');
            expect(result).toHaveProperty('month');
            expect(result).toHaveProperty('year');
            expect(result).toHaveProperty('monthName');
        });

        it('should return valid Hijri date structure', () => {
            const date = new Date('2024-06-15');
            const result = toHijri(date);
            expect(result.day).toBeGreaterThan(0);
            expect(result.day).toBeLessThanOrEqual(30);
            expect(result.month).toBeGreaterThan(0);
            expect(result.month).toBeLessThanOrEqual(12);
        });

        it('should apply positive adjustment', () => {
            const date = new Date('2024-01-15');
            const withoutAdjustment = toHijri(date);
            const withAdjustment = toHijri(date, 1);
            expect(withAdjustment.day).toBeGreaterThanOrEqual(withoutAdjustment.day);
        });
    });

    describe('getFastingInfo', () => {
        it('should return Monday fasting for Monday', () => {
            const monday = new Date('2024-01-08');
            const result = getFastingInfo(monday);
            expect(result).not.toBeNull();
            expect(result?.name).toBe('Puasa Sunnah Senin');
            expect(result?.type).toBe('today');
        });

        it('should return Thursday fasting for Thursday', () => {
            const thursday = new Date('2024-01-11');
            const result = getFastingInfo(thursday);
            expect(result).not.toBeNull();
            expect(result?.name).toBe('Puasa Sunnah Kamis');
            expect(result?.type).toBe('today');
        });
    });

    describe('getIslamicEvent', () => {
        it('should return Idul Adha on 10 Dzulhijjah', () => {
            const date = new Date('2024-06-16');
            const result = getIslamicEvent(date);
            expect(result).toBe('Idul Adha');
        });

        it('should return Idul Fitri on 1 Syawal', () => {
            const date = new Date('2024-04-10');
            const result = getIslamicEvent(date);
            expect(result).toBe('Idul Fitri');
        });

        it('should return Maulid Nabi on 12 Rabiul Awal', () => {
            const date = new Date('2024-09-15');
            const result = getIslamicEvent(date);
            expect(result).toBe('Maulid Nabi SAW');
        });
    });

    describe('getUpcomingIslamicEvents', () => {
        it('should return array of upcoming events', () => {
            const date = new Date('2024-01-15');
            const events = getUpcomingIslamicEvents(date);
            expect(Array.isArray(events)).toBe(true);
        });

        it('should return events within 60 days', () => {
            const date = new Date('2024-01-15');
            const events = getUpcomingIslamicEvents(date);
            events.forEach(event => {
                expect(event.daysUntil).toBeGreaterThanOrEqual(0);
                expect(event.daysUntil).toBeLessThanOrEqual(60);
            });
        });

        it('should not include repetitive daily events', () => {
            const date = new Date('2024-01-15');
            const events = getUpcomingIslamicEvents(date);
            events.forEach(event => {
                expect(event.name).not.toContain('Hari ke-');
                expect(event.name).not.toContain('Tasyrik');
            });
        });
    });
});
