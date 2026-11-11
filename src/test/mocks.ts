/**
 * Mocks for Tauri APIs and other external dependencies
 * Use these in your tests when you need custom mock implementations
 */

import { vi } from 'vitest';

// Mock Tauri event listener
export const mockListen = vi.fn(() => Promise.resolve(vi.fn()));

// Mock Tauri window methods
export const mockWindow = {
  isFullscreen: vi.fn(() => Promise.resolve(false)),
  setFullscreen: vi.fn(() => Promise.resolve()),
  minimize: vi.fn(() => Promise.resolve()),
  unminimize: vi.fn(() => Promise.resolve()),
  setFocus: vi.fn(() => Promise.resolve()),
};

// Mock invoke function
export const mockInvoke = vi.fn(() => Promise.resolve());

// Mock localStorage helper
export const mockLocalStorage = {
  store: {} as Record<string, string>,
  getItem: vi.fn(function (this: any, key: string) {
    return this.store[key] || null;
  }),
  setItem: vi.fn(function (this: any, key: string, value: string) {
    this.store[key] = value;
  }),
  removeItem: vi.fn(function (this: any, key: string) {
    delete this.store[key];
  }),
  clear: vi.fn(function (this: any) {
    this.store = {};
  }),
};

// Helper to set localStorage values for testing
export function setLocalStorageItem(key: string, value: string) {
  mockLocalStorage.store[key] = value;
  localStorage.setItem(key, value);
}

// Helper to get localStorage values for testing
export function getLocalStorageItem(key: string): string | null {
  return mockLocalStorage.store[key] || null;
}

// Helper to clear localStorage for testing
export function clearLocalStorage() {
  mockLocalStorage.store = {};
  localStorage.clear();
}
