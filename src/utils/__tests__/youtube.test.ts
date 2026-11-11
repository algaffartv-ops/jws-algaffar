import { describe, it, expect } from 'vitest';
import { extractYouTubeId, isValidYouTubeId } from '../youtube';

describe('YouTube Utility', () => {
    describe('extractYouTubeId', () => {
        it('extracts ID from standard watch URL', () => {
            expect(extractYouTubeId('https://www.youtube.com/watch?v=Cm1v4bteXbI')).toBe('Cm1v4bteXbI');
        });

        it('extracts ID from live URL', () => {
            expect(extractYouTubeId('https://www.youtube.com/live/9A1S0xAPVIs?feature=share')).toBe('9A1S0xAPVIs');
        });

        it('extracts ID from short youtu.be URL', () => {
            expect(extractYouTubeId('https://youtu.be/Cm1v4bteXbI')).toBe('Cm1v4bteXbI');
        });

        it('extracts ID from embed URL', () => {
            expect(extractYouTubeId('https://www.youtube.com/embed/9A1S0xAPVIs')).toBe('9A1S0xAPVIs');
        });

        it('returns clean raw 11-character ID', () => {
            expect(extractYouTubeId('Cm1v4bteXbI')).toBe('Cm1v4bteXbI');
            expect(extractYouTubeId('  9A1S0xAPVIs  ')).toBe('9A1S0xAPVIs');
        });

        it('handles empty or null input gracefully', () => {
            expect(extractYouTubeId('')).toBe('');
            expect(extractYouTubeId(null)).toBe('');
            expect(extractYouTubeId(undefined)).toBe('');
        });
    });

    describe('isValidYouTubeId', () => {
        it('validates 11-char alphanumeric and symbols', () => {
            expect(isValidYouTubeId('Cm1v4bteXbI')).toBe(true);
            expect(isValidYouTubeId('9A1S0xAPVIs')).toBe(true);
            expect(isValidYouTubeId('a1b2c3d4e5f')).toBe(true);
            expect(isValidYouTubeId('12345')).toBe(false);
            expect(isValidYouTubeId('')).toBe(false);
        });
    });
});
