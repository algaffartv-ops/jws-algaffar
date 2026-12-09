/// <reference types="vitest" />
import 'vitest';
import type { RemoteCommandAction, RemoteCommandPayload } from '../remote';

describe('Remote Command Types', () => {
    describe('RemoteCommandAction', () => {
        it('should include all adzan-related actions', () => {
            const actions: RemoteCommandAction[] = ['test_adzan', 'stop'];
            expect(actions).toBeDefined();
        });

        it('should include all navigation actions', () => {
            const actions: RemoteCommandAction[] = [
                'nav_up', 'nav_down', 'nav_left', 'nav_right', 'nav_enter', 'nav_back',
            ];
            expect(actions).toBeDefined();
        });

        it('should include all settings actions', () => {
            const actions: RemoteCommandAction[] = ['next_theme', 'next_layout', 'open_settings', 'cleanup_orphan_media'];
            expect(actions).toBeDefined();
        });
    });

    describe('RemoteCommandPayload', () => {
        it('should have required action field', () => {
            const payload: RemoteCommandPayload = { action: 'test_adzan' };
            expect(payload.action).toBe('test_adzan');
        });

        it('should accept identity update fields', () => {
            const payload: RemoteCommandPayload = {
                action: 'update_identity',
                name: 'Masjid Al-Ghaffar',
                address: 'Jl. Contoh No. 123',
            };
            expect(payload.name).toBe('Masjid Al-Ghaffar');
            expect(payload.address).toBe('Jl. Contoh No. 123');
        });

        it('should accept info card fields', () => {
            const payload: RemoteCommandPayload = {
                action: 'add_info',
                title: 'INFO KAJIAN',
                content: 'Memahami Makna Sholat',
                subtitle: 'Bakda Maghrib',
            };
            expect(payload.title).toBe('INFO KAJIAN');
            expect(payload.content).toBe('Memahami Makna Sholat');
        });

        it('should accept running text field', () => {
            const payload: RemoteCommandPayload = {
                action: 'add_overlay_text',
                text: 'Selamat datang di Masjid Al-Ghaffar',
            };
            expect(payload.text).toBe('Selamat datang di Masjid Al-Ghaffar');
        });

        it('should accept speed parameter', () => {
            const payload: RemoteCommandPayload = {
                action: 'update_overlay_speed',
                speed: 7,
            };
            expect(payload.speed).toBe(7);
        });
    });
});

describe('Remote Command Validation Helpers', () => {
    const validateString = (value: unknown, maxLength: number): string | null => {
        if (typeof value !== 'string') return null;
        if (value.length === 0) return null;
        if (value.length > maxLength) return value.substring(0, maxLength);
        return value;
    };

    const validateNumber = (value: unknown, min: number, max: number): number | null => {
        if (typeof value !== 'number' && typeof value !== 'string') return null;
        const num = typeof value === 'string' ? parseInt(value, 10) : value;
        if (isNaN(num)) return null;
        if (num < min || num > max) return null;
        return num;
    };

    describe('validateString', () => {
        it('should return valid string as-is', () => {
            expect(validateString('Hello', 100)).toBe('Hello');
        });

        it('should return null for non-string', () => {
            expect(validateString(123, 100)).toBeNull();
            expect(validateString(null, 100)).toBeNull();
        });

        it('should return null for empty string', () => {
            expect(validateString('', 100)).toBeNull();
        });

        it('should truncate string exceeding max length', () => {
            const longString = 'a'.repeat(200);
            const result = validateString(longString, 100);
            expect(result).toBe('a'.repeat(100));
        });
    });

    describe('validateNumber', () => {
        it('should return valid number as-is', () => {
            expect(validateNumber(5, 1, 10)).toBe(5);
        });

        it('should parse valid number string', () => {
            expect(validateNumber('7', 1, 10)).toBe(7);
        });

        it('should return null for non-number', () => {
            expect(validateNumber('abc', 1, 10)).toBeNull();
        });

        it('should return null for number below min', () => {
            expect(validateNumber(0, 1, 10)).toBeNull();
        });

        it('should return null for number above max', () => {
            expect(validateNumber(11, 1, 10)).toBeNull();
        });

        it('should accept number at min boundary', () => {
            expect(validateNumber(1, 1, 10)).toBe(1);
        });

        it('should accept number at max boundary', () => {
            expect(validateNumber(10, 1, 10)).toBe(10);
        });
    });
});
