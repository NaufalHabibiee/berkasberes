"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { OFFICE } from "@/lib/services";
import { useServiceLookup } from "@/components/Requirements";
import { useLang } from "@/lib/i18n";
import { useChecks, isPassing, saveTicket, type SavedTicket } from "@/lib/check-store";
import { TopBar, PrimaryButton, PRIMARY, HERO } from "@/components/ui";
import { useConfig } from "@/components/useConfig";
import { PrototypeNote } from "@/components/PrototypeNote";

type Slot = { start: string; booked: number; capacity: number };
type Day = { date: string; slots: Slot[] };

export function BookFlow({ serviceId }: { serviceId: string }) {
  const getService = useServiceLookup();
  const service = getService(serviceId)!;
  const { t, pick, lang } = useLang();
  const { items, clearService } = useChecks();
  const config = useConfig();
  const router = useRouter();
  const [days, setDays] = useState<Day[] | null>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = service.requirements.every((r) => isPassing(items[`${service.id}/${r.id}`]));
  const locale = lang === "id" ? "id-ID" : "en-GB";

  async function loadSlots() {
    const res = await fetch("/api/slots", { cache: "no-store" });
    if (!res.ok) throw new Error("slots");
    const data = await res.json();
    setDays(data.days);
  }

  useEffect(() => {
    // Fetch on mount; state updates happen after the network call resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSlots().catch(() => setError(t("bookFailed")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function book() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    const statuses: Record<string, string> = {};
    for (const r of service.requirements) statuses[r.id] = items[`${service.id}/${r.id}`]?.status ?? "";
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ service: service.id, slot, items: statuses }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error === "slot_full" ? t("slotFull") : t("bookFailed"));
        setSlot(null);
        await loadSlots().catch(() => {});
        return;
      }
      saveTicket(data as SavedTicket);
      clearService(service.id); // photos are no longer needed once the ticket exists
      router.push("/ticket?new=1");
    } catch {
      setError(t("bookFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <>
        <TopBar back={`/check/${service.id}`} />
        <main className="flex flex-1 flex-col items-start gap-4 px-5 pt-8">
          <h1 className="text-[1.5rem] font-bold">{t("notReadyYet")}</h1>
          <Link href={`/check/${service.id}`} className={PRIMARY}>
            {t("goChecklist")}
          </Link>
        </main>
      </>
    );
  }

  const day = days?.[dayIdx];
  const fmtTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  const fmtDayShort = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} relative overflow-hidden rounded-b-[28px] pb-0`}>
        <TopBar back={`/check/${service.id}`} onDark />
        <section className="grid grid-cols-[1.24fr_0.86fr] items-end gap-2 px-5 pt-1">
          <div className="min-w-0 pb-6">
            <p className="text-[0.8rem] font-semibold tracking-wide text-[#ffd5bf]">{pick(service.output)}</p>
            <h1 className="mt-0.5 text-[1.52rem] font-extrabold leading-[1.12] tracking-[-0.02em] text-white">{t("bookTime")}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-[0.82rem] font-semibold text-white/85">
              <MapPin size={14} className="shrink-0 text-[#ffd5bf]" aria-hidden />
              <span className="truncate">{pick(OFFICE.name)}</span>
            </p>
          </div>

          <div className="relative flex h-[156px] w-full items-end justify-end select-none" aria-hidden>
            <div className="pointer-events-none absolute bottom-1 right-0 h-[126px] w-[126px] rounded-full bg-[radial-gradient(circle,rgba(255,134,82,0.28)_0%,rgba(242,84,27,0.08)_50%,transparent_72%)]" />
            <div className="relative h-[154px] w-[114px] overflow-hidden">
              <Image
                src="/mascot/mas-beres-book.png"
                alt=""
                width={286}
                height={456}
                priority
                unoptimized
                draggable={false}
                className="h-auto w-full object-contain object-top drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#190b06] via-[#190b06]/60 to-transparent" />
            </div>
          </div>
        </section>
      </div>

      <main className="flex flex-1 flex-col px-4 pb-28">
        <PrototypeNote className="mt-4" />
        <h2 className="mb-2.5 ml-1 mt-6 text-[1.02rem] font-bold tracking-[-0.015em] text-ink">{t("chooseDay")}</h2>
        {!days ? (
          <>
            <div className="flex gap-2 overflow-hidden pb-1" aria-label={t("st_checking")}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="bb-skeleton h-[96px] w-[78px] shrink-0 rounded-2xl ring-1 ring-ink/[0.04]" />
              ))}
            </div>
            <h2 className="mb-2.5 ml-1 mt-6 text-[1.02rem] font-bold tracking-[-0.015em] text-ink">{t("chooseTime")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bb-skeleton h-[68px] rounded-2xl ring-1 ring-ink/[0.04]" />
              ))}
            </div>
          </>
        ) : (
          <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="radiogroup" aria-label={t("chooseDay")}>
            {days.map((d, i) => {
              const date = new Date(`${d.date}T12:00:00+07:00`);
              const free = d.slots.reduce((n, s) => n + (s.capacity - s.booked), 0);
              const active = i === dayIdx;
              return (
                <button
                  key={d.date}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setDayIdx(i);
                    setSlot(null);
                  }}
                  className={`flex w-[78px] shrink-0 snap-start flex-col items-center rounded-2xl py-3 transition-all active:scale-[0.97] ${
                    active
                      ? "bg-ink text-white shadow-[0_10px_22px_-10px_rgba(28,31,38,0.5)] ring-1 ring-ink"
                      : "bg-white text-ink shadow-[0_2px_10px_-4px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.05] hover:ring-ink/[0.12]"
                  }`}
                >
                  <span className={`text-[0.8rem] font-semibold ${active ? "text-[#ffd5bf]" : "text-ink-soft"}`}>
                    {date.toLocaleDateString(locale, { weekday: "short", timeZone: "Asia/Jakarta" })}
                  </span>
                  <span className="text-[1.5rem] font-bold leading-tight tabular">
                    {date.toLocaleDateString(locale, { day: "numeric", timeZone: "Asia/Jakarta" })}
                  </span>
                  <span className={`text-[0.76rem] font-medium ${active ? "text-white/85" : "text-ink-soft"}`}>
                    {date.toLocaleDateString(locale, { month: "short", timeZone: "Asia/Jakarta" })}
                  </span>
                  <span className={`mt-1.5 h-1.5 w-1.5 rounded-full ${free > 0 ? (active ? "bg-brand" : "bg-ok") : "bg-bad"}`} aria-hidden />
                </button>
              );
            })}
          </div>
        )}

        {day && (
          <>
            <h2 className="mb-2.5 ml-1 mt-6 text-[1.02rem] font-bold tracking-[-0.015em] text-ink">{t("chooseTime")}</h2>
            <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t("chooseTime")}>
              {day.slots.map((s) => {
                const left = s.capacity - s.booked;
                const active = slot === s.start;
                return (
                  <button
                    key={s.start}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={left <= 0}
                    onClick={() => setSlot(s.start)}
                    className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl py-3 transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                      active
                        ? "bg-ink text-white shadow-[0_10px_22px_-10px_rgba(28,31,38,0.5)] ring-2 ring-brand"
                        : "bg-white text-ink shadow-[0_2px_10px_-4px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.05] hover:ring-brand/35"
                    }`}
                  >
                    <span className="text-[1.1rem] font-bold tabular">{fmtTime(s.start)}</span>
                    <span className={`mt-0.5 text-[0.74rem] font-semibold ${active ? "text-[#ffd5bf]" : "text-ink-soft"}`}>
                      {left > 0 ? t("left", { n: left }) : t("full")}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {error && (
          <p className="mt-4 rounded-2xl bg-bad-soft px-4 py-3 text-[0.92rem] font-semibold text-bad" role="alert">
            {error}
          </p>
        )}
        {config?.store === "demo" && <p className="mt-4 px-1 text-[0.82rem] text-ink-soft">{t("demoMode")}</p>}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[460px] border-t border-line bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 backdrop-blur-md">
        <PrimaryButton disabled={!slot || busy} onClick={book}>
          {busy ? (
            <>
              <Loader2 className="animate-spin" size={18} aria-hidden /> {t("booking")}
            </>
          ) : slot ? (
            `${t("confirmBooking")} · ${fmtDayShort(slot)}, ${fmtTime(slot)}`
          ) : (
            t("chooseTime")
          )}
        </PrimaryButton>
      </div>
    </div>
  );
}
