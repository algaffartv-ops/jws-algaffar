import { describe, it, expect } from 'vitest';
import { processStateMachine } from '../stateMachine';
import { DEFAULT_APP_STATE_SETTINGS } from '../../../types/appState';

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
});
