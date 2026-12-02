import { differenceInSeconds } from 'date-fns';
import { AppStateSettings, PrayerId } from '../../../types/appState';
import { isFriday, isInScreensaverTime } from '../helpers';
import { StateMachineContext, StateMachineResult } from '../stateMachine';

/**
 * Handle Standby State logic
 */
export const handleStandbyState = (
    targetPrayer: { id: PrayerId; time: Date },
    secondsToPrayer: number,
    prayerSettings: any,
    _settings: AppStateSettings,
    _now: Date,
    effectiveTarhimDurationSec: number,
    adzanFileDuration?: number | null
): StateMachineResult => {
    // 1. Check for Tartil start
    // Waktu Mulai Tartil = Waktu Adzan - Durasi Tartil (Tidak ditambah durasi tarhim)
    const tartilStartThreshold = prayerSettings.tartilDuration * 60;
    const tarhimStartThreshold = effectiveTarhimDurationSec;

    if (secondsToPrayer <= tartilStartThreshold && secondsToPrayer > tarhimStartThreshold) {
        if (prayerSettings.isTartil) {
            return {
                newState: 'tartil',
                newPrayer: targetPrayer.id,
                // Countdown is just for UI visualization if needed, the actual transition relies on secondsToPrayer
                newCountdown: (secondsToPrayer - tarhimStartThreshold),
                shouldTransition: true
            };
        }
    } 
    
    // Check Tarhim Start Threshold (if we are at or past it, and Tarhim is enabled, or Tartil is over)
    if (secondsToPrayer <= tarhimStartThreshold && secondsToPrayer > 0) {
        if (prayerSettings.isTarhim) {
            return {
                newState: 'tarhim',
                newPrayer: targetPrayer.id,
                newCountdown: (secondsToPrayer),
                shouldTransition: true
            };
        } else if (prayerSettings.isTartil) {
             // If Tarhim is disabled but Tartil is still active during the Tarhim threshold 
             // (user might want Tartil to play all the way to Adzan)
             // But based on user request, Tartil stops at Tarhim start time regardless. 
             // IF Tarhim is OFF, and Tartil is ON, what happens? 
             // Wait, if it's already in Tartil, it should stay in Tartil until 0 if Tarhim is off.
             // But we are in Standby currently. So if we hit Tarhim threshold in Standby, and Tarhim is OFF, 
             // we should check if Tartil is ON and jump into it? No, if we're in standby and reach tarhim threshold,
             // it means either Tartil was off or we skipped it.
             return {
                 newState: 'tartil',
                 newPrayer: targetPrayer.id,
                 newCountdown: secondsToPrayer,
                 shouldTransition: true
             };
        } else {
            // Both disabled, jump to Adzan when time is 0
            if (secondsToPrayer <= 0) {
                return {
                    newState: 'adzan',
                    newPrayer: targetPrayer.id,
                    newCountdown: prayerSettings.adzanDuration * 60,
                    shouldTransition: true
                };
            }
        }
    }

    // Handle Past-Prayer-Time Persistence (Recovery after reload/crash/reboot)
    if (secondsToPrayer <= 0) {
        // Special case: Friday Dhuhr
        if (isFriday(_now) && targetPrayer.id === 'dhuhr' && _settings.jumat.enabled) {
            const jumatElapsed = Math.abs(secondsToPrayer);
            const totalJumatDuration = (_settings.jumat.waktuJumatDuration + _settings.jumat.khutbahDuration + _settings.jumat.sholatJumatDuration) * 60;
            
            if (jumatElapsed < totalJumatDuration) {
                 // Determine which Friday sub-state we are in
                 const waktuJumatSec = _settings.jumat.waktuJumatDuration * 60;
                 const khutbahSec = _settings.jumat.khutbahDuration * 60;
                 
                 if (jumatElapsed < waktuJumatSec) {
                     return { newState: 'waktu_jumat', newCountdown: waktuJumatSec - jumatElapsed, shouldTransition: true };
                 } else if (jumatElapsed < waktuJumatSec + khutbahSec) {
                     return { newState: 'khutbah', newCountdown: (waktuJumatSec + khutbahSec) - jumatElapsed, shouldTransition: true };
                 } else {
                     return { newState: 'pelaksanaan_jumat', newCountdown: totalJumatDuration - jumatElapsed, shouldTransition: true };
                 }
            }
            return { shouldTransition: false };
        }

        // Standard Prayer Sequence Persistence
        const elapsed = Math.abs(secondsToPrayer);
        const adzanSec = (prayerSettings.isAdzan && adzanFileDuration) ? adzanFileDuration : (prayerSettings.adzanDuration * 60);
        const doaEnabled = _settings.media?.doaAdzanEnabled ?? true;
        const doaSec = doaEnabled ? (_settings.media?.doaAdzanDuration ?? 45) : 0;
        const iqomahSec = prayerSettings.iqomahDuration * 60;
        const sholatSec = prayerSettings.sholatDuration * 60;

        if (elapsed < adzanSec) {
            return {
                newState: 'adzan',
                newPrayer: targetPrayer.id,
                newCountdown: Math.round(adzanSec - elapsed),
                shouldTransition: true
            };
        } else if (elapsed < adzanSec + doaSec) {
            return {
                newState: 'doa_adzan',
                newPrayer: targetPrayer.id,
                newCountdown: Math.round((adzanSec + doaSec) - elapsed),
                shouldTransition: true
            };
        } else if (elapsed < adzanSec + doaSec + iqomahSec) {
            return {
                newState: 'menunggu_iqomah',
                newPrayer: targetPrayer.id,
                newCountdown: Math.round((adzanSec + doaSec + iqomahSec) - elapsed),
                shouldTransition: true
            };
        } else if (elapsed < adzanSec + doaSec + iqomahSec + sholatSec) {
            return {
                newState: 'pelaksanaan_sholat',
                newPrayer: targetPrayer.id,
                newCountdown: Math.round((adzanSec + doaSec + iqomahSec + sholatSec) - elapsed),
                shouldTransition: true
            };
        } else if (_settings.ramadhan?.isRamadhan && targetPrayer.id === 'isha') {
            const tarawihSec = (_settings.ramadhan.tarawihDuration || 15) * 60;
            const ceramahSec = (_settings.ramadhan.ceramahDuration ?? 15) * 60;
            const sholatTarawihSec = (_settings.ramadhan.sholatTarawihDuration || 45) * 60;
            const totalPrefix = adzanSec + doaSec + iqomahSec + sholatSec;

            if (elapsed < totalPrefix + tarawihSec) {
                return {
                    newState: 'tarawih',
                    newPrayer: targetPrayer.id,
                    newCountdown: Math.round((totalPrefix + tarawihSec) - elapsed),
                    shouldTransition: true
                };
            } else if (elapsed < totalPrefix + tarawihSec + ceramahSec) {
                return {
                    newState: 'ceramah_tarawih',
                    newPrayer: targetPrayer.id,
                    newCountdown: Math.round((totalPrefix + tarawihSec + ceramahSec) - elapsed),
                    shouldTransition: true
                };
            } else if (elapsed < totalPrefix + tarawihSec + ceramahSec + sholatTarawihSec) {
                return {
                    newState: 'sholat_tarawih',
                    newPrayer: targetPrayer.id,
                    newCountdown: Math.round((totalPrefix + tarawihSec + ceramahSec + sholatTarawihSec) - elapsed),
                    shouldTransition: true
                };
            }
        }
    }

    return { shouldTransition: false };
};

