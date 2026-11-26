"use client";

// Browser-only values read without setState-in-effect and without hydration
// mismatches: the server snapshot is used for SSR and the first client render.

import { useEffect, useSyncExternalStore, type RefObject } from "react";

const EVENT = "bb-storage";
const noop = () => () => {};

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useLocalStorage(key: string): string | null {
  return useSyncExternalStore(
    subscribeStorage,
    () => localStorage.getItem(key),
    () => null,
  );
}

export function writeLocal(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new Event(EVENT));
}

export function useOrigin(): string {
  return useSyncExternalStore(noop, () => window.location.origin, () => "");
}

export function useSearchFlag(name: string, value: string): boolean {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get(name) === value,
    () => false,
  );
}

export function useSearchParam(name: string): string | null {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}

// True only after hydration on the client.
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

// Accessible modal sheet behavior: locks background scroll, focuses initial
// control, listens for Escape, and returns focus to trigger on close.
export function useDialogBehavior(onClose: () => void, initialFocusRef?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    initialFocusRef?.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose, initialFocusRef]);
}
