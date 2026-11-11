/**
 * useSirine - Custom hook for Ramadhan siren triggers
 * Plays siren audio at:
 * - Maghrib (berbuka puasa)
 * - Custom jam sahur (default 03:00)
 * - Imsak time
 * Only active when isRamadhan === true and sirine.enabled === true
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSettings } from '../contexts/AppStateContext';
import { usePrayerTimeData } from '../contexts/PrayerTimeContext';
import { convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir } from '@tauri-apps/api/path';

export const useSirine = () => {
    const { settings } = useSettings();
    const { prayerItems, dateString } = usePrayerTimeData();
    const ramadhan = settings.ramadhan;
    const sirine = ramadhan?.sirine;

    // Track which triggers have fired for today (to avoid repeating)
    const firedTodayRef = useRef<Set<string>>(new Set());
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const repeatCountRef = useRef(0);

    // Reset fired triggers at midnight
    useEffect(() => {
        if (!firedTodayRef.current.has(`__date_${dateString}`)) {
            firedTodayRef.current.clear();
            firedTodayRef.current.add(`__date_${dateString}`);
        }
    }, [dateString]);

    // Play audio with repeat
    const playSirine = useCallback(async () => {
        if (!sirine?.audioFile) return;

        try {
            const base = await appDataDir();
            const fullPath = `${base}${sirine.audioFile}`;
            const src = convertFileSrc(fullPath);

            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.removeAttribute('src');
                audioRef.current.load();
                audioRef.current = null;
            }

            repeatCountRef.current = 0;
            const audio = new Audio(src);
            audioRef.current = audio;

            audio.onended = () => {
                repeatCountRef.current++;
                if (repeatCountRef.current < (sirine.repeatCount || 1)) {
                    audio.currentTime = 0;
                    audio.play().catch(console.error);
                } else {
                    audio.removeAttribute('src');
                    audio.load();
                    audioRef.current = null;
                }
            };

            await audio.play();
        } catch (err) {
            console.error('Error playing sirine:', err);
        }
    }, [sirine?.audioFile, sirine?.repeatCount]);

    // Check triggers only when Ramadhan Sirine is enabled (zero React re-renders)
    useEffect(() => {
        if (!ramadhan?.isRamadhan || !sirine?.enabled) return;

        const checkTriggers = () => {
            const now = new Date();
            const seconds = now.getSeconds();
            if (seconds !== 0) return;

            const hours = now.getHours();
            const minutes = now.getMinutes();

            // 1. Berbuka (Maghrib time)
            if (sirine.triggers.berbuka) {
                const maghrib = prayerItems.find(p => p.id === 'maghrib');
                if (maghrib) {
                    const mH = maghrib.time.getHours();
                    const mM = maghrib.time.getMinutes();
                    if (hours === mH && minutes === mM && !firedTodayRef.current.has('berbuka')) {
                        firedTodayRef.current.add('berbuka');
                        playSirine();
                    }
                }
            }

            // 2. Sahur (custom time)
            if (sirine.triggers.sahur) {
                if (hours === sirine.triggers.sahurHour && minutes === sirine.triggers.sahurMinute && !firedTodayRef.current.has('sahur')) {
                    firedTodayRef.current.add('sahur');
                    playSirine();
                }
            }

            // 3. Imsak
            if (sirine.triggers.imsak) {
                const imsak = prayerItems.find(p => p.id === 'imsak');
                if (imsak) {
                    const iH = imsak.time.getHours();
                    const iM = imsak.time.getMinutes();
                    if (hours === iH && minutes === iM && !firedTodayRef.current.has('imsak')) {
                        firedTodayRef.current.add('imsak');
                        playSirine();
                    }
                }
            }
        };

        const timer = setInterval(checkTriggers, 1000);
        return () => clearInterval(timer);
    }, [ramadhan?.isRamadhan, sirine, prayerItems, playSirine]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);
};
