"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X, ImageIcon, Zap, ZapOff, Camera, TriangleAlert } from "lucide-react";
import { checkQuality, grabVisible, type QualityResult } from "@/lib/quality";
import { useLang, type StringKey } from "@/lib/i18n";
import { useDialogBehavior } from "@/lib/browser";
import type { Requirement } from "@/lib/services";

// Live viewfinder: a frame guide, real-time checks (sharpness, light, cut-off
// edges) on the visible video area, and automatic capture when it looks good.
// Frames are analysed in this page only; nothing is uploaded from here.

const TICK_MS = 350;
const READY_TICKS = 3; // about one second of steady "good"
const LANDSCAPE = new Set(["ktp_el", "kartu_keluarga"]);

type Props = {
  req: Requirement;
  title: string;
  onCapture: (file: File) => void;
  onClose: () => void;
  onGallery: () => void;
  onPlainCamera: () => void;
};

export function CameraCapture({ req, title, onCapture, onClose, onGallery, onPlainCamera }: Props) {
  const { t } = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const doneRef = useRef(false);
  const [error, setError] = useState(false);
  const [live, setLive] = useState(false);
  const [result, setResult] = useState<QualityResult | null>(null);
  const [steady, setSteady] = useState(0);
  const [torch, setTorch] = useState<boolean | null>(null); // null = unsupported
  const landscape = LANDSCAPE.has(req.type);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }, []);

  const shoot = useCallback(() => {
    const video = videoRef.current;
    const box = boxRef.current;
    if (!video || !box || doneRef.current) return;
    const canvas = grabVisible(video, box.getBoundingClientRect(), 1800);
    if (!canvas) return;
    doneRef.current = true;
    navigator.vibrate?.(20);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          doneRef.current = false;
          return;
        }
        stop();
        onCapture(new File([blob], "document.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92,
    );
  }, [onCapture, stop]);

  // Open the camera.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        const caps = (stream.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as { torch?: boolean };
        if (caps.torch) setTorch(false);
        setLive(true);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, [stop]);

  // Analyse the visible area a few times per second.
  useEffect(() => {
    if (!live) return;
    let ticks = 0;
    const id = setInterval(() => {
      const video = videoRef.current;
      const box = boxRef.current;
      if (!video || !box || doneRef.current) return;
      const canvas = grabVisible(video, box.getBoundingClientRect(), 640);
      if (!canvas) return;
      const r = checkQuality(canvas);
      setResult(r);
      ticks = r.ok ? ticks + 1 : 0;
      setSteady(ticks);
      if (ticks >= READY_TICKS) shoot();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [live, shoot]);

  useDialogBehavior(onClose);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || torch === null) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {}
  }

  // One clear instruction at a time.
  let hint: { key: StringKey; tone: "info" | "warn" | "ok"; vars?: Record<string, string> } = { key: "camHint", tone: "info" };
  if (result) {
    if (result.ok) hint = { key: "camPerfect", tone: "ok" };
    else if (!result.lightOk) hint = { key: "qDark", tone: "warn" };
    else if (result.cutSides.length) hint = { key: "qCut", tone: "warn", vars: { s: result.cutSides.map((s) => t(`side_${s}` as StringKey)).join(", ") } };
    else if (!result.sharp) hint = { key: "camHold", tone: "warn" };
  }
  const ready = result?.ok ?? false;
  const C = 2 * Math.PI * 36;

  return (
    <div className="fixed inset-0 z-[80] flex justify-center bg-black" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={boxRef} className="relative h-full w-full max-w-[460px] overflow-hidden bg-black">
        <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />

        {/* shade outside the guide frame */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className={`relative rounded-[18px] shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] ${landscape ? "w-[88%]" : "w-[70%]"}`}
            style={{ aspectRatio: landscape ? "1.55" : "0.72" }}
          >
            {(["tl", "tr", "bl", "br"] as const).map((c) => (
              <span
                key={c}
                className={`absolute size-8 border-[4px] transition-colors duration-200 ${ready ? "border-ok" : "border-white"} ${
                  c === "tl" ? "-left-0.5 -top-0.5 rounded-tl-[18px] border-b-0 border-r-0" : ""
                } ${c === "tr" ? "-right-0.5 -top-0.5 rounded-tr-[18px] border-b-0 border-l-0" : ""} ${
                  c === "bl" ? "-bottom-0.5 -left-0.5 rounded-bl-[18px] border-r-0 border-t-0" : ""
                } ${c === "br" ? "-bottom-0.5 -right-0.5 rounded-br-[18px] border-l-0 border-t-0" : ""}`}
              />
            ))}
            <span className="absolute inset-x-3 -bottom-8 text-center text-[0.78rem] font-medium text-white/85 drop-shadow">
              {landscape ? t("camFrameLandscape") : t("camFramePortrait")}
            </span>
          </div>
        </div>

        {/* top bar */}
        <div className="absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/75 to-transparent px-4 pb-6 pt-[max(env(safe-area-inset-top),12px)] text-white">
          <button type="button" onClick={onClose} aria-label={t("camClose")} className="grid size-11 place-items-center rounded-full bg-white/20 hover:bg-white/30">
            <X size={21} aria-hidden />
          </button>
          <span className="min-w-0 flex-1 truncate text-[1rem] font-semibold">{title}</span>
          {torch !== null && (
            <button
              type="button"
              onClick={toggleTorch}
              aria-pressed={torch}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[0.84rem] font-semibold ${torch ? "bg-white text-ink" : "bg-white/20 hover:bg-white/30"}`}
            >
              {torch ? <Zap size={16} aria-hidden /> : <ZapOff size={16} aria-hidden />}
              {t("camTorch")}
            </button>
          )}
        </div>

        {/* live instruction */}
        {live && (
          <div className="pointer-events-none absolute inset-x-0 top-[calc(max(env(safe-area-inset-top),12px)+64px)] flex justify-center px-6">
            <p
              aria-live="polite"
              className={`max-w-[34ch] rounded-2xl px-4 py-2.5 text-center text-[0.9rem] font-semibold leading-snug shadow-lg ${
                hint.tone === "ok" ? "bg-ok text-white" : hint.tone === "warn" ? "bg-warn-soft text-warn" : "bg-black/70 text-white"
              }`}
            >
              {t(hint.key, hint.vars)}
            </p>
          </div>
        )}

        {/* bottom controls */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 bg-gradient-to-t from-black/85 to-transparent px-6 pb-[max(env(safe-area-inset-bottom),22px)] pt-14 text-white">
          <p className="text-center text-[0.8rem] font-medium text-white/85">{t("camTapManual")}</p>
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
            <button type="button" onClick={onGallery} className="inline-flex min-h-[44px] items-center gap-2 justify-self-start rounded-full bg-white/15 px-3.5 py-2 text-[0.82rem] font-semibold hover:bg-white/25">
              <ImageIcon size={17} aria-hidden /> {t("camGallery")}
            </button>
            <button
              type="button"
              onClick={shoot}
              disabled={!live}
              aria-label={t("camCapture")}
              className="relative grid size-[78px] place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-40"
            >
              <svg viewBox="0 0 80 80" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
                <circle
                  cx="40"
                  cy="40"
                  r="36"
                  fill="none"
                  stroke="#3ddc84"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - Math.min(1, steady / READY_TICKS))}
                  style={{ transition: "stroke-dashoffset 300ms linear" }}
                />
              </svg>
              <span className={`grid size-[58px] place-items-center rounded-full transition-colors ${ready ? "bg-ok" : "bg-white"}`}>
                <Camera size={24} className={ready ? "text-white" : "text-ink"} aria-hidden />
              </span>
            </button>
            <span />
          </div>
        </div>

        {error && (
          <div className="absolute inset-0 grid place-items-center bg-black/85 p-6">
            <div className="w-full rounded-[24px] bg-white p-6 text-ink">
              <span className="grid size-12 place-items-center rounded-full bg-warn-soft text-warn">
                <TriangleAlert size={24} aria-hidden />
              </span>
              <h2 className="mt-3 text-[1.15rem] font-bold">{t("camErrTitle")}</h2>
              <p className="mt-1 text-[0.92rem] leading-relaxed text-ink-soft">{t("camErrBody")}</p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button type="button" onClick={onPlainCamera} className="h-12 rounded-2xl bg-brand font-semibold text-white">
                  {t("camTakePlain")}
                </button>
                <button type="button" onClick={onGallery} className="h-12 rounded-2xl bg-paper font-semibold">
                  {t("camGallery")}
                </button>
                <button type="button" onClick={onClose} className="h-11 rounded-2xl text-[0.9rem] font-semibold text-ink-soft">
                  {t("camClose")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
