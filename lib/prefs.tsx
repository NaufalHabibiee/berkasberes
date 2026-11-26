"use client";

// Display preferences (text size, easy mode). Stored on this phone only.

import { useEffect } from "react";
import { useLocalStorage, writeLocal } from "@/lib/browser";

export type TextSize = "md" | "lg" | "xl";
export const TEXT_PCT: Record<TextSize, number> = { md: 100, lg: 112.5, xl: 125 };

export function useTextSize(): TextSize {
  const v = useLocalStorage("bb-text");
  return v === "lg" || v === "xl" ? v : "md";
}
export function useEasyMode(): boolean {
  return useLocalStorage("bb-easy") === "1";
}
export const setTextSize = (s: TextSize) => writeLocal("bb-text", s);
export const setEasyMode = (on: boolean) => writeLocal("bb-easy", on ? "1" : null);

// Scales every rem-based size in the app. An inline script in layout.tsx sets
// the same value before first paint so the page does not jump.
export function PrefsApplier() {
  const size = useTextSize();
  useEffect(() => {
    document.documentElement.style.fontSize = `${TEXT_PCT[size]}%`;
  }, [size]);
  return null;
}
