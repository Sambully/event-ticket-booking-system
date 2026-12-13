import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/**
 * Frontend test setup.
 *
 * Unmounts between tests so a component's state cannot leak into the next
 * one, and clears mocks so a stubbed API call from one test is not still
 * answering in another.
 */
/**
 * A working localStorage.
 *
 * Under this Node and jsdom combination the global `localStorage` arrives as
 * a bare object with none of the Storage methods on it, so the first render
 * of any page throws on `removeItem`. Rather than guard every call site, the
 * test environment gets a real implementation.
 */
class MemoryStorage implements Storage {
  private entries = new Map<string, string>();

  get length(): number {
    return this.entries.size;
  }

  key(index: number): string | null {
    return [...this.entries.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, String(value));
  }

  removeItem(key: string): void {
    this.entries.delete(key);
  }

  clear(): void {
    this.entries.clear();
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

/**
 * jsdom implements neither of these, and both are used by the UI: the
 * booking dialog is a native <dialog>, and reduced-motion is queried by the
 * stylesheet. Without them the dialog throws on open and nothing renders.
 */
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ) {
    this.open = true;
  };
}

if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement,
  ) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
