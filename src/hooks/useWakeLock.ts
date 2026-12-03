import { useEffect } from 'react';

/**
 * Keeps the screen awake 24/7 via Web WakeLock API (paired with native FLAG_KEEP_SCREEN_ON).
 * Re-acquires the lock when document visibility returns to 'visible'.
 */
export function useWakeLock() {
    useEffect(() => {
        let wakeLockSentinel: { release: () => Promise<void> } | null = null;
        const requestWakeLock = async () => {
            try {
                if ('wakeLock' in navigator && (navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock) {
                    wakeLockSentinel = await (
                        navigator as unknown as { wakeLock: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }
                    ).wakeLock.request('screen');
                }
            } catch {
                // Ignore if unsupported
            }
        };

        requestWakeLock();

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                requestWakeLock();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (wakeLockSentinel) {
                wakeLockSentinel.release().catch(() => {});
            }
        };
    }, []);
}