/**
 * Handle Tartil State logic
 */
export const handleTartilState = (
    secondsToPrayer: number,
    effectiveTarhimDurationSec: number,
    prayerSettings: any,
    _settings: AppStateSettings,
    _now: Date,
    _targetPrayer: { id: PrayerId; time: Date },
    adzanFileDuration?: number | null
): StateMachineResult => {
    const tarhimStartThreshold = effectiveTarhimDurationSec;
    
    if (secondsToPrayer <= tarhimStartThreshold) {
        if (prayerSettings.isTarhim && secondsToPrayer > 0) {
            return {
                newState: 'tarhim',
                newCountdown: secondsToPrayer, // Use actual seconds to prayer for precise sync
                shouldTransition: true
            };
        } else if (secondsToPrayer <= 0) {
            // Prayer time reached (or Tarhim disabled), go to Waktu Jumat if Friday Dhuhr or Adzan
            if (isFriday(_now) && _targetPrayer.id === 'dhuhr' && _settings.jumat.enabled) {
                return {
                    newState: 'waktu_jumat',
                    newCountdown: _settings.jumat.waktuJumatDuration * 60,
                    shouldTransition: true
                };
            }

            const duration = (prayerSettings.isAdzan && adzanFileDuration) ? adzanFileDuration : (prayerSettings.adzanDuration * 60);
            return {
                newState: 'adzan',
                newCountdown: duration,
                shouldTransition: true
            };
        }
    }
    return { shouldTransition: false };
};

/**
 * Handle Tarhim State logic
 */
export const handleTarhimState = (
    secondsToPrayer: number,
    targetPrayer: { id: PrayerId; time: Date },
    settings: AppStateSettings,
    now: Date,
    adzanFileDuration?: number | null
): StateMachineResult => {
    if (secondsToPrayer <= 0) {
        if (isFriday(now) && targetPrayer.id === 'dhuhr' && settings.jumat.enabled) {
            return {
                newState: 'waktu_jumat',
                newCountdown: settings.jumat.waktuJumatDuration * 60,
                shouldTransition: true
            };
        }

        const prayerSettings = settings.prayerSettings[targetPrayer.id];
        const duration = (prayerSettings.isAdzan && adzanFileDuration) ? adzanFileDuration : (prayerSettings.adzanDuration * 60);
        return {
            newState: 'adzan',
            newCountdown: duration,
            shouldTransition: true
        };
    }
    return { shouldTransition: false };
};

