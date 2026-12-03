import { useEffect, useRef } from 'react';
import { format } from 'date-fns';

export interface UseAutoThemeLayoutOptions {
    isAutoTheme: boolean;
    isAutoLayout: boolean;
    prayerItems: Array<{ id: string; time: Date }>;
    setRandomTheme: () => void;
    setRandomLayout: () => void;
}

/**
 * Runs a lightweight 15-second background check (zero re-renders) to trigger
 * random theme rotation at prayer times and random layout rotation every 4 hours.
 */
export function useAutoThemeLayout({
    isAutoTheme,
    isAutoLayout,
    prayerItems,
    setRandomTheme,
    setRandomLayout,
}: UseAutoThemeLayoutOptions) {
    const lastTriggeredPrayerRef = useRef<string | null>(null);
    const lastTriggeredHourRef = useRef<number | null>(null);

    useEffect(() => {
        if (!isAutoTheme && !isAutoLayout) return;

        const checkAutoTriggers = () => {
            const current = new Date();
            if (isAutoTheme) {
                const currentHHmm = format(current, 'HH:mm');
                const matchingPrayer = prayerItems.find((p) => format(p.time, 'HH:mm') === currentHHmm);

                if (matchingPrayer && lastTriggeredPrayerRef.current !== matchingPrayer.id) {
                    setRandomTheme();
                    lastTriggeredPrayerRef.current = matchingPrayer.id;
                }
                if (!matchingPrayer) lastTriggeredPrayerRef.current = null;
            }

            if (isAutoLayout) {
                const hour = current.getHours();
                const minute = current.getMinutes();

                if (hour % 4 === 0 && minute === 0 && lastTriggeredHourRef.current !== hour) {
                    setRandomLayout();
                    lastTriggeredHourRef.current = hour;
                }
                if (minute !== 0) lastTriggeredHourRef.current = null;
            }
        };

        checkAutoTriggers();
        const timer = setInterval(checkAutoTriggers, 15000);
        return () => clearInterval(timer);
    }, [isAutoTheme, isAutoLayout, prayerItems, setRandomTheme, setRandomLayout]);
}
