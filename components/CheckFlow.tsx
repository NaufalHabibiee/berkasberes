"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  AlertTriangle,
  Eye,
  Loader2,
  RotateCcw,
  X,
  Info,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  FileText,
  Image as ImageIcon,
  Printer,
  ClipboardCheck,
  Route,
} from "lucide-react";
import { DOC_TYPE_LABEL, PLACE_LABEL, type DocType, type Requirement } from "@/lib/services";
import { useLang, type StringKey } from "@/lib/i18n";
import { useServiceLookup } from "@/components/Requirements";
import { useChecks, isPassing, type ItemState } from "@/lib/check-store";
import { useVault, isVaultPassing } from "@/lib/vault";
import { checkQuality, loadImage, SHARPNESS_MIN, type QualityResult } from "@/lib/quality";
import { readDocument, warmReader } from "@/lib/ocr";
import { TopBar, Stamp, PRIMARY, HERO, CARD } from "@/components/ui";
import { CameraCapture } from "@/components/CameraCapture";
import { PackingRoutePanel } from "@/components/PackingRoutePanel";
import { useEasyMode } from "@/lib/prefs";
import { useDialogBehavior } from "@/lib/browser";
import { DocTypeIcon } from "@/components/icons";
import type { Service } from "@/lib/services";

type Status = ItemState["status"] | "empty";

const STATUS_STYLE: Record<Status, { pill: string; key: StringKey }> = {
  empty: { pill: "bg-[#f5f4f1] text-ink-soft ring-1 ring-ink/[0.05]", key: "st_empty" },
  checking: { pill: "bg-[#f5f4f1] text-ink", key: "st_checking" },
  ready: { pill: "bg-ok-soft text-ok", key: "st_ready" },
  manual: { pill: "bg-[#f4efe8] text-[#6b533b] ring-1 ring-[#6b533b]/12", key: "st_manual" },
  retake: { pill: "bg-warn-soft text-warn", key: "st_retake" },
  mismatch: { pill: "bg-bad-soft text-bad", key: "st_mismatch" },
  expired: { pill: "bg-bad-soft text-bad", key: "st_expired" },
  nostamp: { pill: "bg-warn-soft text-warn", key: "st_nostamp" },
};

