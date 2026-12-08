import { describe, it, expect } from 'vitest';
import { processStateMachine } from '../stateMachine';
import { DEFAULT_APP_STATE_SETTINGS } from '../../../types/appState';
import { mergeWithDefaults } from '../../../utils/deepMerge';

describe('JWS State Machine', () => {
    const mockSettings = JSON.parse(JSON.stringify(DEFAULT_APP_STATE_SETTINGS));
    
    const prayerItems = [
        { id: 'fajr', time: new Date('2024-05-20T04:30:00') },
        { id: 'dhuhr', time: new Date('2024-05-20T12:10:00') },
        { id: 'asr', time: new Date('2024-05-20T15:30:00') },
        { id: 'maghrib', time: new Date('2024-05-20T18:00:00') },
        { id: 'isha', time: new Date('2024-05-20T19:15:00') },
    ];

    it('should stay in standby if far from prayer time', () => {
        const ctx: any = {
            now: new Date('2024-05-20T10:00:00'),
            currentState: 'standby',
            settings: mockSettings,
            prayerItems,
            lastTransitionTime: Date.now() - 10000,
            countdown: 0
        };
        const result = processStateMachine(ctx);
        expect(result.shouldTransition).toBe(false);
    });

    it('should transition to tartil when near dhuhr', () => {
        // Dhuhr at 12:10. Tartil starts 20m before (11:50)
        mockSettings.prayerSettings.dhuhr.isTartil = true;
        const ctx: any = {
            now: new Date('2024-05-20T11:55:00'),
            currentState: 'standby',
            settings: mockSettings,
            prayerItems,
            lastTransitionTime: Date.now() - 10000,
            countdown: 0
        };
        const result = processStateMachine(ctx);
        expect(result.shouldTransition).toBe(true);
        expect(result.newState).toBe('tartil');
        expect(result.newPrayer).toBe('dhuhr');
    });

    it('should transition to adzan when time matches', () => {
        mockSettings.prayerSettings.dhuhr.isAdzan = true;
        const ctx: any = {
            now: new Date('2024-05-20T12:10:01'),
            currentState: 'tartil',
            currentPrayer: 'dhuhr',
            settings: mockSettings,
            prayerItems,
            lastTransitionTime: Date.now() - 10000,
            countdown: 0
        };
        const result = processStateMachine(ctx);
        expect(result.shouldTransition).toBe(true);
        expect(result.newState).toBe('adzan');
    });

    it('should transition to doa_adzan after adzan ends when enabled', () => {
        const ctx: any = {
            now: new Date('2024-05-20T12:15:00'),
            currentState: 'adzan',
            currentPrayer: 'dhuhr',
            settings: mockSettings,
            prayerItems,
            lastTransitionTime: Date.now() - 10000,
            countdown: 0 // Adzan finished
        };
        const result = processStateMachine(ctx);
        expect(result.shouldTransition).toBe(true);
        expect(result.newState).toBe('doa_adzan');
        expect(result.newCountdown).toBe(mockSettings.media?.doaAdzanDuration || 45);
    });

    it('should transition from doa_adzan to menunggu_iqomah after doa ends', () => {
        const ctx: any = {
            now: new Date('2024-05-20T12:16:00'),
            currentState: 'doa_adzan',
            currentPrayer: 'dhuhr',
            settings: mockSettings,
            prayerItems,
            lastTransitionTime: Date.now() - 10000,
            countdown: 0 // Doa finished
        };
        const result = processStateMachine(ctx);
        expect(result.shouldTransition).toBe(true);
        expect(result.newState).toBe('menunggu_iqomah');
        expect(result.newCountdown).toBe(mockSettings.prayerSettings.dhuhr.iqomahDuration * 60);
    });

    it('should not re-trigger live transition loop when already in live with matching activeVideoId', () => {
        const liveSettings = JSON.parse(JSON.stringify(DEFAULT_APP_STATE_SETTINGS));
        liveSettings.liveMode.directLive = {
            enabled: true,
            channelType: 'makkah',
            customId: '',
            duration: 30,
            startTime: new Date('2024-05-20T09:55:00').getTime(),
        };

        // First entry from standby -> transitions to live
        const enterResult = processStateMachine({
            now: new Date('2024-05-20T10:00:00'),
            currentState: 'standby',
            currentPrayer: null,
            countdown: 0,
            settings: liveSettings,
            prayerItems,
            prayerContextNextPrayer: null,
            lastTransitionTime: new Date('2024-05-20T09:50:00').getTime(),
            stateEnteredAt: new Date('2024-05-20T09:50:00').getTime(),
        });
        expect(enterResult.shouldTransition).toBe(true);
        expect(enterResult.newState).toBe('live');
        expect(enterResult.videoID).toBe('Cm1v4bteXbI');

        // Subsequent tick while already in live with activeVideoId -> should NOT re-transition
        const stayResult = processStateMachine({
            now: new Date('2024-05-20T10:00:10'),
            currentState: 'live',
            currentPrayer: null,
            countdown: 1490,
            activeVideoId: 'Cm1v4bteXbI',
            settings: liveSettings,
            prayerItems,
            prayerContextNextPrayer: null,
            lastTransitionTime: new Date('2024-05-20T10:00:00').getTime(),
            stateEnteredAt: new Date('2024-05-20T10:00:00').getTime(),
        });
        expect(stayResult.shouldTransition).toBe(false);
    });

    it('should account for doaAdzanDuration in post-sholat scheduled live slots', () => {
        const slotSettings = JSON.parse(JSON.stringify(DEFAULT_APP_STATE_SETTINGS));
        slotSettings.media.doaAdzanEnabled = true;
        slotSettings.media.doaAdzanDuration = 60; // 1 minute
        slotSettings.prayerSettings.asr.adzanDuration = 5;
        slotSettings.prayerSettings.asr.iqomahDuration = 10;
        slotSettings.prayerSettings.asr.sholatDuration = 10;
        slotSettings.liveMode.enabled = true;
        slotSettings.liveMode.slots = [{
            id: 'post-asr',
            enabled: true,
            channelType: 'makkah',
            channelId: 'Cm1v4bteXbI',
            channelName: 'Makkah',
            triggerState: 'sholat',
            targetPrayers: ['asr'],
            startOffset: 0,
            stopOffset: 15,
        }];

        // Asr is 15:30; 5m Adzan + 1m Doa + 10m Iqomah + 10m Sholat = 26m -> finishes at 15:56:00.
        // At 15:55:30 (still inside Pelaksanaan Sholat) -> live slot must NOT start prematurely!
        const beforeEnd = processStateMachine({
            now: new Date('2024-05-20T15:55:30'),
            currentState: 'pelaksanaan_sholat',
            currentPrayer: 'asr',
            countdown: 30,
            settings: slotSettings,
            prayerItems,
            prayerContextNextPrayer: null,
            lastTransitionTime: new Date('2024-05-20T15:46:00').getTime(),
            stateEnteredAt: new Date('2024-05-20T15:46:00').getTime(),
        });
        expect(beforeEnd.newState).not.toBe('live');

        // At 15:56:05 -> live slot starts!
        const afterEnd = processStateMachine({
            now: new Date('2024-05-20T15:56:05'),
            currentState: 'standby',
            currentPrayer: null,
            countdown: 0,
            settings: slotSettings,
            prayerItems,
            prayerContextNextPrayer: null,
            lastTransitionTime: new Date('2024-05-20T15:56:00').getTime(),
            stateEnteredAt: new Date('2024-05-20T15:56:00').getTime(),
        });
        expect(afterEnd.shouldTransition).toBe(true);
        expect(afterEnd.newState).toBe('live');
    });

    it('mergeWithDefaults ignores __proto__, constructor, and prototype keys', () => {
        const malicious = JSON.parse('{"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"polluted":"yes"}},"brand":{"name":"Masjid Aman"}}');
        const merged = mergeWithDefaults(DEFAULT_APP_STATE_SETTINGS, malicious);
        expect(merged.brand.name).toBe('Masjid Aman');
        expect(({} as any).polluted).toBeUndefined();
    });
});