/**
 * Handle Core Transitions (Screensaver, Standby, Prayer Sequence)
 */
export const processCoreTransitions = (ctx: StateMachineContext, targetPrayer: { id: PrayerId; time: Date } | null): StateMachineResult | null => {
    const { now, currentState, settings, stateEnteredAt, countdown, tarhimDurationOverride, adzanFileDuration } = ctx;

    /**
     * Helper to get the next appropriate idle state (standby vs slideshow)
     * This avoids showing the basic 'standby' screen (clock only) if slideshow is desired.
     */
    const getProperIdleState = (): StateMachineResult => {
        if (settings.standbySlideshow?.enabled) {
            return { newState: 'standby_slideshow', newPrayer: null, newCountdown: 356400, shouldTransition: true };
        }
        return { newState: 'standby', newPrayer: null, newCountdown: 0, shouldTransition: true };
    };

    // 1. Screensaver
    if (isInScreensaverTime(now, settings)) {
        if (currentState !== 'screensaver') return { newState: 'screensaver', shouldTransition: true };
        return { shouldTransition: false };
    } else if (currentState === 'screensaver') {
        return getProperIdleState();
    }

    // 2. Standby Slideshow
    if (settings.standbySlideshow?.enabled && currentState === 'standby') {
        const elapsedSinceTransition = (Date.now() - stateEnteredAt) / 1000;
        if (elapsedSinceTransition >= settings.standbySlideshow.durationMain) {
            return { newState: 'standby_slideshow', shouldTransition: true };
        }
    }

    // Determine target prayer context if missing
    if (!targetPrayer) return null;

    const secondsToPrayer = differenceInSeconds(targetPrayer.time, now);
    const prayerSettings = settings.prayerSettings[targetPrayer.id];
    const effectiveTarhimDurationSec = prayerSettings.isTarhim
        ? (tarhimDurationOverride || (prayerSettings.tarhimDuration * 60))
        : 0;

    // 3. Main Sequence Switch
    switch (currentState) {
        case 'standby':
        case 'standby_slideshow':
            return handleStandbyState(targetPrayer, secondsToPrayer, prayerSettings, settings, now, effectiveTarhimDurationSec, adzanFileDuration);

        case 'tartil':
            return handleTartilState(secondsToPrayer, effectiveTarhimDurationSec, prayerSettings, settings, now, targetPrayer, adzanFileDuration);

        case 'tarhim':
            return handleTarhimState(secondsToPrayer, targetPrayer, settings, now, adzanFileDuration);

        case 'adzan': {
            const timeInAdzan = Date.now() - stateEnteredAt;
            if (timeInAdzan < 5000) return null;
            if (countdown <= 0) {
                const doaEnabled = settings.media?.doaAdzanEnabled ?? true;
                const doaDuration = settings.media?.doaAdzanDuration ?? 45;
                if (doaEnabled && doaDuration > 0) {
                    return {
                        newState: 'doa_adzan',
                        newCountdown: doaDuration,
                        shouldTransition: true
                    };
                }
                if (isFriday(now) && targetPrayer.id === 'dhuhr' && settings.jumat.enabled) {
                    return { newState: 'waktu_jumat', newCountdown: settings.jumat.waktuJumatDuration * 60, shouldTransition: true };
                }
                return { newState: 'menunggu_iqomah', newCountdown: prayerSettings.iqomahDuration * 60, shouldTransition: true };
            }
            break;
        }

        case 'doa_adzan': {
            if (countdown <= 0) {
                if (isFriday(now) && targetPrayer.id === 'dhuhr' && settings.jumat.enabled) {
                    return { newState: 'waktu_jumat', newCountdown: settings.jumat.waktuJumatDuration * 60, shouldTransition: true };
                }
                return { newState: 'menunggu_iqomah', newCountdown: prayerSettings.iqomahDuration * 60, shouldTransition: true };
            }
            break;
        }

        case 'menunggu_iqomah':
            if (countdown <= 0) return { newState: 'pelaksanaan_sholat', newCountdown: prayerSettings.sholatDuration * 60, shouldTransition: true };
            break;

        case 'pelaksanaan_sholat':
            if (countdown <= 0) {
                if (settings.ramadhan?.isRamadhan && targetPrayer.id === 'isha') {
                    return { newState: 'tarawih', newCountdown: (settings.ramadhan.tarawihDuration || 15) * 60, shouldTransition: true };
                }
                return getProperIdleState();
            }
            break;
            
        case 'waktu_jumat':
            if (countdown <= 0) return { newState: 'khutbah', newCountdown: settings.jumat.khutbahDuration * 60, shouldTransition: true };
            break;
            
        case 'khutbah':
            if (countdown <= 0) return { newState: 'pelaksanaan_jumat', newCountdown: settings.jumat.sholatJumatDuration * 60, shouldTransition: true };
            break;
            
        case 'pelaksanaan_jumat':
            if (countdown <= 0) return getProperIdleState();
            break;
    }

    return null;
};
