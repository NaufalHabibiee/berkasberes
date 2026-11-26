"use client";

import { useEffect, useState } from "react";

export type AppConfig = { ai: boolean; store: "demo" | "supabase"; devSecret: boolean };

let cached: AppConfig | null = null;

export function useConfig() {
  const [config, setConfig] = useState<AppConfig | null>(cached);
  useEffect(() => {
    if (cached) return;
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: AppConfig) => {
        cached = c;
        setConfig(c);
      })
      .catch(() => {});
  }, []);
  return config;
}
