import { useEffect, useRef } from 'react';
import { PrayerId } from '../types/appState';
import { getPrayerAssetPath } from '../utils/assetManager';
import { convertFileSrc } from '@tauri-apps/api/core';
import { logger } from '../utils/logger';

interface UseAssetPreloaderProps {
    nextPrayer: { name: string; time: Date } | null;
    now?: Date;
}

/**
 * Preloads assets (images) for the upcoming prayer to ensure smooth transitions.
 * Uses a single scheduled timeout per prayer instead of running every second.
 */
export const useAssetPreloader = ({ nextPrayer }: UseAssetPreloaderProps) => {
    const preloadedRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (!nextPrayer) return;

        const prayerId = nextPrayer.name as PrayerId;
        const targetTimeMs = nextPrayer.time.getTime();
        const cacheKey = `${prayerId}-${targetTimeMs}`;

        if (preloadedRef.current.has(cacheKey)) return;

        const msUntilPreloadWindow = targetTimeMs - Date.now() - 300_000; // 5 minutes before prayer
        const msUntilPrayer = targetTimeMs - Date.now();

        if (msUntilPrayer <= 0) return;

        const triggerPreload = () => {
            if (!preloadedRef.current.has(cacheKey)) {
                if (preloadedRef.current.size > 10) {
                    preloadedRef.current.clear();
                }
                preloadedRef.current.add(cacheKey);
                preloadPrayerAssets(prayerId);
            }
        };

        if (msUntilPreloadWindow <= 0) {
            triggerPreload();
            return;
        }

        const timer = setTimeout(triggerPreload, msUntilPreloadWindow);
        return () => clearTimeout(timer);
    }, [nextPrayer?.name, nextPrayer?.time?.getTime()]);

    const preloadPrayerAssets = async (prayerId: PrayerId) => {
        try {
            logger.info(`Starting preloading for ${prayerId}`);
            
            // Categories to preload images for
            const categories: Array<'tartil' | 'tarhim'> = ['tartil', 'tarhim'];
            
            for (const category of categories) {
                const path = await getPrayerAssetPath('image', category, prayerId);
                if (path) {
                    const url = convertFileSrc(path);
                    const img = new Image();
                    img.src = url;
                    logger.info(`Preloaded ${category} image for ${prayerId}`);
                }
            }
        } catch (error) {
            logger.error(`Error preloading assets for ${prayerId}`, error instanceof Error ? error : new Error(String(error)));
        }
    };
};
