"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { ArrowRight, CalendarPlus, Check, Eye, MapPin, Trash2, X } from "lucide-react";
import { OFFICE } from "@/lib/services";
import { useServiceLookup } from "@/components/Requirements";
import { useLang } from "@/lib/i18n";
import { PrototypeNote } from "@/components/PrototypeNote";
import { parseTicket, deleteTicket } from "@/lib/check-store";
import { useDialogBehavior, useHydrated, useLocalStorage, useOrigin, useSearchFlag, writeLocal } from "@/lib/browser";
import { TopBar, Stamp, PRIMARY, HERO, BottomNav, CARD } from "@/components/ui";

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export default function TicketPage() {
  const { t, pick, lang } = useLang();
  const getService = useServiceLookup();
  const hydrated = useHydrated();
  const raw = useLocalStorage("bb-ticket");
  const ticket = useMemo(() => parseTicket(raw), [raw]);
  const packKey = ticket ? `bb-pack-${ticket.code}` : "bb-pack-none";
  const rawPack = useLocalStorage(packKey);
  const packed = useMemo(() => {
    if (!rawPack) return new Set<string>();
    try {
      const arr = JSON.parse(rawPack);
      return Array.isArray(arr) ? new Set<string>(arr.filter((x): x is string => typeof x === "string")) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }, [rawPack]);

  const origin = useOrigin();
  const fresh = useSearchFlag("new", "1");
  const [qr, setQr] = useState<{ token: string; src: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!ticket || !origin) return;
    // The QR is a link to the staff page, so any phone camera can open it.
    const url = `${origin}/staff#t=${ticket.token}`;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 560, color: { dark: "#1c1f26", light: "#ffffff" } })
      .then((src) => setQr({ token: ticket.token, src }))
      .catch(() => setQr(null));
  }, [ticket, origin]);

  if (!hydrated) {
    return (
      <div className="flex flex-1 flex-col bg-paper">
        <div className={`${HERO} h-[142px] rounded-b-[28px]`}>
          <TopBar back="/" onDark />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex flex-1 flex-col bg-paper">
        <div className={`${HERO} rounded-b-[28px] pb-5`}>
          <TopBar back="/" onDark />
          <section className="px-5 pt-1">
            <h1 className="text-[1.48rem] font-extrabold leading-tight tracking-[-0.02em] text-white">{t("ticketTitle")}</h1>
            <p className="mt-1 text-[0.86rem] leading-snug text-white/75">{t("showOfficer")}</p>
          </section>
        </div>

        <main className="flex flex-1 flex-col px-4 pb-8 pt-4">
          <section className={`${CARD} overflow-hidden p-4`}>
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#f6f2eb] ring-1 ring-ink/[0.04]">
              <Image
                src="/mascot/mas-beres-ticket.png"
                alt=""
                fill
                priority
                unoptimized
                className="object-cover object-center"
              />
            </div>
            <h2 className="mt-4 text-[1.12rem] font-bold leading-snug text-ink">{t("noTicket")}</h2>
            <p className="mt-1 text-[0.86rem] leading-relaxed text-ink-soft">{t("privacyShort")}</p>
            <Link href="/" className={`${PRIMARY} mt-4`}>
              <span>{t("startCheck")}</span>
              <ArrowRight size={18} aria-hidden />
            </Link>
          </section>
        </main>
        <BottomNav />
      </div>
    );
  }

  const service = getService(ticket.payload.s);
  const locale = lang === "id" ? "id-ID" : "en-GB";
  const when = new Date(ticket.payload.t);

  function togglePacked(id: string) {
    const next = new Set(packed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    writeLocal(packKey, JSON.stringify([...next]));
  }

  function downloadCalendar() {
    if (!ticket) return;
    const end = new Date(when.getTime() + 30 * 60_000);
    const title = `BerkasBeres: ${service ? pick(service.output) : ticket.payload.s} (${ticket.code})`;
    const loc = pick(OFFICE.name);
    const docs = service ? service.requirements.map((r) => `- ${pick(r.name)}`).join("\n") : "";
    const desc = `${t("showOfficer")}\n${t("bookingCode")}: ${ticket.code}${docs ? `\n\n${t("bringOriginalsTitle")}:\n${docs}` : ""}`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BerkasBeres//Arrival Ticket//EN",
      "BEGIN:VEVENT",
      `UID:${ticket.code}@berkasberes`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(when)}`,
      `DTEND:${toIcsUtc(end)}`,
      `SUMMARY:${escapeIcs(title)}`,
      `LOCATION:${escapeIcs(loc)}`,
      `DESCRIPTION:${escapeIcs(desc)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `berkasberes-${ticket.code.toLowerCase()}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function confirmRemove() {
    writeLocal(packKey, null);
    deleteTicket();
    setConfirmDelete(false);
  }

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} rounded-b-[28px] pb-5`}>
        <TopBar back="/" onDark />
        <section className="px-5 pt-1">
          <h1 className="text-[1.48rem] font-extrabold leading-tight tracking-[-0.02em] text-white">{t("ticketTitle")}</h1>
          <p className="mt-1 text-[0.86rem] leading-snug text-white/75">{t("showOfficer")}</p>
        </section>
      </div>

      <main className="flex flex-1 flex-col px-4 pb-8 pt-4">
        <PrototypeNote className="mb-3" />
        <article className="relative overflow-hidden rounded-[26px] bg-white shadow-[0_14px_34px_-16px_rgba(24,18,12,0.22)] ring-1 ring-ink/[0.06]">
          {/* Espresso boarding-pass header with subtle brand accent stripe */}
          {service && (
            <div className="relative overflow-hidden bg-[linear-gradient(155deg,#2c1409_0%,#1c0d07_100%)] px-5 py-4 text-white">
              <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-brand" />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8rem] font-semibold tracking-wide text-[#ffd5bf]">{pick(OFFICE.name)}</p>
                  <p className="mt-0.5 text-[1.22rem] font-extrabold leading-tight text-white">{pick(service.output)}</p>
                </div>
                {fresh && (
                  <span className="shrink-0">
                    <Stamp size={72} color="#ffd5bf" sub={when.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })} />
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="relative flex flex-col items-center px-6 pb-5 pt-6">
            {qr?.token === ticket.token ? (
              <div className="rounded-2xl bg-white p-2 ring-1 ring-ink/[0.06]">
                <Image src={qr.src} alt={`QR ${ticket.code}`} width={224} height={224} unoptimized className="rounded-xl" />
              </div>
            ) : (
              <div className="bb-skeleton size-[240px] rounded-2xl" />
            )}
          </div>

          <div className="perforation" aria-hidden />

          <dl className="grid grid-cols-[auto_1fr] items-start gap-5 px-6 pb-5 pt-3">
            <div>
              <dt className="text-[0.76rem] font-semibold text-ink-soft">{t("bookingCode")}</dt>
              <dd className="mt-0.5 whitespace-nowrap rounded-xl bg-[#f5f4f1] px-2.5 py-1 text-[1.18rem] font-extrabold tracking-wide text-ink tabular">
                {ticket.code}
              </dd>
            </div>
            <div>
              <dt className="text-[0.76rem] font-semibold text-ink-soft">{t("arrive")}</dt>
              <dd className="mt-0.5 text-[0.96rem] font-bold leading-snug text-ink">
                {when.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Jakarta" })}
                <span className="mt-0.5 block text-[1.35rem] font-extrabold text-brand-deep tabular">
                  {when.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}
                </span>
              </dd>
            </div>
          </dl>

          {service && (
            <div className="border-t border-line px-5 py-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[0.88rem] font-bold text-ink">{t("bringOriginalsTitle")}</p>
                <span className="text-[0.75rem] font-bold text-brand-deep tabular">
                  {packed.size}/{ticket.payload.i.length}
                </span>
              </div>
              <p className="mt-0.5 text-[0.78rem] text-ink-soft">{t("bringOriginalsHint")}</p>
              <ul className="mt-3 space-y-1.5">
                {ticket.payload.i.map(([id, st]) => {
                  const r = service.requirements.find((x) => x.id === id);
                  const checked = packed.has(id);
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => togglePacked(id)}
                        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[0.88rem] transition-colors ${
                          checked ? "bg-ok-soft/65" : "bg-[#faf9f7] hover:bg-[#f3f1ed]"
                        }`}
                      >
                        <span
                          className={`grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${
                            checked ? "border-ok bg-ok text-white" : "border-ink-soft/35 bg-white"
                          }`}
                          aria-hidden
                        >
                          {checked && <Check size={13} strokeWidth={3} />}
                        </span>
                        <span className={`min-w-0 flex-1 font-medium leading-snug ${checked ? "line-through opacity-70" : "text-ink"}`}>
                          {r ? pick(r.name) : id}
                        </span>
                        {st === "ready" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[0.72rem] font-semibold text-ok">
                            <Check size={11} aria-hidden /> {t("autoChecked")}
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f4efe8] px-2 py-0.5 text-[0.72rem] font-semibold text-[#6b533b] ring-1 ring-[#6b533b]/12">
                            <Eye size={11} aria-hidden /> {t("checkByHand")}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </article>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={downloadCalendar}
            className={`${CARD} inline-flex min-h-[52px] items-center justify-center gap-2 px-3 py-3 text-[0.86rem] font-bold text-ink transition-all hover:ring-brand/30 active:scale-[0.98]`}
          >
            <CalendarPlus size={18} className="shrink-0 text-brand-deep" aria-hidden />
            <span>{t("addCalendar")}</span>
          </button>
          <Link
            href={service ? `/nearby?service=${service.id}` : "/nearby"}
            className={`${CARD} inline-flex min-h-[52px] items-center justify-center gap-2 px-3 py-3 text-[0.86rem] font-bold text-ink transition-all hover:ring-brand/30 active:scale-[0.98]`}
          >
            <MapPin size={18} className="shrink-0 text-brand-deep" aria-hidden />
            <span>{t("openDirections")}</span>
          </Link>
        </div>

        <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[0.82rem] leading-relaxed text-ink-soft ring-1 ring-ink/[0.05]">
          {t("officerNote")}
        </p>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 self-center rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-white hover:text-bad"
        >
          <Trash2 size={16} aria-hidden /> {t("deleteTicket")}
        </button>
      </main>

      {confirmDelete && <DeleteConfirmSheet onClose={() => setConfirmDelete(false)} onConfirm={confirmRemove} />}
      <BottomNav />
    </div>
  );
}

function DeleteConfirmSheet({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  const { t } = useLang();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useDialogBehavior(onClose, cancelRef);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center text-ink" role="dialog" aria-modal="true" aria-label={t("deleteConfirmTitle")}>
      <button type="button" aria-label={t("cancel")} onClick={onClose} className="fade-in absolute inset-0 bg-ink/45" />
      <div className="sheet-up relative w-full max-w-[460px] rounded-t-[28px] bg-white px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[1.15rem] font-bold">{t("deleteConfirmTitle")}</h2>
          <button type="button" onClick={onClose} aria-label={t("cancel")} className="-mr-2 -mt-1 rounded-full p-2 text-ink-soft hover:bg-paper">
            <X size={20} aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-[0.94rem] leading-relaxed text-ink-soft">{t("deleteConfirmBody")}</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button ref={cancelRef} type="button" onClick={onClose} className="h-13 rounded-2xl bg-[#f5f4f1] font-semibold text-ink hover:bg-line">
            {t("cancel")}
          </button>
          <button type="button" onClick={onConfirm} className="h-13 rounded-2xl bg-bad font-semibold text-white hover:brightness-110">
            {t("confirmDelete")}
          </button>
        </div>
      </div>
    </div>
  );
}
