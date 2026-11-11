// Mock for @tauri-apps/api/event
import { vi } from 'vitest';

export const listen = vi.fn((_event: string, _handler: (event: any) => void) => {
  // Return unlisten function
  return Promise.resolve(vi.fn());
});

export const emit = vi.fn((_event: string, _payload?: any) => {
  return Promise.resolve();
});
