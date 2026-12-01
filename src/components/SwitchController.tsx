import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useSettings, useRuntimeStatus } from '../contexts/AppStateContext';
import { usePrayerTimeData } from '../contexts/PrayerTimeContext';
import { invoke } from '@tauri-apps/api/core';
import { PrayerId } from '../types/appState';
import { SwitchConfig } from '../types/switchSettings';
import { differenceInSeconds } from 'date-fns';
import { logger } from '../utils/logger';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * Pure helper to evaluate whether a prayer-scheduled switch should be ON at `nowTime`.
 * Supports same-prayer ranges (e.g. Fajr -30m to +60m), cross-prayer ranges
 * (e.g. Maghrib -30m to Isha +60m), and overnight ranges (e.g. Maghrib -30m to Fajr +60m).
 */
export const evaluatePrayerSwitchState = (
    sw: SwitchConfig,
    prayerItems: Array<{ id: string; time: Date }>,
    nowTime: number
): boolean => {
    if (!sw.enabled || sw.triggerType !== 'prayer' || prayerItems.length === 0) {
        return false;
    }

    const events: Array<{ time: number; state: boolean }> = [];

    // Generate chronological ON/OFF events across yesterday (-1), today (0), and tomorrow (+1)
    for (const dayOffset of [-1, 0, 1]) {
        for (const [pId, schedule] of Object.entries(sw.schedules)) {
            const prayerId = pId as PrayerId;
            const prayerItem = prayerItems.find((p) => p.id === prayerId);
            if (!prayerItem?.time) continue;

            const basePrayerMs = prayerItem.time.getTime() + dayOffset * DAY_MS;

            if (schedule.onOffset !== null && schedule.onOffset !== undefined) {
                events.push({
                    time: basePrayerMs - schedule.onOffset * MINUTE_MS,
                    state: true,
                });
            }

            if (schedule.offOffset !== null && schedule.offOffset !== undefined) {
                events.push({
                    time: basePrayerMs + schedule.offOffset * MINUTE_MS,
                    state: false,
                });
            }
        }
    }

    if (events.length === 0) return false;

    // Sort ascending by timestamp; if tied, OFF takes precedence over ON for safety
    events.sort((a, b) => (a.time !== b.time ? a.time - b.time : Number(a.state) - Number(b.state)));

    let latestState = false;
    for (const ev of events) {
        if (ev.time <= nowTime) {
            latestState = ev.state;
        } else {
            break;
        }
    }

    return latestState;
};

