"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SlidersHorizontal, X, Check, Play } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { setEasyMode, setTextSize, useEasyMode, useTextSize, type TextSize } from "@/lib/prefs";
import { useDialogBehavior } from "@/lib/browser";

export function SettingsButton({ onDark = false }: { onDark?: boolean }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("setOpen")}
        className={`grid size-11 place-items-center rounded-full transition-colors ${onDark ? "bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/20" : "bg-white text-ink shadow-card hover:bg-paper"}`}
      >
        <SlidersHorizontal size={18} aria-hidden />
      </button>
      {open && createPortal(<SettingsSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

const SIZES: { id: TextSize; key: "setNormal" | "setLarge" | "setXLarge"; px: string }[] = [
  { id: "md", key: "setNormal", px: "text-[1rem]" },
  { id: "lg", key: "setLarge", px: "text-[1.25rem]" },
  { id: "xl", key: "setXLarge", px: "text-[1.55rem]" },
];

function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const size = useTextSize();
  const easy = useEasyMode();
  const closeRef = useRef<HTMLButtonElement>(null);

  useDialogBehavior(onClose, closeRef);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center text-ink" role="dialog" aria-modal="true" aria-label={t("setTitle")}>
      <button type="button" aria-label={t("setDone")} onClick={onClose} className="fade-in absolute inset-0 bg-ink/45" />
      <div className="sheet-up relative w-full max-w-[460px] rounded-t-[28px] bg-white px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="flex items-center justify-between">
          <h2 className="text-[1.15rem] font-bold">{t("setTitle")}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("setDone")} className="-mr-2 rounded-full p-2 text-ink-soft hover:bg-paper">
            <X size={20} aria-hidden />
          </button>
        </div>

        <section className="mt-5">
          <h3 className="text-[0.9rem] font-semibold text-ink-soft">{t("setTextSize")}</h3>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("setTextSize")}>
            {SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={size === s.id}
                onClick={() => setTextSize(s.id)}
                className={`flex h-[72px] flex-col items-center justify-center rounded-2xl transition-colors ${
                  size === s.id ? "bg-brand text-white" : "bg-paper text-ink hover:bg-line"
                }`}
              >
                <span className={`${s.px} font-bold leading-none`} style={{ fontSize: undefined }}>
                  Aa
                </span>
                <span className="mt-1.5 text-[0.76rem] font-semibold">{t(s.key)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-5">
          <button
            type="button"
            role="switch"
            aria-checked={easy}
            onClick={() => {
              const next = !easy;
              setEasyMode(next);
              if (next && size === "md") setTextSize("lg");
            }}
            className="flex w-full items-center gap-4 rounded-2xl bg-paper p-4 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[1rem] font-semibold">{t("setEasy")}</span>
              <span className="mt-0.5 block text-[0.84rem] leading-snug text-ink-soft">{t("setEasyBody")}</span>
            </span>
            <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${easy ? "bg-brand" : "bg-[#c9ccd6]"}`} aria-hidden>
              <span className={`absolute top-1 grid size-6 place-items-center rounded-full bg-white transition-all ${easy ? "left-7" : "left-1"}`}>
                {easy && <Check size={14} className="text-brand" strokeWidth={3} />}
              </span>
            </span>
          </button>
        </section>

        <button
          type="button"
          onClick={() => {
            onClose();
            window.dispatchEvent(new Event("bb-replay-welcome"));
          }}
          className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-line text-[0.9rem] font-semibold text-ink hover:bg-paper"
        >
          <Play size={15} aria-hidden />
          {t("wReplay")}
        </button>

        <button type="button" onClick={onClose} className="mt-3 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-ink font-semibold text-white transition-colors hover:bg-[#2a2f3a]">
          {t("setDone")}
        </button>
      </div>
    </div>
  );
}
