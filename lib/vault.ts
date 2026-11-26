"use client";

// Anonymous local progress tracker ("Dompet Berkas").
// Stores ONLY checklist statuses, dates, route checkboxes, and physical packing
// checkboxes in localStorage — NEVER photos, NEVER names, NEVER NIK.

import { useMemo } from "react";
import { useLocalStorage, writeLocal } from "./browser";
import type { ItemState } from "./check-store";
import { SERVICES, type Requirement } from "./services";

export const VAULT_KEY = "bb-vault-v1";

export type VaultDocMeta = {
  status: Exclude<ItemState["status"], "checking">;
  issued?: string | null;
  expiry?: string | null;
  checkedAt: number;
};

export type VaultServiceEntry = {
  updatedAt: number;
  docs: Record<string, VaultDocMeta>;
  /** Completed stop indices in the service's route tracker (0 = first stop). */
  routeDone: number[];
  /** Requirement IDs ticked as physically packed in the folder. */
  packed: string[];
};

export type VaultStore = Record<string, VaultServiceEntry>;

export function parseVault(raw: string | null): VaultStore {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as VaultStore;
  } catch {
    return {};
  }
}

function readVaultNow(): VaultStore {
  if (typeof window === "undefined") return {};
  try {
    return parseVault(window.localStorage.getItem(VAULT_KEY));
  } catch {
    return {};
  }
}

function writeVault(next: VaultStore) {
  if (Object.keys(next).length === 0) {
    writeLocal(VAULT_KEY, null);
  } else {
    writeLocal(VAULT_KEY, JSON.stringify(next));
  }
}

export function recordVaultDoc(serviceId: string, reqId: string, state: ItemState) {
  if (state.status === "checking") return;
  const store = readVaultNow();
  const prev = store[serviceId] ?? { updatedAt: Date.now(), docs: {}, routeDone: [], packed: [] };
  const next: VaultStore = {
    ...store,
    [serviceId]: {
      ...prev,
      updatedAt: Date.now(),
      docs: {
        ...prev.docs,
        [reqId]: {
          status: state.status,
          issued: state.ai?.issued ?? null,
          expiry: state.ai?.expiry ?? null,
          checkedAt: Date.now(),
        },
      },
    },
  };
  writeVault(next);
}

export function toggleVaultRouteStep(serviceId: string, stepIndex: number) {
  const store = readVaultNow();
  const prev = store[serviceId] ?? { updatedAt: Date.now(), docs: {}, routeDone: [], packed: [] };
  const set = new Set(prev.routeDone);
  if (set.has(stepIndex)) set.delete(stepIndex);
  else set.add(stepIndex);
  writeVault({
    ...store,
    [serviceId]: {
      ...prev,
      updatedAt: Date.now(),
      routeDone: Array.from(set).sort((a, b) => a - b),
    },
  });
}

export function toggleVaultPacked(serviceId: string, reqId: string) {
  const store = readVaultNow();
  const prev = store[serviceId] ?? { updatedAt: Date.now(), docs: {}, routeDone: [], packed: [] };
  const set = new Set(prev.packed);
  if (set.has(reqId)) set.delete(reqId);
  else set.add(reqId);
  writeVault({
    ...store,
    [serviceId]: {
      ...prev,
      updatedAt: Date.now(),
      packed: Array.from(set),
    },
  });
}

export function clearVaultService(serviceId: string) {
  const store = readVaultNow();
  if (!(serviceId in store)) return;
  const next = { ...store };
  delete next[serviceId];
  writeVault(next);
}

export function clearAllVault() {
  writeVault({});
}

export function useVault(): VaultStore {
  const raw = useLocalStorage(VAULT_KEY);
  return useMemo(() => parseVault(raw), [raw]);
}

export function isVaultPassing(meta?: VaultDocMeta): boolean {
  return meta?.status === "ready" || meta?.status === "manual";
}

/**
 * Computes remaining validity days for a dated document (such as an RT/RW cover letter
 * with maxAgeDays=180 or an explicit expiry date). Returns null if no date is known.
 */
export function getExpiryDaysLeft(req: Requirement, meta?: VaultDocMeta): number | null {
  if (!meta) return null;
  const now = Date.now();
  const dayMs = 86_400_000;

  if (meta.expiry) {
    const exp = Date.parse(meta.expiry);
    if (!Number.isNaN(exp)) {
      return Math.ceil((exp - now) / dayMs);
    }
  }
  if (req.maxAgeDays && meta.issued) {
    const iss = Date.parse(meta.issued);
    if (!Number.isNaN(iss)) {
      const limit = iss + req.maxAgeDays * dayMs;
      return Math.ceil((limit - now) / dayMs);
    }
  }
  return null;
}

export type ExpiringAlert = {
  serviceId: string;
  req: Requirement;
  daysLeft: number;
};

/** Returns dated documents that are expired or expiring within 30 days. */
export function getExpiringAlerts(vault: VaultStore): ExpiringAlert[] {
  const alerts: ExpiringAlert[] = [];
  for (const s of SERVICES) {
    const entry = vault[s.id];
    if (!entry) continue;
    for (const req of s.requirements) {
      const daysLeft = getExpiryDaysLeft(req, entry.docs[req.id]);
      if (daysLeft !== null && daysLeft <= 30) {
        alerts.push({ serviceId: s.id, req, daysLeft });
      }
    }
  }
  return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
}
