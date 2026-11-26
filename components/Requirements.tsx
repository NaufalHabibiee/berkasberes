"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { parseRequirements, withLists, type RequirementLists } from "@/lib/requirements";

const Context = createContext<RequirementLists>({});

// Loads the office's lists once. Until then, and offline, the sample lists show.
export function RequirementsProvider({ children }: { children: ReactNode }) {
  const [lists, setLists] = useState<RequirementLists>({});

  useEffect(() => {
    fetch("/api/requirements", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { lists?: Record<string, unknown> } | null) => {
        const next: RequirementLists = {};
        for (const [id, value] of Object.entries(data?.lists ?? {})) {
          const parsed = parseRequirements(value);
          if (parsed) next[id] = parsed;
        }
        setLists(next);
      })
      .catch(() => {});
  }, []);

  return <Context.Provider value={lists}>{children}</Context.Provider>;
}

export function useServiceLookup() {
  const lists = useContext(Context);
  return useCallback((id: string) => withLists(id, lists), [lists]);
}
