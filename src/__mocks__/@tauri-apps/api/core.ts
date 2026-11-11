// Mock for @tauri-apps/api/core
import { vi } from 'vitest';

export const invoke = vi.fn((_cmd: string, _args?: Record<string, unknown>) => {
  return Promise.resolve(null);
});
