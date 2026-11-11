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
            logger.error('Failed to load store', error instanceof Error ? error : new Error(String(error)));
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
    } catch (error) {
        logger.error(`Failed to save ${key}`, error instanceof Error ? error : new Error(String(error)), { key });
    }
};
