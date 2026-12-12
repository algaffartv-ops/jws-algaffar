import { invoke } from '@tauri-apps/api/core';
import { load, Store } from '@tauri-apps/plugin-store';
import { logger } from './logger';

let store: Store | null = null;
let writesPaused = false;

export const pauseStorageWrites = (): void => {
    writesPaused = true;
    store = null;
};

export const resumeStorageWrites = (): void => {
    writesPaused = false;
};

const getStore = async (): Promise<Store> => {
    if (!store) {
        try {
            store = await load('settings.json');
        } catch (error) {
            logger.error('Failed to load store, attempting .bak recovery', error instanceof Error ? error : new Error(String(error)));
            try {
                const recovered = await invoke<boolean>('recover_settings_from_backup');
                if (recovered) {
                    store = await load('settings.json');
                    logger.info('Recovered settings.json from .bak backup');
                    return store;
                }
            } catch (recoveryError) {
                logger.error('Backup recovery failed', recoveryError instanceof Error ? recoveryError : new Error(String(recoveryError)));
            }
            throw error;
        }
    }
    return store;
};

export const loadSettings = async <T>(key: string, defaultValue: T): Promise<T> => {
    try {
        const s = await getStore();
        const value = await s.get<T>(key);
        return value !== null && value !== undefined ? value : defaultValue;
    } catch (error) {
        logger.error(`Failed to load ${key}`, error instanceof Error ? error : new Error(String(error)), { key });
        return defaultValue;
    }
};

export const saveSettings = async <T>(key: string, value: T): Promise<void> => {
    if (writesPaused) {
        return;
    }
    try {
        const s = await getStore();
        await s.set(key, value);
        await s.save(); // Persist to disk
        void invoke('backup_settings_atomic').catch(() => {});
    } catch (error) {
        logger.error(`Failed to save ${key}`, error instanceof Error ? error : new Error(String(error)), { key });
    }
};
