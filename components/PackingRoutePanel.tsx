"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  MapPin,
  Printer,
  Share2,
  ShieldCheck,
  Clock,
  Briefcase,
  ArrowRight,
} from "lucide-react";
import type { Service } from "@/lib/services";
import { useLang } from "@/lib/i18n";
import { useChecks, type ItemState } from "@/lib/check-store";
import {
  useVault,
  toggleVaultPacked,
  toggleVaultRouteStep,
  type VaultDocMeta,
} from "@/lib/vault";
import {
  getServiceRoute,
  getCopyRule,
  buildWhatsappChecklist,
  renderPackingListCanvas,
} from "@/lib/routes";
import { downloadCanvasAsPdf } from "@/lib/pdf";
import { CARD } from "@/components/ui";

export function PackingRoutePanel({ service }: { service: Service }) {
  const { t, pick, lang } = useLang();
  const { items } = useChecks();
  const vault = useVault();
  const [copied, setCopied] = useState(false);

  const entry = vault[service.id];
  const packedSet = new Set(entry?.packed ?? []);
  const routeDoneSet = new Set(entry?.routeDone ?? []);
  const stops = getServiceRoute(service);

  const mergedDocs: Record<string, VaultDocMeta | undefined> = {};
  let hasCapturedPhotos = false;
  for (const r of service.requirements) {
    const live: ItemState | undefined = items[`${service.id}/${r.id}`];
    if (live?.photo) hasCapturedPhotos = true;
    if (live && live.status !== "checking") {
      mergedDocs[r.id] = {
        status: live.status,
        issued: live.ai?.issued ?? null,
        expiry: live.ai?.expiry ?? null,
        checkedAt: entry?.docs[r.id]?.checkedAt ?? 0,
      };
    } else if (entry?.docs[r.id]) {
      mergedDocs[r.id] = entry.docs[r.id];
    }
  }

  const packedCount = service.requirements.filter((r) => packedSet.has(r.id)).length;
  const needsRtRw = service.requirements.some((r) => r.type === "surat_pengantar_rt_rw");
  const needsPasFoto = service.requirements.some((r) => r.type === "pas_foto");

  const waText = buildWhatsappChecklist(service, lang, mergedDocs, Array.from(packedSet));

  const onShareWa = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(waText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement("textarea");
      ta.value = waText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const onDownloadPdf = () => {
    const canvas = renderPackingListCanvas(service, lang, mergedDocs, Array.from(packedSet));
    downloadCanvasAsPdf([{ canvas }], `berkasberes-checklist-${service.id}.pdf`);
  };

  return (
    <div className="mt-4 space-y-5">
      {/* Official FREE Adminduk assurance banner */}
      <section className="rounded-[20px] bg-[#eaf6ee] p-4 ring-1 ring-ok/15">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ok text-white">
            <ShieldCheck size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[0.94rem] font-extrabold text-ok">{t("freeFeeTitle")}</h2>
            <p className="mt-1 text-[0.8rem] leading-snug text-[#1f5132]">{t("freeFeeBody")}</p>
          </div>
        </div>
      </section>

      {/* Feature #6: Physical Folder Packing List + Share WhatsApp + PDF */}
      <section className={`${CARD} p-4`} aria-labelledby="pack-heading">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="pack-heading" className="text-[1.02rem] font-bold tracking-[-0.015em] text-ink">
              {t("packingHeading")}
            </h2>
            <p className="mt-0.5 text-[0.8rem] text-ink-soft">{t("packingSub")}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#f5f4f1] px-2.5 py-1 text-[0.74rem] font-bold text-ink tabular">
            {t("packedCount", { a: packedCount, b: service.requirements.length })}
          </span>
        </div>

        <ul className="mt-3.5 divide-y divide-line">
          {service.requirements.map((r) => {
            const isPacked = packedSet.has(r.id);
            const meta = mergedDocs[r.id];
            const rule = getCopyRule(r.type);
            return (
              <li key={r.id} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => toggleVaultPacked(service.id, r.id)}
                  className="flex w-full items-start gap-3 rounded-xl py-1 text-left transition-colors active:scale-[0.99]"
                >
                  <span
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg transition-colors ${
                      isPacked ? "bg-ok text-white" : "bg-[#f5f4f1] ring-1 ring-ink/15"
                    }`}
                  >
                    {isPacked && <Check size={14} strokeWidth={3} aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[0.9rem] font-bold leading-snug ${isPacked ? "text-ink-soft line-through" : "text-ink"}`}>
                      {pick(r.name)}
                    </span>
                    <span className="mt-0.5 block text-[0.78rem] leading-snug text-ink-soft">{pick(rule.note)}</span>
                    <span className="mt-1.5 inline-flex flex-wrap items-center gap-1.5">
                      {meta?.status === "ready" ? (
                        <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[0.7rem] font-semibold text-ok">
                          {t("st_ready")}
                        </span>
                      ) : meta?.status === "manual" ? (
                        <span className="rounded-full bg-[#f4efe8] px-2 py-0.5 text-[0.7rem] font-semibold text-[#6b533b]">
                          {t("st_manual")}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#f5f4f1] px-2 py-0.5 text-[0.7rem] font-semibold text-ink-soft">
                          {t("st_empty")}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-3.5 flex items-start gap-2 rounded-2xl bg-[#f7f6f4] px-3.5 py-2.5 text-[0.78rem] leading-snug text-ink-soft">
          <Briefcase size={15} className="mt-0.5 shrink-0 text-ink" aria-hidden />
          <span>{t("extraPackTip")}</span>
        </p>

        {/* Quick Share & Export Buttons */}
        <div className="mt-4 space-y-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onShareWa}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#1f5c3e] px-4 text-[0.9rem] font-bold text-white shadow-[0_8px_18px_-10px_rgba(31,92,62,0.55)] transition-all hover:bg-[#194c33] active:scale-[0.99]"
          >
            <Share2 size={17} aria-hidden />
            {t("shareWaBtn")}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#fdf2ed] px-3 text-[0.82rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc]"
            >
              <Download size={15} aria-hidden />
              {t("downloadChecklistPdf")}
            </button>
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#eef2f7] px-3 text-[0.82rem] font-bold text-[#2c4366] ring-1 ring-[#2c4366]/14 transition-colors hover:bg-[#e3eaf3]"
            >
              {copied ? <Check size={15} className="text-[#1f5c3e]" aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? t("copiedLabel") : t("copyChecklistBtn")}
            </button>
          </div>
        </div>
      </section>

      {/* Contextual Citizen Tools Strip */}
      <div className="grid grid-cols-1 gap-2">
        <Link
          href={`/tools/fotokopi?service=${service.id}`}
          className="flex items-center gap-3 rounded-[18px] bg-white p-3.5 shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.06] transition-colors hover:bg-[#fffaf7]"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff1ea] text-brand-deep">
            <Printer size={18} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.88rem] font-bold text-ink">{t("shortcutFotokopi")}</span>
            <span className="block truncate text-[0.76rem] text-ink-soft">
              {hasCapturedPhotos
                ? lang === "id"
                  ? "Foto dari cek berkas siap disusun ke PDF A4"
                  : "Checked photos ready to arrange into A4 PDF"
                : t("toolFotokopiSub")}
            </span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-brand-deep" aria-hidden />
        </Link>

        {needsRtRw && (
          <Link
            href={`/tools/surat?service=${service.id}`}
            className="flex items-center gap-3 rounded-[18px] bg-white p-3.5 shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.06] transition-colors hover:bg-[#fffaf7]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f5f4f1] text-ink">
              <FileText size={18} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.88rem] font-bold text-ink">{t("shortcutDraftRt")}</span>
              <span className="block truncate text-[0.76rem] text-ink-soft">{t("toolSuratSub")}</span>
            </span>
            <ArrowRight size={16} className="shrink-0 text-ink-soft" aria-hidden />
          </Link>
        )}

        {needsPasFoto && (
          <Link
            href="/tools/foto"
            className="flex items-center gap-3 rounded-[18px] bg-white p-3.5 shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.06] transition-colors hover:bg-[#fffaf7]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f5f4f1] text-ink">
              <ImageIcon size={18} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.88rem] font-bold text-ink">{t("shortcutPasFoto")}</span>
              <span className="block truncate text-[0.76rem] text-ink-soft">{t("toolFotoSub")}</span>
            </span>
            <ArrowRight size={16} className="shrink-0 text-ink-soft" aria-hidden />
          </Link>
        )}
      </div>

      {/* Feature #3: Interactive Step-by-Step Office Route Tracker */}
      <section className={`${CARD} p-4`} aria-labelledby="route-heading">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="route-heading" className="text-[1.02rem] font-bold tracking-[-0.015em] text-ink">
              {t("routeHeading")}
            </h2>
            <p className="mt-0.5 text-[0.8rem] text-ink-soft">{t("routeSub")}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#fff1ea] px-2.5 py-1 text-[0.74rem] font-bold text-brand-deep tabular">
            {routeDoneSet.size}/{stops.length}
          </span>
        </div>

        <ol className="mt-4 space-y-3.5">
          {stops.map((stop, idx) => {
            const done = routeDoneSet.has(idx);
            return (
              <li key={stop.id} className="relative flex gap-3">
                {/* Vertical connector line */}
                {idx < stops.length - 1 && (
                  <span
                    className={`absolute left-[15px] top-9 bottom-[-18px] w-[2px] ${done ? "bg-ok/50" : "bg-line"}`}
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggleVaultRouteStep(service.id, idx)}
                  aria-pressed={done}
                  aria-label={`${idx + 1}. ${pick(stop.title)}`}
                  className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-[0.8rem] font-extrabold transition-colors ${
                    done
                      ? "bg-ok text-white"
                      : "bg-ink text-white hover:bg-brand"
                  }`}
                >
                  {done ? <Check size={15} strokeWidth={3} aria-hidden /> : idx + 1}
                </button>

                <div
                  className={`min-w-0 flex-1 rounded-2xl p-3.5 transition-colors ${
                    done ? "bg-[#f4fbf6] ring-1 ring-ok/25" : "bg-[#f7f6f4] ring-1 ring-ink/[0.05]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleVaultRouteStep(service.id, idx)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className={`block text-[0.92rem] font-bold leading-snug ${done ? "text-ok" : "text-ink"}`}>
                        {pick(stop.title)}
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[0.74rem] text-ink-soft">
                        <Clock size={12} aria-hidden />
                        {pick(stop.hours)}
                      </span>
                    </button>

                    {stop.nearbyKind && (
                      <Link
                        href={`/nearby?service=${service.id}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[0.72rem] font-bold text-brand-deep ring-1 ring-ink/[0.08] hover:bg-[#fff1ea]"
                      >
                        <MapPin size={12} aria-hidden />
                        {t("findOfficeBtn")}
                      </Link>
                    )}
                  </div>

                  <dl className="mt-2.5 space-y-1.5 border-t border-line/80 pt-2.5 text-[0.78rem]">
                    <div>
                      <dt className="inline font-bold text-ink">{t("bringInLabel")}: </dt>
                      <dd className="inline text-ink-soft">{pick(stop.bringIn)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-bold text-ink">{t("takeHomeLabel")}: </dt>
                      <dd className="inline text-ink-soft">{pick(stop.takeHome)}</dd>
                    </div>
                  </dl>

                  {stop.tip && (
                    <p className="mt-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[0.74rem] leading-snug text-[#6b533b]">
                      {pick(stop.tip)}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
