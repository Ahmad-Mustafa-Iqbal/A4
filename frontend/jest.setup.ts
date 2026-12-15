import '@testing-library/jest-dom';

// jsdom does not implement matchMedia; ThemeToggle/theme bootstrap only read it
// defensively, but components that check the OS preference need it to exist.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

// jsdom has no EventSource; useLiveEvents checks for it and stays disconnected.
if (typeof window !== 'undefined' && !('EventSource' in window)) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).EventSource = undefined;
}
