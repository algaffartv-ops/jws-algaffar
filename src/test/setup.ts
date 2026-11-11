/// <reference types="vitest" />
import 'vitest';
import '@testing-library/jest-dom';

// Setup global mocks for browser APIs not available in jsdom
if (typeof window !== 'undefined') {
  // Mock ResizeObserver
  class ResizeObserverMock {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  
  if (!window.ResizeObserver) {
    window.ResizeObserver = ResizeObserverMock as any;
  }

  // Mock matchMedia
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }

  // Mock RequestAnimationFrame
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = (callback: FrameRequestCallback) => setTimeout(callback, 0);
  }

  if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = (id: number) => clearTimeout(id);
  }

  // Mock localStorage
  if (!window.localStorage) {
    const store: Record<string, string> = {};
    const localStorageMock = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => { store[key] = value.toString(); },
      removeItem: (key: string) => { delete store[key]; },
      clear: () => { for (const key in store) delete store[key]; },
      length: 0,
      key: (index: number) => Object.keys(store)[index] || null,
    };
    Object.defineProperty(window, 'localStorage', { value: localStorageMock });
  }

  // Mock window.location if necessary (jsdom usually handles this, but we can refine)
  if (!window.location.host) {
    Object.defineProperty(window, 'location', {
      value: {
        pathname: '/',
        href: 'http://localhost:1420/',
        origin: 'http://localhost:1420',
        reload: vi.fn(),
      },
      writable: true,
    });
  }
}
