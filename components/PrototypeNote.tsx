"use client";

import { Info } from "lucide-react";
import { useLang } from "@/lib/i18n";

// Booking and tickets work, but no office has adopted them yet. Say so where a
// resident could otherwise think an office is expecting them.
export function PrototypeNote({ className = "" }: { className?: string }) {
  const { t } = useLang();
  return (
    <p role="note" className={`flex gap-2.5 rounded-2xl bg-warn-soft px-3.5 py-3 text-[0.82rem] font-semibold leading-snug text-warn ring-1 ring-warn/15 ${className}`}>
      <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{t("prototypeNote")}</span>
    </p>
  );
}
