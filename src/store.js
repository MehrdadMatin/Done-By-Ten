import { useSyncExternalStore } from "react";

// A value kept in localStorage and shared by every component that uses it.
// If storage is blocked, it lasts until the tab closes.
const createStore = (key, fallback) => {
  const listeners = new Set();
  let raw = null;
  let value = fallback;

  const get = () => {
    try {
      const stored = localStorage.getItem(key);
      if (stored !== raw) {
        raw = stored;
        value = stored ? { ...fallback, ...JSON.parse(stored) } : fallback;
      }
    } catch {
      // Keep the last good value.
    }
    return value;
  };

  const set = (next) => {
    value = next;
    try {
      raw = JSON.stringify(next);
      localStorage.setItem(key, raw);
    } catch {
      raw = null;
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };

  return { get, set, use: () => useSyncExternalStore(subscribe, get) };
};

export { createStore };
