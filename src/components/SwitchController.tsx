import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useSettings, useRuntimeStatus } from '../contexts/AppStateContext';
import { usePrayerTimeData } from '../contexts/PrayerTimeContext';
import { invoke } from '@tauri-apps/api/core';
import { PrayerId } from '../types/appState';
import { SwitchConfig, getMaxRelayPins, normalizeBoardProfile } from '../types/switchSettings';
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

const DISPATCH_RETRY_BACKOFF_MS = 5000;

const SwitchController = () => {
    const { settings } = useSettings();
    const { currentState, countdown } = useRuntimeStatus();
    const { prayerItems } = usePrayerTimeData();
    const switchSettings = settings.switches;

    // Track confirmed hardware state of each pin (committed only on dispatch success)
    const pinStateRef = useRef<Record<number, boolean>>({});
    const lastDispatchFailureAtRef = useRef<number>(0);
    const lastObservedStateRef = useRef<string | null>(null);
    const stateEnteredAtMsRef = useRef<number>(Date.now());
    const countdownRef = useRef(countdown);
    useEffect(() => {
        countdownRef.current = countdown;
    }, [countdown]);

    const triggerRelay = useCallback(
        async (pin: number, status: boolean): Promise<boolean> => {
            if (pinStateRef.current[pin] === status) return true;

            try {
                logger.info(`Switching Relay PIN ${pin} to ${status ? 'ON' : 'OFF'}`, { pin, status });
                await invoke('control_relay', {
                    pin,
                    status,
                    mode: settings.switches.relayMode,
                    ip: settings.switches.relayIp,
                    port: settings.switches.usbPort,
                    baud: settings.switches.baudRate,
                    boardProfile: normalizeBoardProfile(settings.switches.boardProfile),
                });
                pinStateRef.current[pin] = status;
                lastDispatchFailureAtRef.current = 0;
                return true;
            } catch (err) {
                lastDispatchFailureAtRef.current = Date.now();
                logger.error(
                    'Failed to trigger relay',
                    err instanceof Error ? err : new Error(String(err)),
                    { pin, status }
                );
                return false;
            }
        },
        [settings.switches.relayMode, settings.switches.relayIp, settings.switches.usbPort, settings.switches.baudRate]
    );

    const isMasterEnabled = switchSettings.enabled ?? true;
    const hasEnabledSwitch = useMemo(
        () => isMasterEnabled && switchSettings.switches.some((sw) => sw.enabled),
        [isMasterEnabled, switchSettings.switches]
    );

    // Unified 1Hz evaluation & hardware dispatch (mirrors alGaffar_tv SwitchController.kt)
    useEffect(() => {
        if (!hasEnabledSwitch) return;

        const obligatoryIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

        const evaluatePreStateTrigger = (
            now: Date,
            currentCountdown: number,
            targetCfg: { state: string; offset: number } | undefined
        ): boolean => {
            if (!targetCfg || targetCfg.offset >= 0) return false;
            const leadSeconds = Math.abs(targetCfg.offset) * 60;

            if (
                targetCfg.state === 'pelaksanaan_sholat' &&
                (currentState === 'menunggu_iqomah' || currentState === 'khutbah') &&
                currentCountdown > 0 &&
                currentCountdown <= leadSeconds
            ) {
                return true;
            }

            for (const item of prayerItems) {
                if (!obligatoryIds.includes(item.id as PrayerId)) continue;
                const prayerId = item.id as PrayerId;
                const pSettings = settings.prayerSettings[prayerId];
                if (!pSettings) continue;

                const secsToPrayer = differenceInSeconds(item.time, now);
                if (secsToPrayer <= 0) continue;

                if (targetCfg.state === 'adzan' && secsToPrayer <= leadSeconds) {
                    return true;
                }
                if (targetCfg.state === 'tartil') {
                    const tartilStartSecs = pSettings.tartilDuration * 60;
                    if (secsToPrayer <= tartilStartSecs + leadSeconds && secsToPrayer > tartilStartSecs) {
                        return true;
                    }
                }
            }
            return false;
        };

        const evaluateAndDispatch = async () => {
            const nowMs = Date.now();
            if (lastObservedStateRef.current !== currentState) {
                lastObservedStateRef.current = currentState;
                stateEnteredAtMsRef.current = nowMs;
            }

            if (
                lastDispatchFailureAtRef.current > 0 &&
                nowMs - lastDispatchFailureAtRef.current < DISPATCH_RETRY_BACKOFF_MS
            ) {
                return;
            }

            const now = new Date(nowMs);
            const stateElapsedSec = Math.max(0, Math.floor((nowMs - stateEnteredAtMsRef.current) / 1000));
            const currentCountdown = countdownRef.current;
            const desiredPinStates: Record<number, boolean> = {};

            const maxPins = getMaxRelayPins(switchSettings.boardProfile);
            for (const sw of switchSettings.switches) {
                if (!sw.enabled || sw.pin < 1 || sw.pin > maxPins) continue;

                if (sw.triggerType === 'prayer') {
                    const shouldBeOn = evaluatePrayerSwitchState(sw, prayerItems, nowMs);
                    desiredPinStates[sw.pin] = Boolean(desiredPinStates[sw.pin]) || shouldBeOn;
                } else if (sw.triggerType === 'state') {
                    const onOffset = sw.onState?.offset ?? 0;
                    const offOffset = sw.offState?.offset ?? 0;

                    const onMatched =
                        (sw.onState?.state === currentState && onOffset >= 0 && stateElapsedSec >= onOffset * 60) ||
                        evaluatePreStateTrigger(now, currentCountdown, sw.onState);
                    const offMatched =
                        (sw.offState?.state === currentState && offOffset >= 0 && stateElapsedSec >= offOffset * 60) ||
                        evaluatePreStateTrigger(now, currentCountdown, sw.offState);

                    if (onMatched) {
                        desiredPinStates[sw.pin] = true;
                    } else if (offMatched) {
                        desiredPinStates[sw.pin] = false;
                    } else if (pinStateRef.current[sw.pin] !== undefined) {
                        desiredPinStates[sw.pin] = pinStateRef.current[sw.pin];
                    }
                }
            }

            for (const [pinStr, shouldBeOn] of Object.entries(desiredPinStates)) {
                const pin = parseInt(pinStr, 10);
                if (pinStateRef.current[pin] !== shouldBeOn) {
                    const ok = await triggerRelay(pin, shouldBeOn);
                    if (!ok) break; // Apply 5s retry backoff before next dispatch attempt
                }
            }
        };

        void evaluateAndDispatch();
        const interval = setInterval(() => {
            void evaluateAndDispatch();
        }, 1000);
        return () => clearInterval(interval);
    }, [hasEnabledSwitch, currentState, switchSettings, prayerItems, settings.prayerSettings, triggerRelay]);

    return null;
};

export default SwitchController;
