import { describe, it, expect } from 'vitest';
import { evaluatePrayerSwitchState } from '../SwitchController';
import { SwitchConfig, getMaxRelayPins, normalizeBoardProfile } from '../../types/switchSettings';

describe('evaluatePrayerSwitchState', () => {
    const basePrayerItems = [
        { id: 'fajr', time: new Date('2026-03-11T04:45:00') },
        { id: 'dhuhr', time: new Date('2026-03-11T12:05:00') },
        { id: 'asr', time: new Date('2026-03-11T15:20:00') },
        { id: 'maghrib', time: new Date('2026-03-11T18:10:00') },
        { id: 'isha', time: new Date('2026-03-11T19:20:00') },
    ];

    const empty = { onOffset: null, offOffset: null };

    it('handles same-prayer schedule (e.g., Fajr: 15m before Fajr to 25m after Fajr)', () => {
        const sw: SwitchConfig = {
            id: 'lampu_dalam',
            label: 'LAMPU DALAM',
            pin: 1,
            enabled: true,
            triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: 15, offOffset: 25 },
                dhuhr: empty,
                asr: empty,
                maghrib: empty,
                isha: empty,
            },
        };

        // 04:20 -> before -15m (04:30), should be OFF (false)
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T04:20:00').getTime())
        ).toBe(false);

        // 04:30 -> exact ON trigger, should be ON (true)
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T04:30:00').getTime())
        ).toBe(true);

        // 04:50 -> inside window [04:30, 05:10), should be ON (true)
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T04:50:00').getTime())
        ).toBe(true);

        // 05:10 -> exact OFF trigger (+25m after 04:45), should be OFF (false)
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T05:10:00').getTime())
        ).toBe(false);
    });

    it('handles cross-prayer schedule (e.g., Lampu Dalam: 20m before Maghrib to 30m after Isha)', () => {
        const sw: SwitchConfig = {
            id: 'lampu_dalam',
            label: 'LAMPU DALAM',
            pin: 1,
            enabled: true,
            triggerType: 'prayer',
            schedules: {
                fajr: empty,
                dhuhr: empty,
                asr: empty,
                maghrib: { onOffset: 20, offOffset: null }, // 17:50 ON
                isha: { onOffset: null, offOffset: 30 },    // 19:50 OFF
            },
        };

        // 17:45 -> before 17:50, should be OFF
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T17:45:00').getTime())
        ).toBe(false);

        // 17:50 -> ON at Maghrib - 20m
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T17:50:00').getTime())
        ).toBe(true);

        // 18:35 -> between Maghrib and Isha, should stay ON!
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T18:35:00').getTime())
        ).toBe(true);

        // 19:40 -> after Isha but before Isha + 30m (19:50), should stay ON!
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T19:40:00').getTime())
        ).toBe(true);

        // 19:50 -> OFF at Isha + 30m
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T19:50:00').getTime())
        ).toBe(false);
    });

    it('handles overnight schedule across midnight (e.g., Lampu Luar: 20m before Maghrib to 30m after Fajr)', () => {
        const sw: SwitchConfig = {
            id: 'lampu_luar',
            label: 'LAMPU LUAR',
            pin: 2,
            enabled: true,
            triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: null, offOffset: 30 },    // 05:15 OFF
                dhuhr: empty,
                asr: empty,
                maghrib: { onOffset: 20, offOffset: null }, // 17:50 ON
                isha: empty,
            },
        };

        // 02:00 AM -> after yesterday's Maghrib (17:50) and before today's Fajr+30m (05:15), should be ON!
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T02:00:00').getTime())
        ).toBe(true);

        // 05:14 AM -> still ON just before 05:15
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T05:14:00').getTime())
        ).toBe(true);

        // 05:15 AM -> turns OFF at Fajr + 30m
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T05:15:00').getTime())
        ).toBe(false);

        // 12:00 PM -> daytime, stays OFF
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T12:00:00').getTime())
        ).toBe(false);

        // 23:30 PM -> night time after Maghrib - 20m, stays ON
        expect(
            evaluatePrayerSwitchState(sw, basePrayerItems, new Date('2026-03-11T23:30:00').getTime())
        ).toBe(true);
    });
});

describe('Board Profile helpers', () => {
    it('normalizes board profiles for ESP32 (8ch), Wemos (4ch), and USB HID (2ch)', () => {
        expect(normalizeBoardProfile(undefined)).toBe('esp32');
        expect(normalizeBoardProfile('esp32')).toBe('esp32');
        expect(normalizeBoardProfile('wemos_d1')).toBe('wemos_d1');
        expect(normalizeBoardProfile('wemos')).toBe('wemos_d1');
        expect(normalizeBoardProfile('usb_relay')).toBe('usb_relay');
        expect(normalizeBoardProfile('usb_hid')).toBe('usb_relay');
    });

    it('returns max relay channel count per board profile', () => {
        expect(getMaxRelayPins('esp32')).toBe(8);
        expect(getMaxRelayPins('wemos_d1')).toBe(4);
        expect(getMaxRelayPins('usb_relay')).toBe(2);
    });
});
