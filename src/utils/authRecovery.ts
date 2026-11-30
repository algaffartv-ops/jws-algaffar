/**
 * PIN Lockout & Offline Challenge-Response PIN Recovery Engine.
 * 100% compatible with AuthManager.kt (alGaffar_tv) and tools/pin_recovery_generator.html.
 */

export const MASTER_RECOVERY_SECRET = 'ALGAFFAR-TV-RECOVERY-V1-9F4C2E8A71B0';
const CHALLENGE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEVICE_CODE_STORAGE_KEY = 'jws_desktop_device_code';

export class PinLockoutTracker {
    readonly maxFailedAttempts: number;
    readonly lockoutDurationMs: number;
    private failedAttempts: number = 0;
    private lockedUntilMs: number = 0;

    constructor(maxFailedAttempts: number = 5, lockoutDurationMs: number = 60_000) {
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockoutDurationMs = lockoutDurationMs;
    }

    remainingLockoutSeconds(nowMs: number = Date.now()): number {
        if (this.lockedUntilMs <= nowMs) {
            if (this.lockedUntilMs !== 0) {
                this.lockedUntilMs = 0;
                this.failedAttempts = 0;
            }
            return 0;
        }
        return Math.ceil((this.lockedUntilMs - nowMs) / 1000);
    }

    isLocked(nowMs: number = Date.now()): boolean {
        return this.remainingLockoutSeconds(nowMs) > 0;
    }

    recordFailure(nowMs: number = Date.now()): number {
        if (this.lockedUntilMs > nowMs) return 0;
        this.failedAttempts += 1;
        if (this.failedAttempts >= this.maxFailedAttempts) {
            this.lockedUntilMs = nowMs + this.lockoutDurationMs;
            return 0;
        }
        return Math.max(0, this.maxFailedAttempts - this.failedAttempts);
    }

    recordSuccess(): void {
        this.failedAttempts = 0;
        this.lockedUntilMs = 0;
    }

    currentFailedAttempts(): number {
        return this.failedAttempts;
    }
}

export function getOrCreateDeviceCode(): string {
    try {
        const existing = localStorage.getItem(DEVICE_CODE_STORAGE_KEY);
        if (existing && existing.length === 8) return existing;
    } catch {
        // ignore
    }
    const generated = generateChallengeCode(8);
    try {
        localStorage.setItem(DEVICE_CODE_STORAGE_KEY, generated);
    } catch {
        // ignore
    }
    return generated;
}

export function generateChallengeCode(length: number = 6): string {
    const bytes = new Uint8Array(length);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < length; i++) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }
    let out = '';
    for (let i = 0; i < length; i++) {
        out += CHALLENGE_ALPHABET[bytes[i] % CHALLENGE_ALPHABET.length];
    }
    return out;
}

function formatIsoLocalDate(date: Date = new Date()): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export async function computeRecoveryCode(
    deviceCode: string,
    challengeCode: string,
    date: Date = new Date(),
    secret: string = MASTER_RECOVERY_SECRET
): Promise<string> {
    const canonicalPayload = `${deviceCode.trim().toUpperCase()}|${challengeCode.trim().toUpperCase()}|${formatIsoLocalDate(date)}`;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(canonicalPayload));
    const digest = new Uint8Array(sigBuffer);
    const value =
        ((digest[0] & 0x7f) << 24) |
        ((digest[1] & 0xff) << 16) |
        ((digest[2] & 0xff) << 8) |
        (digest[3] & 0xff);
    return String(value % 1_000_000).padStart(6, '0');
}

export async function verifyRecoveryCode(
    deviceCode: string,
    challengeCode: string,
    inputCode: string,
    date: Date = new Date(),
    secret: string = MASTER_RECOVERY_SECRET
): Promise<boolean> {
    const cleaned = inputCode.trim();
    if (!/^\d{6}$/.test(cleaned)) return false;

    // Allow today and yesterday (for timezone / midnight boundary tolerance)
    const expectedToday = await computeRecoveryCode(deviceCode, challengeCode, date, secret);
    if (cleaned === expectedToday) return true;

    const yesterday = new Date(date.getTime() - 86_400_000);
    const expectedYesterday = await computeRecoveryCode(deviceCode, challengeCode, yesterday, secret);
    return cleaned === expectedYesterday;
}
