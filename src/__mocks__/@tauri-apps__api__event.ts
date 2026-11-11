import { vi } from 'vitest';

export const listen = (() => {
  const listeners: Record<string, Array<(event: any) => void>> = {};

  return vi.fn((event: string, handler: (event: any) => void) => {
    if (!listeners[event]) {
      listeners[event] = [];
    }
    listeners[event].push(handler);

    // Return unlisten function
    return Promise.resolve(() => {
      listeners[event] = listeners[event].filter(h => h !== handler);
    });
  });
})();

export const emit = vi.fn((_event: string, _payload?: any) => {
  // Mock emit function
  return Promise.resolve();
});
