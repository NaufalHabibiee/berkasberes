"use client";

// Holds each item's photo and result in React memory only.
// No localStorage, no IndexedDB: closing or reloading the page clears photos.

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { QualityResult } from "./quality";
import { writeLocal } from "./browser";
import { recordVaultDoc } from "./vault";

export type ItemState =
  | { status: "checking"; photo: string; quality?: QualityResult }
  | {
      status: "ready" | "manual" | "retake" | "mismatch" | "expired" | "nostamp";
      photo: string;
      quality: QualityResult;
      ai?: { detected?: string; issued?: string | null; expiry?: string | null; stamp?: boolean | null; confidence?: number; reason?: string };
    };

type Items = Record<string, ItemState>; // key: `${serviceId}/${requirementId}`

type Ctx = {
  items: Items;
  setItem: (service: string, req: string, state: ItemState) => void;
  clearService: (service: string) => void;
};

const CheckContext = createContext<Ctx | null>(null);

export function CheckProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Items>({});

  const setItem = useCallback((service: string, req: string, state: ItemState) => {
    setItems((prev) => {
      const key = `${service}/${req}`;
      const old = prev[key];
      if (old && old.photo !== state.photo) URL.revokeObjectURL(old.photo);
      return { ...prev, [key]: state };
    });
    recordVaultDoc(service, req, state);
  }, []);

  const clearService = useCallback((service: string) => {
    setItems((prev) => {
      const next: Items = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith(`${service}/`)) URL.revokeObjectURL(v.photo);
        else next[k] = v;
      }
      return next;
    });
  }, []);

  return <CheckContext.Provider value={{ items, setItem, clearService }}>{children}</CheckContext.Provider>;
}

export function useChecks() {
  const ctx = useContext(CheckContext);
  if (!ctx) throw new Error("useChecks outside CheckProvider");
  return ctx;
}

export const isPassing = (s?: ItemState) => s?.status === "ready" || s?.status === "manual";

// The ticket (code + signed token) is the only thing saved on the phone.
export type SavedTicket = {
  code: string;
  token: string;
  payload: { c: string; s: string; t: string; o: string; i: [string, "ready" | "manual"][]; x: number };
};

export function saveTicket(t: SavedTicket) {
  writeLocal("bb-ticket", JSON.stringify(t));
}
export function parseTicket(raw: string | null): SavedTicket | null {
  try {
    return raw ? (JSON.parse(raw) as SavedTicket) : null;
  } catch {
    return null;
  }
}
export function deleteTicket() {
  writeLocal("bb-ticket", null);
}
