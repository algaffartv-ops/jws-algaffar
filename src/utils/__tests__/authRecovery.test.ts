import { describe, it, expect } from 'vitest';
import {
    PinLockoutTracker,
    computeRecoveryCode,
    verifyRecoveryCode,
    generateChallengeCode,
} from '../authRecovery';

describe('PinLockoutTracker & OfflinePinRecoveryEngine', () => {
    it('locks out after 5 failed attempts for 60 seconds', () => {
        const tracker = new PinLockoutTracker(5, 60_000);
        const t0 = 1_700_000_000_000;
        for (let i = 0; i < 4; i++) {
            expect(tracker.recordFailure(t0)).toBe(4 - i);
            expect(tracker.isLocked(t0)).toBe(false);
        }
        expect(tracker.recordFailure(t0)).toBe(0);
        expect(tracker.isLocked(t0)).toBe(true);
        expect(tracker.remainingLockoutSeconds(t0)).toBe(60);
        expect(tracker.isLocked(t0 + 61_000)).toBe(false);
    });

    it('computes and verifies 6-digit HMAC-SHA256 recovery codes', async () => {
        const deviceCode = 'ABCD1234';
        const challenge = generateChallengeCode(6);
        const fixedDate = new Date('2026-11-30T10:00:00Z');
        const code = await computeRecoveryCode(deviceCode, challenge, fixedDate);

        expect(code).toMatch(/^\d{6}$/);
        expect(await verifyRecoveryCode(deviceCode, challenge, code, fixedDate)).toBe(true);
        expect(await verifyRecoveryCode(deviceCode, challenge, '000000', fixedDate)).toBe(false);
    });
});
