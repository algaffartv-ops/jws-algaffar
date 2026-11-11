// Mock for @tauri-apps/plugin-store
import { vi } from 'vitest';

class MockStore {
  get = vi.fn(() => Promise.resolve(null));
  set = vi.fn(() => Promise.resolve());
  save = vi.fn(() => Promise.resolve());
  clear = vi.fn(() => Promise.resolve());
  has = vi.fn(() => Promise.resolve(false));
  delete = vi.fn(() => Promise.resolve());
  keys = vi.fn(() => Promise.resolve([]));
  values = vi.fn(() => Promise.resolve([]));
  entries = vi.fn(() => Promise.resolve([]));
  length = vi.fn(() => Promise.resolve(0));
}

export const Store = vi.fn(() => new MockStore());

export const load = vi.fn(() => Promise.resolve(new MockStore()));