export function CheckFlow({ serviceId }: { serviceId: string }) {
  const getService = useServiceLookup();
  const service = getService(serviceId)!;
  const { t, pick, lang } = useLang();
  const { items, setItem } = useChecks();
  const vault = useVault();
  const inputRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<Requirement | null>(null);
  const [openReq, setOpenReq] = useState<Requirement | null>(null);
  const [camReq, setCamReq] = useState<Requirement | null>(null);
  const easy = useEasyMode();
  const [showAll, setShowAll] = useState(false);
  const [tab, setTab] = useState<"docs" | "pack">(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab") === "pack") {
      return "pack";
    }
    return "docs";
  });

  useEffect(() => {
    warmReader();
  }, []);

  const stateOf = useCallback((r: Requirement) => items[`${service.id}/${r.id}`], [items, service.id]);
  const vaultEntry = vault[service.id];
  // Only photos still in memory count: booking needs them, and a reload clears them.
  const readyCount = service.requirements.filter((r) => isPassing(stateOf(r))).length;
  const total = service.requirements.length;
  const allReady = readyCount === total;

  const capture = useCallback((r: Requirement) => {
    targetRef.current = r;
    // Live camera needs a secure context (https or localhost). Otherwise use
    // the phone's own camera through a plain file input.
    if (typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function") setCamReq(r);
    else inputRef.current?.click();
  }, []);

  // Auto-open camera when arrived from the center BottomNav "Photo" FAB (?scan=1)
  // or when the user taps the center FAB while already on this checklist.
  const autoScanRan = useRef(false);
  useEffect(() => {
    const launchNext = () => {
      const next = service.requirements.find((r) => !isPassing(stateOf(r))) ?? service.requirements[0];
      if (next) capture(next);
    };
    if (!autoScanRan.current && new URLSearchParams(window.location.search).get("scan") === "1") {
      autoScanRan.current = true;
      history.replaceState(null, "", `/check/${service.id}`);
      const id = setTimeout(launchNext, 60);
      return () => clearTimeout(id);
    }
    window.addEventListener("bb-quick-scan", launchNext);
    return () => window.removeEventListener("bb-quick-scan", launchNext);
  }, [service, stateOf, capture]);

  async function onFile(file: File | undefined) {
    const r = targetRef.current;
    if (!file || !r) return;
    const photo = URL.createObjectURL(file);
    setItem(service.id, r.id, { status: "checking", photo });
    setOpenReq(r);

    let quality: QualityResult;
    let img: HTMLImageElement;
    try {
      img = await loadImage(file);
      quality = checkQuality(img);
    } catch {
      setItem(service.id, r.id, {
        status: "retake",
        photo,
        quality: { sharpness: 0, sharp: false, brightness: 0, lightOk: false, cutSides: [], ok: false },
      });
      return;
    }
    setItem(service.id, r.id, { status: "checking", photo, quality });
    if (!quality.ok) {
      setItem(service.id, r.id, { status: "retake", photo, quality });
      return;
    }

    try {
      // Reading happens on this phone. The photo is never uploaded.
      const read = await readDocument(img, r);
      setItem(service.id, r.id, {
        status: read.verdict,
        photo,
        quality,
        ai: { detected: read.detected, issued: read.issued, expiry: read.validUntil, stamp: null, confidence: read.confidence, reason: read.reason },
      });
    } catch {
      setItem(service.id, r.id, { status: "manual", photo, quality, ai: { reason: "reader_error" } });
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} rounded-b-[28px] pb-6`}>
        <TopBar back="/" onDark />
        <section className="px-5 pt-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[0.8rem] font-semibold tracking-wide text-[#ffd5bf]">{pick(service.title)}</p>
              <h1 className="mt-0.5 text-[1.52rem] font-extrabold leading-[1.12] tracking-[-0.02em] text-white">
                {pick(service.output)}
              </h1>
            </div>
            <div
              className="shrink-0 rounded-2xl bg-white/10 px-3.5 py-2 text-center ring-1 ring-white/14 backdrop-blur-sm"
              aria-live="polite"
            >
              <span className="block text-[1.05rem] font-extrabold leading-none text-white tabular">
                {readyCount}/{total}
              </span>
              <span className="mt-1 block text-[0.68rem] font-semibold text-white/75">{lang === "id" ? "siap" : "ready"}</span>
            </div>
          </div>

          {/* Segmented progress bar: one crisp slot per required document */}
          <div className="mt-3.5 flex gap-1.5" aria-hidden>
            {service.requirements.map((r) => {
              const st = stateOf(r)?.status;
              const barColor =
                st === "ready"
                  ? "bg-[#4ade80]"
                  : st === "manual"
                    ? "bg-[#ffd5bf]"
                    : st && st !== "checking"
                      ? "bg-brand"
                      : "bg-white/18";
              return <span key={r.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${barColor}`} />;
            })}
          </div>

          {/* Integrated destination bar inside hero: saves space & avoids overlapping white cards */}
          <Link
            href={`/nearby?service=${service.id}`}
            className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/12 backdrop-blur-sm transition-colors hover:bg-white/14 active:scale-[0.99]"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/12 text-[#ffd5bf]">
              <MapPin size={16} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.7rem] font-semibold text-white/65">{t("whereToGo")}</span>
              <span className="block truncate text-[0.84rem] font-semibold text-white">
                {service.firstStep ? pick(service.firstStep) : service.places.map((k) => pick(PLACE_LABEL[k])).join(" › ")}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/14 px-2.5 py-1 text-[0.74rem] font-bold text-white">
              {t("findNearest")}
              <ChevronRight size={13} aria-hidden />
            </span>
          </Link>
        </section>
      </div>

      <main className={`flex flex-1 flex-col px-4 pt-4 ${tab === "docs" ? "pb-28" : "pb-10"}`}>
        {/* Clean 2-tab mode switcher: Check Docs vs Packing List & Office Route */}
        <div
          role="tablist"
          aria-label={pick(service.output)}
          className="grid grid-cols-2 gap-1 rounded-[18px] bg-white p-1 shadow-[0_2px_10px_-4px_rgba(24,18,12,0.06)] ring-1 ring-ink/[0.06]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "docs"}
            onClick={() => setTab("docs")}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-[14px] text-[0.84rem] font-bold transition-colors ${
              tab === "docs" ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
            }`}
          >
            <ClipboardCheck size={15} aria-hidden />
            <span>{t("tabDocs")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pack"}
            onClick={() => setTab("pack")}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-[14px] text-[0.84rem] font-bold transition-colors ${
              tab === "pack" ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
            }`}
          >
            <Route size={15} aria-hidden />
            <span>{t("tabPackRoute")}</span>
          </button>
        </div>

        {tab === "pack" ? (
          <PackingRoutePanel service={service} />
        ) : (
          <>
            {/* Compact on-device privacy assurance */}
            <p className="mt-3.5 flex items-center gap-2 rounded-2xl bg-[#eaf6ee] px-3.5 py-2.5 text-[0.8rem] font-semibold leading-snug text-ok ring-1 ring-ok/12">
              <ShieldCheck size={16} className="shrink-0" aria-hidden />
              <span>{t("aiStatusOn")}</span>
            </p>

            {easy && !showAll ? (
              <EasyStep
                service={service}
                stateOf={stateOf}
                onTake={capture}
                onOpen={setOpenReq}
                allReady={allReady}
              />
            ) : (
              <section className="mt-4" aria-labelledby="doc-list-heading">
                <div className="flex items-baseline justify-between px-1">
                  <h2 id="doc-list-heading" className="text-[1.02rem] font-bold tracking-[-0.015em] text-ink">
                    {t("docListTitle")}
                  </h2>
                  <span className="text-[0.8rem] font-semibold text-ink-soft tabular" aria-live="polite">
                    {t("readyOf", { a: readyCount, b: total })}
                  </span>
                </div>

                <ul className="mt-3 space-y-2.5">
                  {service.requirements.map((r, idx) => {
                    const st = stateOf(r);
                    const savedMeta = vaultEntry?.docs[r.id];
                    const status: Status = st?.status ?? "empty";
                    const checkedBefore = !st && isVaultPassing(savedMeta);
                    const s = STATUS_STYLE[status];
                    const failing = ["retake", "mismatch", "expired", "nostamp"].includes(status);
                    const passing = status === "ready" || status === "manual";
                    const cardStyle =
                      status === "ready"
                        ? "bg-white ring-1 ring-ok/40 shadow-[0_8px_22px_-16px_rgba(21,128,61,0.38)]"
                        : status === "manual"
                          ? "bg-white ring-1 ring-[#6b533b]/25 shadow-[0_6px_18px_-14px_rgba(24,18,12,0.16)]"
                          : failing
                            ? "bg-[#fffaf7] ring-1 ring-brand/40 shadow-[0_6px_18px_-14px_rgba(242,84,27,0.22)]"
                            : "bg-white ring-1 ring-ink/[0.05] shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)]";

                    return (
                      <li key={r.id} className={`rounded-[20px] p-3.5 transition-colors ${cardStyle}`}>
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => (st ? setOpenReq(r) : capture(r))}
                            className="relative size-[56px] shrink-0 overflow-hidden rounded-[14px] bg-[#f5f4f1] ring-1 ring-ink/[0.05]"
                            aria-label={st ? `${pick(r.name)}: ${t(s.key)}` : `${t("takePhoto")}: ${pick(r.name)}`}
                          >
                            {st ? (
                              <Image src={st.photo} alt="" fill unoptimized className="object-cover" />
                            ) : (
                              <span className="grid h-full w-full place-items-center">
                                <DocTypeIcon type={r.type} />
                              </span>
                            )}
                            {status === "ready" && (
                              <span className="absolute bottom-1 right-1 grid size-5 place-items-center rounded-full bg-ok text-white ring-2 ring-white">
                                <Check size={12} strokeWidth={3} aria-hidden />
                              </span>
                            )}
                            {status === "checking" && (
                              <span className="absolute inset-0 grid place-items-center bg-white/75">
                                <Loader2 className="animate-spin text-ink" size={20} aria-hidden />
                              </span>
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <h3 className="text-[0.95rem] font-bold leading-snug text-ink">
                              <span className="mr-1 text-ink-soft/75 tabular">{idx + 1}.</span>
                              {pick(r.name)}
                            </h3>
                            <p className="mt-0.5 text-[0.81rem] leading-snug text-ink-soft">{pick(r.hint)}</p>
                            {checkedBefore && (
                              <p className="mt-1.5 text-[0.76rem] font-semibold leading-snug text-[#6b533b]">{t("checkedBefore")}</p>
                            )}

                            {/* Contextual inline citizen tool shortcuts */}
                            {r.type === "surat_pengantar_rt_rw" && (
                              <Link
                                href={`/tools/surat?service=${service.id}`}
                                className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#fff1ea] px-2.5 py-1 text-[0.72rem] font-bold text-brand-deep transition-colors hover:bg-[#ffe5d7]"
                              >
                                <FileText size={12} aria-hidden />
                                {t("shortcutDraftRt")}
                                <ChevronRight size={12} aria-hidden />
                              </Link>
                            )}
                            {r.type === "pas_foto" && (
                              <Link
                                href="/tools/foto"
                                className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#fff1ea] px-2.5 py-1 text-[0.72rem] font-bold text-brand-deep transition-colors hover:bg-[#ffe5d7]"
                              >
                                <ImageIcon size={12} aria-hidden />
                                {t("shortcutPasFoto")}
                                <ChevronRight size={12} aria-hidden />
                              </Link>
                            )}
                          </div>
                        </div>

                        {/* Sleek unified footer row: status on left, compact action(s) on right */}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.74rem] font-semibold ${s.pill}`}>
                            {status === "ready" && <Check size={12} aria-hidden />}
                            {status === "manual" && <Eye size={12} aria-hidden />}
                            {failing && <AlertTriangle size={12} aria-hidden />}
                            {status === "checking" && <Loader2 size={12} className="animate-spin" aria-hidden />}
                            {t(s.key)}
                          </span>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {st && st.status !== "checking" && (
                              <button
                                type="button"
                                onClick={() => setOpenReq(r)}
                                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#f5f4f1] px-3 text-[0.8rem] font-semibold text-ink transition-colors hover:bg-line"
                              >
                                <Eye size={14} aria-hidden />
                                <span>{t("viewDetails")}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => capture(r)}
                              disabled={status === "checking"}
                              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[0.82rem] font-bold transition-all active:scale-[0.97] disabled:opacity-50 ${
                                passing
                                  ? "bg-white text-ink ring-1 ring-ink/[0.1] hover:bg-paper"
                                  : failing
                                    ? "bg-brand text-white shadow-[0_6px_14px_-6px_rgba(242,84,27,0.7)] hover:bg-brand-deep"
                                    : "bg-ink text-white hover:bg-[#2a2f3a]"
                              }`}
                            >
                              {st ? <RotateCcw size={14} aria-hidden /> : <Camera size={14} aria-hidden />}
                              <span>{st ? (passing ? t("replace") : t("retake")) : t("takePhoto")}</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {easy && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mx-auto mt-4 min-h-[44px] rounded-full px-4 py-2 text-[0.88rem] font-semibold text-ink hover:bg-white"
              >
                {showAll ? t("easyShowStep") : t("easyShowAll")}
              </button>
            )}

            {/* Quiet Perpres 96/2018 note placed cleanly below the checklist */}
            <p className="mt-5 flex gap-2 rounded-2xl bg-white px-3.5 py-3 text-[0.78rem] leading-snug text-ink-soft ring-1 ring-ink/[0.05]">
              <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
              <span>{t("sampleList")}</span>
            </p>
          </>
        )}
      </main>

      {tab === "docs" && !(easy && !showAll && !allReady) && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[460px] border-t border-line bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 backdrop-blur-md">
          {allReady ? (
            <button
              type="button"
              onClick={() => {
                setTab("pack");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={PRIMARY}
            >
              <Route size={18} aria-hidden />
              {t("allReadyPackRoute")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTab("pack");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex h-14 w-full items-center justify-between gap-2 rounded-2xl bg-ink px-4 text-[0.94rem] font-semibold text-white transition-colors hover:bg-[#2a2f3a] active:scale-[0.99]"
            >
              <span className="inline-flex items-center gap-2">
                <Route size={17} className="text-[#ffd5bf]" aria-hidden />
                {t("openPackRoute")}
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[0.74rem] font-bold text-[#ffd5bf] tabular">
                {t("stillMissing", { n: total - readyCount })}
              </span>
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {camReq && (
        <CameraCapture
          req={camReq}
          title={pick(camReq.name)}
          onClose={() => setCamReq(null)}
          onCapture={(file) => {
            setCamReq(null);
            onFile(file);
          }}
          onGallery={() => {
            setCamReq(null);
            galleryRef.current?.click();
          }}
          onPlainCamera={() => {
            setCamReq(null);
            inputRef.current?.click();
          }}
        />
      )}

      {openReq && stateOf(openReq) && (
        <ResultSheet
          serviceId={service.id}
          req={openReq}
          state={stateOf(openReq)!}
          onClose={() => setOpenReq(null)}
          onRetake={() => {
            const target = openReq;
            setOpenReq(null);
            capture(target);
          }}
        />
      )}
    </div>
  );
}

function Meter({ label, value, pass, note }: { label: string; value: number; pass: boolean; note?: string }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(Math.max(4, Math.min(100, value))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <div>
      <div className="flex items-center justify-between text-[0.86rem] font-semibold">
        <span>{label}</span>
        <span className={pass ? "text-ok" : "text-warn"}>{pass ? <Check size={16} aria-label="pass" /> : <X size={16} aria-label="fail" />}</span>
      </div>
      <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${pass ? "bg-ok" : "bg-warn"}`}
          style={{ width: `${w}%` }}
        />
      </div>
      {note && <p className="mt-1 text-[0.82rem] leading-snug text-warn">{note}</p>}
    </div>
  );
}

function ResultSheet({
  serviceId,
  req,
  state,
  onClose,
  onRetake,
}: {
  serviceId: string;
  req: Requirement;
  state: ItemState;
  onClose: () => void;
  onRetake: () => void;
}) {
  const { t, pick } = useLang();
  const q = state.quality;
  const ai = "ai" in state ? state.ai : undefined;
  const closeRef = useRef<HTMLButtonElement>(null);

  useDialogBehavior(onClose, closeRef);

  const sharpPct = q ? Math.round((q.sharpness / (SHARPNESS_MIN * 3)) * 100) : 0;
  const lightPct = q ? (q.lightOk ? 100 : 25) : 0;
  const cutText = q?.cutSides.length ? t("qCut", { s: q.cutSides.map((s) => t(`side_${s}` as StringKey)).join(", ") }) : undefined;
  const expected = DOC_TYPE_LABEL[req.type];

  let message: { tone: "ok" | "info" | "warn" | "bad"; text: string } | null = null;
  if (state.status === "ready") message = { tone: "ok", text: t("st_ready") };
  if (state.status === "manual") {
    const why = ai?.reason;
    message = {
      tone: "info",
      text: why === "no_date" ? t("noDate") : why === "no_text_check" ? t("noTextCheck") : why === "reader_error" ? t("readerError") : t("manualExplain"),
    };
  }
  if (state.status === "mismatch") message = { tone: "bad", text: t("fixMismatch", { x: pick(expected) }) };
  if (state.status === "expired") {
    message = ai?.reason === "too_old" ? { tone: "bad", text: t("fixTooOld", { d: ai.issued ?? "" }) } : { tone: "bad", text: t("fixExpired", { d: ai?.expiry ?? "" }) };
  }
  if (state.status === "nostamp") message = { tone: "warn", text: t("fixNostamp") };
  if (state.status === "retake") message = { tone: "warn", text: t("st_retake") };

  const tone = {
    ok: "bg-ok-soft text-ok",
    info: "bg-[#f4efe8] text-[#6b533b] ring-1 ring-[#6b533b]/12",
    warn: "bg-warn-soft text-warn",
    bad: "bg-bad-soft text-bad",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={pick(req.name)}>
      <button type="button" aria-label={t("done")} onClick={onClose} className="fade-in absolute inset-0 bg-ink/45" />
      <div className="sheet-up relative max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[1.15rem] font-bold leading-tight">{pick(req.name)}</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="-mr-2 -mt-1 rounded-full p-2 text-ink-soft hover:bg-paper" aria-label={t("done")}>
            <X size={20} aria-hidden />
          </button>
        </div>

        <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-2xl bg-paper">
          <Image src={state.photo} alt="" fill unoptimized className="object-contain" />
          {state.status === "ready" && (
            <span className="absolute bottom-3 right-3">
              <Stamp size={110} sub={new Date().toLocaleDateString("id-ID")} />
            </span>
          )}
          {state.status === "checking" && (
            <span className="absolute inset-x-0 top-0 h-full" style={{ ["--scan-h" as string]: "100%" }}>
              <span className="scan-line block h-[3px] w-full bg-brand shadow-[0_0_12px_var(--color-brand)]" />
            </span>
          )}
        </div>

        {message && (
          <p className={`mt-4 rounded-2xl px-4 py-3 text-[0.92rem] font-semibold leading-snug ${tone[message.tone]}`} aria-live="polite">
            {message.text}
          </p>
        )}

        <section className="mt-5">
          <h3 className="text-[0.92rem] font-bold text-ink-soft">{t("onDevice")}</h3>
          {q ? (
            <div className="mt-3 space-y-3.5">
              <Meter label={t("qSharp")} value={sharpPct} pass={q.sharp} note={q.sharp ? undefined : t("qBlurry")} />
              <Meter label={t("qLight")} value={lightPct} pass={q.lightOk} note={q.lightOk ? undefined : t("qDark")} />
              <Meter label={t("qEdges")} value={q.cutSides.length ? 30 : 100} pass={q.cutSides.length === 0} note={cutText} />
            </div>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-[0.9rem] text-ink-soft">
              <Loader2 size={16} className="animate-spin" aria-hidden /> {t("st_checking")}
            </p>
          )}
        </section>

        {q?.ok && (
          <section className="mt-5 rounded-2xl bg-paper p-4">
            <h3 className="text-[0.92rem] font-bold text-ink-soft">{t("aiReader")}</h3>
            {state.status === "checking" ? (
              <p className="mt-2 flex items-center gap-2 text-[0.9rem] text-ink-soft">
                <Loader2 size={16} className="animate-spin" aria-hidden /> {t("st_checking")}
              </p>
            ) : ai?.detected ? (
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.9rem]">
                <dt className="text-ink-soft">{t("detected")}</dt>
                <dd className="font-semibold">
                  {ai.detected in DOC_TYPE_LABEL ? pick(DOC_TYPE_LABEL[ai.detected as DocType]) : ai.detected}
                </dd>
                {state.status === "mismatch" ? null : req.maxAgeDays ? (
                  <>
                    <dt className="text-ink-soft">{t("issuedOn")}</dt>
                    <dd className="font-semibold tabular">{ai.issued ?? t("none")}</dd>
                  </>
                ) : (
                  req.hasExpiry && (
                    <>
                      <dt className="text-ink-soft">{t("expiry")}</dt>
                      <dd className="font-semibold tabular">{ai.expiry ?? t("none")}</dd>
                    </>
                  )
                )}
                {req.needsStamp && (
                  <>
                    <dt className="text-ink-soft">{t("stamp")}</dt>
                    <dd className="font-semibold">{t("stampByOfficer")}</dd>
                  </>
                )}
              </dl>
            ) : (
              <p className="mt-2 text-[0.9rem] leading-snug text-ink-soft">{t("aiOff")}</p>
            )}
          </section>
        )}

        {state.status !== "checking" && isPassing(state) && (
          <Link
            href={`/tools/fotokopi?service=${serviceId}`}
            onClick={onClose}
            className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-[#fff1ea] px-4 py-3 text-[0.86rem] font-bold text-brand-deep transition-colors hover:bg-[#ffe5d7]"
          >
            <span className="inline-flex items-center gap-2">
              <Printer size={16} aria-hidden />
              {t("shortcutFotokopi")}
            </span>
            <ChevronRight size={16} aria-hidden />
          </Link>
        )}

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f5f4f1] font-semibold text-ink transition-colors hover:bg-line"
          >
            <RotateCcw size={18} aria-hidden />
            {t("retake")}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={state.status === "checking"}
            className="inline-flex h-14 flex-1 items-center justify-center rounded-2xl bg-ink font-semibold text-white transition-colors hover:bg-[#2a2f3a] disabled:opacity-50"
          >
            {t("done")}
          </button>
        </div>
      </div>
    </div>
  );
}

// Easy mode: one document at a time, big type, one big button, with safe back/next review.
function EasyStep({
  service,
  stateOf,
  onTake,
  onOpen,
  allReady,
}: {
  service: Service;
  stateOf: (r: Requirement) => ItemState | undefined;
  onTake: (r: Requirement) => void;
  onOpen: (r: Requirement) => void;
  allReady: boolean;
}) {
  const { t, pick } = useLang();
  const total = service.requirements.length;
  const firstPending = service.requirements.findIndex((r) => !isPassing(stateOf(r)));
  const [manualIdx, setManualIdx] = useState<number | null>(null);

  if (allReady && manualIdx === null) {
    return (
      <section className={`${CARD} bb-step-in mt-4 flex flex-col items-center p-7 text-center`}>
        <span className="grid size-20 place-items-center rounded-full bg-ok-soft text-ok">
          <Check size={40} strokeWidth={3} aria-hidden />
        </span>
        <h2 className="mt-4 text-[1.5rem] font-bold leading-tight">{t("easyAllDone")}</h2>
        <p className="mt-2 text-[1.05rem] text-ink-soft">{t("easyAllDoneBody")}</p>
        <button
          type="button"
          onClick={() => setManualIdx(0)}
          className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-[0.92rem] font-semibold text-ink hover:bg-line"
        >
          <Eye size={16} aria-hidden /> {t("easyViewResult")}
        </button>
      </section>
    );
  }

  const index = manualIdx !== null ? Math.max(0, Math.min(total - 1, manualIdx)) : Math.max(0, firstPending);
  const r = service.requirements[index];
  const st = stateOf(r);
  const status: Status = st?.status ?? "empty";
  const passing = isPassing(st);
  const failing = ["retake", "mismatch", "expired", "nostamp"].includes(status);

  return (
    <section key={r.id} className={`${CARD} bb-step-in mt-4 p-6`} aria-live="polite">
      <div className="flex gap-1.5" role="tablist" aria-label={t("easyStep", { n: index + 1, total })}>
        {service.requirements.map((x, i) => {
          const xDone = isPassing(stateOf(x));
          const active = i === index;
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`${i + 1}. ${pick(x.name)}`}
              onClick={() => setManualIdx(i)}
              className="group flex h-6 flex-1 items-center"
            >
              <span
                className={`h-2 w-full rounded-full transition-colors ${
                  active ? "bg-brand" : xDone ? "bg-ok" : "bg-line group-hover:bg-ink-soft/40"
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-[1rem] font-semibold text-ink-soft tabular">{t("easyStep", { n: index + 1, total })}</p>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.8rem] font-semibold ${STATUS_STYLE[status].pill}`}>
          {status === "ready" && <Check size={13} aria-hidden />}
          {status === "manual" && <Eye size={13} aria-hidden />}
          {failing && <AlertTriangle size={13} aria-hidden />}
          {t(STATUS_STYLE[status].key)}
        </span>
      </div>

      <h2 className="mt-2 text-[1.55rem] font-bold leading-tight">{pick(r.name)}</h2>
      <p className="mt-2.5 text-[1.06rem] leading-relaxed text-ink/90">{pick(r.hint)}</p>

      {st && status !== "checking" && (
        <button
          type="button"
          onClick={() => onOpen(r)}
          className={`mt-4 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
            failing ? "bg-warn-soft text-warn" : "bg-paper text-ink hover:bg-line"
          }`}
        >
          <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white">
            <Image src={st.photo} alt="" fill unoptimized className="object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.95rem] font-bold">{t(STATUS_STYLE[status].key)}</span>
            <span className="block text-[0.84rem] opacity-85">{t("easyViewResult")}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 opacity-70" aria-hidden />
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          setManualIdx(null);
          onTake(r);
        }}
        disabled={status === "checking"}
        className={`mt-5 inline-flex h-[64px] w-full items-center justify-center gap-3 rounded-2xl text-[1.15rem] font-semibold transition-colors disabled:opacity-60 ${
          passing
            ? "bg-ink text-white hover:bg-[#2a2f3a]"
            : "bg-brand text-white shadow-[0_8px_20px_-8px_rgba(242,84,27,0.7)] hover:bg-brand-deep"
        }`}
      >
        {status === "checking" ? <Loader2 size={23} className="animate-spin" aria-hidden /> : passing ? <RotateCcw size={22} aria-hidden /> : <Camera size={23} aria-hidden />}
        {failing ? t("retake") : passing ? t("replace") : t("easyTake")}
      </button>

      {total > 1 && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setManualIdx(index - 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-[0.92rem] font-semibold text-ink hover:bg-paper disabled:opacity-35"
          >
            <ChevronLeft size={18} aria-hidden /> {t("easyPrev")}
          </button>
          <button
            type="button"
            disabled={index === total - 1 && !allReady}
            onClick={() => (index === total - 1 && allReady ? setManualIdx(null) : setManualIdx(Math.min(total - 1, index + 1)))}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-[0.92rem] font-semibold text-ink hover:bg-paper disabled:opacity-35"
          >
            {index === total - 1 && allReady ? t("done") : t("easyNext")} <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}