const SwitchController = () => {
    const { settings } = useSettings();
    const { currentState, countdown } = useRuntimeStatus();
    const { prayerItems } = usePrayerTimeData();
    const switchSettings = settings.switches;

    // Track current state of each pin to avoid redundant commands
    const pinStateRef = useRef<Record<number, boolean>>({});
    const stateTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const countdownRef = useRef(countdown);
    useEffect(() => {
        countdownRef.current = countdown;
    }, [countdown]);

    const triggerRelay = useCallback(
        async (pin: number, status: boolean) => {
            if (pinStateRef.current[pin] === status) return;
            pinStateRef.current[pin] = status;

            try {
                logger.info(`Switching Relay PIN ${pin} to ${status ? 'ON' : 'OFF'}`, { pin, status });
                await invoke('control_relay', {
                    pin,
                    status,
                    mode: settings.switches.relayMode,
                    ip: settings.switches.relayIp,
                    port: settings.switches.usbPort,
                    baud: settings.switches.baudRate,
                });
            } catch (err) {
                logger.error(
                    'Failed to trigger relay',
                    err instanceof Error ? err : new Error(String(err)),
                    { pin, status }
                );
            }
        },
        [settings.switches.relayMode, settings.switches.relayIp, settings.switches.usbPort, settings.switches.baudRate]
    );

    const isMasterEnabled = switchSettings.enabled ?? true;

    const hasEnabledPrayerSwitch = useMemo(
        () => isMasterEnabled && switchSettings.switches.some((sw) => sw.enabled && sw.triggerType === 'prayer'),
        [isMasterEnabled, switchSettings.switches]
    );

    const hasNegativeOffsetStateSwitch = useMemo(
        () =>
            isMasterEnabled &&
            switchSettings.switches.some(
                (sw) =>
                    sw.enabled &&
                    sw.triggerType === 'state' &&
                    ((sw.onState && sw.onState.offset < 0) || (sw.offState && sw.offState.offset < 0))
            ),
        [isMasterEnabled, switchSettings.switches]
    );

    // 1. Prayer-scheduled switches (checked every 5 seconds only when at least one is enabled)
    useEffect(() => {
        if (!hasEnabledPrayerSwitch) return;

        const checkPrayerSwitches = () => {
            const nowTime = Date.now();
            const desiredPinStates: Record<number, boolean> = {};

            switchSettings.switches.forEach((sw) => {
                if (!sw.enabled || sw.triggerType !== 'prayer') return;
                const shouldBeOn = evaluatePrayerSwitchState(sw, prayerItems, nowTime);
                if (shouldBeOn) {
                    desiredPinStates[sw.pin] = true;
                } else if (desiredPinStates[sw.pin] === undefined) {
                    desiredPinStates[sw.pin] = false;
                }
            });

            Object.entries(desiredPinStates).forEach(([pinStr, shouldBeOn]) => {
                const pin = parseInt(pinStr, 10);
                triggerRelay(pin, shouldBeOn);
            });
        };

        checkPrayerSwitches();
        const interval = setInterval(checkPrayerSwitches, 5000);
        return () => clearInterval(interval);
    }, [hasEnabledPrayerSwitch, switchSettings, prayerItems, triggerRelay]);

    // 2. State-based switches with positive/zero offset (when entering a state)
    useEffect(() => {
        if (!isMasterEnabled) return;
        switchSettings.switches.forEach((sw) => {
            if (!sw.enabled || sw.triggerType !== 'state') return;

            // Check ON trigger on state entry
            if (sw.onState?.state === currentState) {
                const offsetMin = sw.onState.offset || 0;
                const timerKey = `${sw.id}-on`;
                if (stateTimersRef.current[timerKey]) {
                    clearTimeout(stateTimersRef.current[timerKey]);
                    delete stateTimersRef.current[timerKey];
                }

                if (offsetMin <= 0) {
                    triggerRelay(sw.pin, true);
                } else {
                    stateTimersRef.current[timerKey] = setTimeout(() => {
                        triggerRelay(sw.pin, true);
                        delete stateTimersRef.current[timerKey];
                    }, offsetMin * MINUTE_MS);
                }
            }

            // Check OFF trigger on state entry
            if (sw.offState?.state === currentState) {
                const offsetMin = sw.offState.offset || 0;
                const timerKey = `${sw.id}-off`;
                if (stateTimersRef.current[timerKey]) {
                    clearTimeout(stateTimersRef.current[timerKey]);
                    delete stateTimersRef.current[timerKey];
                }

                if (offsetMin <= 0) {
                    triggerRelay(sw.pin, false);
                } else {
                    stateTimersRef.current[timerKey] = setTimeout(() => {
                        triggerRelay(sw.pin, false);
                        delete stateTimersRef.current[timerKey];
                    }, offsetMin * MINUTE_MS);
                }
            }
        });
    }, [isMasterEnabled, currentState, switchSettings, triggerRelay]);

    // 3. State-based switches with negative offset (N minutes BEFORE a state starts)
    useEffect(() => {
        if (!hasNegativeOffsetStateSwitch) return;

        const obligatoryIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

        const checkPreStateTriggers = (
            now: Date,
            currentCountdown: number,
            targetCfg: { state: string; offset: number } | undefined,
            sw: SwitchConfig,
            desiredStatus: boolean
        ) => {
            if (!targetCfg || targetCfg.offset >= 0) return;
            const leadSeconds = Math.abs(targetCfg.offset) * 60;

            // Case A: N minutes before 'pelaksanaan_sholat' -> happens during 'menunggu_iqomah' or 'khutbah'
            if (
                targetCfg.state === 'pelaksanaan_sholat' &&
                (currentState === 'menunggu_iqomah' || currentState === 'khutbah') &&
                currentCountdown > 0 &&
                currentCountdown <= leadSeconds
            ) {
                triggerRelay(sw.pin, desiredStatus);
                return;
            }

            // Case B: N minutes before 'adzan' or 'tartil' -> check against upcoming obligatory prayer time
            for (const item of prayerItems) {
                if (!obligatoryIds.includes(item.id as PrayerId)) continue;
                const prayerId = item.id as PrayerId;
                const pSettings = settings.prayerSettings[prayerId];
                if (!pSettings) continue;

                const secsToPrayer = differenceInSeconds(item.time, now);
                if (secsToPrayer <= 0) continue;

                if (targetCfg.state === 'adzan' && secsToPrayer <= leadSeconds) {
                    triggerRelay(sw.pin, desiredStatus);
                } else if (targetCfg.state === 'tartil') {
                    const tartilStartSecs = pSettings.tartilDuration * 60;
                    if (secsToPrayer <= tartilStartSecs + leadSeconds && secsToPrayer > tartilStartSecs) {
                        triggerRelay(sw.pin, desiredStatus);
                    }
                }
            }
        };

        const runCheck = () => {
            const now = new Date();
            const currentCountdown = countdownRef.current;
            switchSettings.switches.forEach((sw) => {
                if (!sw.enabled || sw.triggerType !== 'state') return;
                checkPreStateTriggers(now, currentCountdown, sw.onState, sw, true);
                checkPreStateTriggers(now, currentCountdown, sw.offState, sw, false);
            });
        };

        runCheck();
        const timer = setInterval(runCheck, 1000);
        return () => clearInterval(timer);
    }, [hasNegativeOffsetStateSwitch, currentState, switchSettings, prayerItems, settings.prayerSettings, triggerRelay]);

    // Cleanup all timers on unmount
    useEffect(() => {
        return () => {
            Object.values(stateTimersRef.current).forEach(clearTimeout);
        };
    }, []);

    return null;
};

export default SwitchController;
