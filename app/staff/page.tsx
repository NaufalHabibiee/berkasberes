"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, Check, Eye, Loader2, ShieldAlert, ShieldCheck, CalendarX2 } from "lucide-react";
import { useServiceLookup } from "@/components/Requirements";
import { useLang } from "@/lib/i18n";
import { TopBar, PRIMARY, HERO, CARD } from "@/components/ui";

type Payload = { c: string; s: string; t: string; o: string; i: [string, "ready" | "manual"][]; x: number };
type Result = { ok: true; payload: Payload } | { ok: false; reason: string };

function extractToken(text: string): string {
  const s = text.trim();
  const hash = s.indexOf("#t=");
  if (hash >= 0) return s.slice(hash + 3);
  const q = s.match(/[?&]t=([^&#]+)/);
  if (q) return decodeURIComponent(q[1]);
  return s;
}

export default function StaffPage() {
  const { t, pick, lang } = useLang();
  const getService = useServiceLookup();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [decision, setDecision] = useState<"accepted" | "returned" | null>(null);
  const [checkedOriginals, setCheckedOriginals] = useState<Set<string>>(() => new Set());
  const [todayWib, setTodayWib] = useState("");

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  const verify = useCallback(
    async (raw: string) => {
      const token = extractToken(raw);
      if (!token) return;
      stop();
      setBusy(true);
      setDecision(null);
      setCheckedOriginals(new Set());
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token }),
        });
        setTodayWib(new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10));
        setResult((await res.json()) as Result);
      } catch {
        setResult({ ok: false, reason: "network" });
      } finally {
        setBusy(false);
      }
    },
    [stop],
  );

  // Opened from a resident's QR with a normal phone camera: token is in the hash.
  useEffect(() => {
    if (window.location.hash.startsWith("#t=")) {
      const token = window.location.hash.slice(3);
      history.replaceState(null, "", "/staff");
      // Runs once on arrival from a scanned QR link; verify() updates state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      verify(token);
    }
    return stop;
  }, [verify, stop]);

  async function start() {
    setCamError(false);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setScanning(true);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const tick = () => {
        if (!streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
          if (code?.data) {
            navigator.vibrate?.(60);
            verify(code.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCamError(true);
      stop();
    }
  }

  const locale = lang === "id" ? "id-ID" : "en-GB";

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} rounded-b-[28px] pb-5`}>
        <TopBar back="/" onDark />
        <section className="px-5 pt-1">
          <p className="text-[0.76rem] font-bold uppercase tracking-wider text-[#ffd5bf]">{t("staffBadge")}</p>
          <h1 className="mt-0.5 text-[1.48rem] font-extrabold leading-tight tracking-[-0.02em] text-white">{t("staffTitle")}</h1>
          <p className="mt-1 text-[0.86rem] leading-snug text-white/75">{t("staffIntro")}</p>
        </section>
      </div>

      <main className="flex flex-1 flex-col px-4 pb-10 pt-4">
        {!result && (
          <>
            <div className="relative aspect-square overflow-hidden rounded-[26px] bg-ink shadow-[0_14px_34px_-16px_rgba(24,18,12,0.35)] ring-1 ring-ink/10">
              <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${scanning ? "" : "opacity-0"}`} />
              {scanning ? (
                <div className="pointer-events-none absolute inset-[14%]" style={{ ["--scan-h" as string]: "100%" }}>
                  <span className="absolute left-0 top-0 size-8 rounded-tl-2xl border-l-4 border-t-4 border-brand" />
                  <span className="absolute right-0 top-0 size-8 rounded-tr-2xl border-r-4 border-t-4 border-brand" />
                  <span className="absolute bottom-0 left-0 size-8 rounded-bl-2xl border-b-4 border-l-4 border-brand" />
                  <span className="absolute bottom-0 right-0 size-8 rounded-br-2xl border-b-4 border-r-4 border-brand" />
                  <span className="scan-line block h-[3px] w-full bg-brand shadow-[0_0_14px_var(--color-brand)]" />
                </div>
              ) : (
                <button type="button" onClick={start} className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
                  <span className="grid size-16 place-items-center rounded-full bg-brand/20 text-[#ffd5bf] ring-1 ring-brand/40">
                    <Camera size={28} aria-hidden />
                  </span>
                  <span className="text-[0.98rem] font-bold">{t("startCamera")}</span>
                </button>
              )}
              {busy && (
                <div className="absolute inset-0 grid place-items-center bg-ink/60">
                  <Loader2 className="animate-spin text-white" size={30} aria-hidden />
                </div>
              )}
            </div>
            {scanning && (
              <button type="button" onClick={stop} className="mt-3 inline-flex items-center gap-2 self-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm ring-1 ring-ink/[0.06] hover:bg-paper">
                <CameraOff size={16} aria-hidden /> {t("stopCamera")}
              </button>
            )}
            {camError && (
              <p className="mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-[0.88rem] font-semibold text-warn ring-1 ring-warn/15" role="alert">
                {t("cameraBlocked")}
              </p>
            )}

            <form
              className={`${CARD} mt-4 flex flex-col gap-2.5 p-4`}
              onSubmit={(e) => {
                e.preventDefault();
                verify(input);
              }}
            >
              <label htmlFor="token" className="text-[0.88rem] font-bold text-ink">
                {t("pasteLabel")}
              </label>
              <div className="flex gap-2">
                <input
                  id="token"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-xl bg-[#f5f4f1] px-3 text-[0.92rem] ring-1 ring-ink/[0.06] focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand"
                  autoComplete="off"
                />
                <button type="submit" disabled={!input.trim() || busy} className="h-11 rounded-xl bg-ink px-4 text-[0.88rem] font-bold text-white transition-colors hover:bg-[#2a2f3a] disabled:opacity-40">
                  {t("verify")}
                </button>
              </div>
            </form>
          </>
        )}

        {result && !result.ok && (
          <section className="fade-in rounded-[26px] bg-bad-soft p-5 ring-1 ring-bad/20" role="alert">
            <ShieldAlert className="text-bad" size={32} aria-hidden />
            <p className="mt-2 text-[1.02rem] font-bold leading-snug text-bad">{t("invalidSig")}</p>
          </section>
        )}

        {result?.ok &&
          (() => {
            const p = result.payload;
            const service = getService(p.s);
            const when = new Date(p.t);
            const slotDay = new Date(when.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
            const allChecked = checkedOriginals.size === p.i.length;
            return (
              <section className="fade-in overflow-hidden rounded-[26px] bg-white shadow-[0_14px_34px_-16px_rgba(24,18,12,0.22)] ring-1 ring-ink/[0.06]">
                <div className="flex items-center justify-between gap-3 bg-ok-soft px-5 py-3.5 text-ok">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck size={24} aria-hidden />
                    <p className="text-[1.02rem] font-bold">{t("validSig")}</p>
                  </div>
                  <span className="rounded-xl bg-white/85 px-2.5 py-1 text-[0.86rem] font-extrabold text-ink tabular">{p.c}</span>
                </div>

                {service && (
                  <div className="relative overflow-hidden bg-[linear-gradient(155deg,#2c1409_0%,#1c0d07_100%)] px-5 py-3.5 text-white">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-brand" />
                    <p className="text-[1.12rem] font-extrabold leading-tight">{pick(service.output)}</p>
                    <p className="mt-0.5 text-[0.86rem] font-semibold text-[#ffd5bf]">
                      {when.toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}
                    </p>
                  </div>
                )}

                {todayWib && slotDay !== todayWib && (
                  <p className="flex items-center gap-2 bg-warn-soft px-5 py-2.5 text-[0.86rem] font-semibold text-warn">
                    <CalendarX2 size={16} aria-hidden /> {t("wrongDay")}
                  </p>
                )}

                <div className="px-5 pt-4">
                  <div className="flex items-center justify-between gap-2 text-[0.8rem]">
                    <span className="font-semibold text-ink-soft">{t("staffCheckHint")}</span>
                    <span className={`shrink-0 font-bold tabular ${allChecked ? "text-ok" : "text-brand-deep"}`}>
                      {t("staffVerifiedCount", { a: checkedOriginals.size, b: p.i.length })}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f0ede8]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${allChecked ? "bg-ok" : "bg-brand"}`}
                      style={{ width: `${p.i.length ? (checkedOriginals.size / p.i.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <ul className="space-y-1.5 px-4 py-3">
                  {[...p.i]
                    .sort((a, b) => (a[1] === b[1] ? 0 : a[1] === "manual" ? -1 : 1))
                    .map(([id, st]) => {
                      const r = service?.requirements.find((x) => x.id === id);
                      const checked = checkedOriginals.has(id);
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => {
                              setCheckedOriginals((prev) => {
                                const next = new Set(prev);
                                if (next.has(id)) next.delete(id);
                                else next.add(id);
                                return next;
                              });
                            }}
                            className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.92rem] transition-colors ${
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
                            <span className={`min-w-0 flex-1 font-medium ${checked ? "text-ink/75" : "text-ink"}`}>{r ? pick(r.name) : id}</span>
                            {st === "manual" ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f4efe8] px-2.5 py-1 text-[0.74rem] font-semibold text-[#6b533b] ring-1 ring-[#6b533b]/12">
                                <Eye size={12} aria-hidden /> {t("checkByHand")}
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-[0.74rem] font-semibold text-ok">
                                <Check size={12} aria-hidden /> {t("autoChecked")}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                </ul>

                <div className="border-t border-line p-5">
                  <p className="mb-3 text-[0.88rem] font-semibold text-ink-soft">{t("decision")}</p>
                  {decision ? (
                    <p className={`rounded-2xl px-4 py-3 text-[0.94rem] font-bold ${decision === "accepted" ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`} aria-live="polite">
                      {decision === "accepted" ? t("accepted") : t("returned")}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDecision("returned")}
                        className="h-13 rounded-2xl bg-[#f5f4f1] font-bold text-ink ring-1 ring-ink/[0.08] transition-colors hover:bg-warn-soft hover:text-warn"
                      >
                        {t("returnFile")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision("accepted")}
                        className="h-13 rounded-2xl bg-ok font-bold text-white shadow-[0_8px_18px_-8px_rgba(21,128,61,0.55)] transition-all hover:brightness-110"
                      >
                        {t("accept")}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setInput("");
              setDecision(null);
              setCheckedOriginals(new Set());
            }}
            className={`${PRIMARY} mt-5`}
          >
            {t("scanAnother")}
          </button>
        )}
      </main>
    </div>
  );
}
