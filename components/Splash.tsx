"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useLang, type StringKey } from "@/lib/i18n";

// Minimalist editorial Intro (brand orange + inverted white animated logo) + 3-slide Welcome.
// Plays once per browser session (an inline script in layout.tsx adds `bb-seen`
// before first paint if already viewed or on /staff & /poster). Can also be
// replayed anytime from Display & Help settings via the `bb-replay-welcome` event.

const EXIT_MS = 320;

const SLIDES: {
  img: string;
  bg: string;
  accent: string;
  line1: StringKey;
  line2: StringKey;
  sub: StringKey;
}[] = [
  {
    img: "/welcome/slide-1.jpg",
    bg: "#260d05",
    accent: "#ffd5bf",
    line1: "w1a",
    line2: "w1b",
    sub: "w1sub",
  },
  {
    img: "/welcome/slide-2.jpg",
    bg: "#13171e",
    accent: "#ffd5bf",
    line1: "w2a",
    line2: "w2b",
    sub: "w2sub",
  },
  {
    img: "/welcome/slide-3.jpg",
    bg: "#1e0d07",
    accent: "#ffd5bf",
    line1: "w3a",
    line2: "w3b",
    sub: "w3sub",
  },
];

export function Splash() {
  const { t, lang, setLang } = useLang();
  const [phase, setPhase] = useState<"intro" | "welcome" | "exit" | "gone">("intro");
  const [step, setStep] = useState(0);
  const [taps, setTaps] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem("bb-splash", "1");
    } catch {}
    document.documentElement.classList.add("bb-seen");
    setPhase("exit");
    if (exitTimer.current) clearTimeout(exitTimer.current);
    exitTimer.current = setTimeout(() => setPhase("gone"), EXIT_MS);
  }, []);

  const enterSlides = useCallback(() => {
    navigator.vibrate?.(12);
    setStep(0);
    setPhase("welcome");
  }, []);

  const tapLogo = useCallback(() => {
    navigator.vibrate?.(16);
    setTaps((n) => n + 1);
  }, []);

  // Initial mount: hide if already seen this session.
  useEffect(() => {
    const html = document.documentElement;
    if (html.classList.contains("bb-seen")) {
      const id = setTimeout(() => setPhase("gone"), 0);
      return () => clearTimeout(id);
    }
  }, []);

  // Allow replaying from Settings -> "Replay intro & welcome screen".
  useEffect(() => {
    const onReplay = () => {
      document.documentElement.classList.remove("bb-seen");
      setStep(0);
      setTaps(0);
      setPhase("intro");
    };
    window.addEventListener("bb-replay-welcome", onReplay);
    return () => window.removeEventListener("bb-replay-welcome", onReplay);
  }, []);

  // Lock body scroll & handle keyboard navigation while splash/welcome is visible.
  useEffect(() => {
    if (phase === "gone") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finish();
        return;
      }
      if (phase === "intro") {
        if (e.key === "ArrowRight" || e.key === "Enter") {
          enterSlides();
        }
        return;
      }
      if (phase !== "welcome") return;
      if (e.key === "ArrowRight") {
        if (step < SLIDES.length - 1) setStep((s) => s + 1);
        else finish();
      } else if (e.key === "ArrowLeft") {
        if (step > 0) setStep((s) => s - 1);
        else setPhase("intro");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, step, finish, enterSlides]);

  useEffect(() => {
    return () => {
      if (exitTimer.current) clearTimeout(exitTimer.current);
    };
  }, []);

  // Smooth 60fps pointer tilt for the logo mark without React re-renders.
  const onStageMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 18;
    const rx = (0.5 - ny) * 15;
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };

  const resetStage = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  if (phase === "gone") return null;

  const current = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const next = () => {
    if (isLast) finish();
    else setStep((s) => s + 1);
  };

  return (
    <div
      className={`bb-splash fixed inset-0 z-[100] flex justify-center transition-colors duration-500 ${
        phase === "intro" ? "bg-[#c83907]" : "bg-[#14171e]"
      } ${phase === "exit" ? "bb-exit" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="BerkasBeres"
    >
      <div
        className={`relative flex h-full w-full max-w-[460px] flex-col overflow-hidden transition-colors duration-500 ${
          phase === "intro" ? "bb-intro-orange" : ""
        }`}
        style={{ backgroundColor: phase === "intro" ? "#f2541b" : current.bg }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return;
          const touch = e.changedTouches[0];
          if (!touch) return;
          const dx = touch.clientX - touchStart.current.x;
          const dy = touch.clientY - touchStart.current.y;
          touchStart.current = null;

          if (phase === "intro") {
            if (dx < -48 || (dy < -64 && Math.abs(dy) > Math.abs(dx))) enterSlides();
            return;
          }
          if (phase === "welcome") {
            if (dx < -48) next();
            else if (dx > 48) {
              if (step > 0) setStep((s) => s - 1);
              else setPhase("intro");
            }
          }
        }}
      >
        {/* Preloaded full-bleed studio photographic backdrops for Slides 1-3 */}
        {SLIDES.map((s, idx) => {
          const active = phase !== "intro" && idx === step;
          return (
            <div
              key={s.img}
              aria-hidden
              className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out ${
                active ? "opacity-100" : "opacity-0"
              }`}
            >
              <Image
                src={s.img}
                alt=""
                fill
                priority
                unoptimized
                className={`object-cover object-bottom transition-transform duration-[900ms] ease-out ${
                  active ? "scale-100" : "scale-[1.04]"
                }`}
              />
              {/* Quiet top & bottom editorial scrims for razor-sharp typography */}
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,10,10,0.46)_0%,rgba(12,10,10,0.12)_38%,rgba(12,10,10,0)_60%,rgba(12,10,10,0.52)_100%)]" />
            </div>
          );
        })}

        {/* Phase 1: Vibrant Brand-Orange Intro with Inverted High-Contrast Logo */}
        {phase === "intro" ? (
          <>
            {/* Minimal top bar: ID / EN + Skip */}
            <header className="relative z-10 flex items-center justify-between px-6 pt-[max(env(safe-area-inset-top),20px)] text-white">
              <div
                role="group"
                aria-label="Language"
                className="flex rounded-full bg-black/15 p-1 text-[0.76rem] font-bold ring-1 ring-white/18 backdrop-blur-sm"
              >
                {(["id", "en"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    className={`min-h-[32px] min-w-[36px] rounded-full px-2.5 transition-colors ${
                      lang === l ? "bg-white text-[#c93807]" : "text-white/90 hover:text-white"
                    }`}
                  >
                    {l === "id" ? "ID" : "EN"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={finish}
                className="inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[0.88rem] font-semibold text-white/90 transition-colors hover:text-white"
              >
                {t("skip")}
              </button>
            </header>

            {/* Centered choreographed inverted logo + kinetic wordmark */}
            <div
              ref={stageRef}
              onPointerMove={onStageMove}
              onPointerLeave={resetStage}
              className="relative z-10 flex flex-1 flex-col items-center justify-center px-8 text-center"
              style={
                {
                  perspective: "820px",
                  ["--rx" as string]: "0deg",
                  ["--ry" as string]: "0deg",
                } as CSSProperties
              }
            >
              <div className="relative flex items-center justify-center">
                {/* Crisp circular rubber-stamp impression on logo tap */}
                {taps > 0 && (
                  <svg
                    key={`seal-${taps}`}
                    width="208"
                    height="208"
                    viewBox="0 0 120 120"
                    aria-hidden
                    className="bb-stamp-seal pointer-events-none absolute"
                  >
                    <defs>
                      <path id="intro-seal-arc" d="M 60,60 m -46,0 a 46,46 0 1,1 92,0 a 46,46 0 1,1 -92,0" />
                    </defs>
                    <circle cx="60" cy="60" r="56" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.55" />
                    <text fill="#ffffff" fillOpacity="0.82" fontSize="7.4" fontWeight="700" letterSpacing="3.2">
                      <textPath href="#intro-seal-arc" startOffset="0">
                        BERKASBERES · SIAP · BERKASBERES · SIAP ·
                      </textPath>
                    </text>
                  </svg>
                )}

                {/* Double concentric crisp white hairline ripples */}
                <span
                  key={`ring1-${taps}`}
                  aria-hidden
                  className={`${
                    taps > 0 ? "bb-intro-ring-tap" : "bb-intro-ring"
                  } pointer-events-none absolute size-[110px] rounded-[30px] border-[1.5px] border-white/75`}
                />
                <span
                  key={`ring2-${taps}`}
                  aria-hidden
                  className={`${
                    taps > 0 ? "bb-intro-ring-tap-2" : "bb-intro-ring-2"
                  } pointer-events-none absolute size-[110px] rounded-[30px] border border-white/45`}
                />

                {/* Tactile inverted white tile so logo pops cleanly against brand orange */}
                <div className="bb-logo-tile relative">
                  <button
                    type="button"
                    onClick={tapLogo}
                    aria-label="BerkasBeres"
                    className="group relative block rounded-[30px] p-[5px] ring-1 ring-white/35 transition-transform duration-200 ease-out active:scale-[0.92]"
                    style={{
                      transform: "rotateX(var(--rx)) rotateY(var(--ry))",
                    }}
                  >
                    <div className="relative overflow-hidden rounded-[26px] bg-white shadow-[0_26px_52px_-14px_rgba(92,20,0,0.52),0_6px_16px_-6px_rgba(92,20,0,0.28)] transition-shadow duration-300 group-hover:shadow-[0_30px_58px_-12px_rgba(92,20,0,0.6),0_8px_18px_-6px_rgba(92,20,0,0.3)]">
                      {/* Diagonal gloss sheen sweeping across the white ceramic tile */}
                      <span
                        key={`glint-${taps}`}
                        aria-hidden
                        className="bb-tile-glint pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.85),transparent)]"
                      />
                      <svg key={`logo-${taps}`} width="104" height="104" viewBox="0 0 32 32" aria-hidden>
                        <rect width="32" height="32" rx="8" fill="#FFFFFF" />
                        <path
                          className="bb-logo-sheet"
                          d="M11.6 6.2h6.8L23.8 11.6v11.2a3 3 0 0 1-3 3h-9.2a3 3 0 0 1-3-3V9.2a3 3 0 0 1 3-3Z"
                          fill="#F2541B"
                        />
                        <path
                          className="bb-logo-fold"
                          d="M17.8 5.6v4.1a2.3 2.3 0 0 0 2.3 2.3h4.3"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2.1"
                          strokeLinejoin="round"
                        />
                        <path
                          className="bb-logo-check"
                          d="m11.8 16.9 3.6 3.6 9.2-9.2"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2.8"
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                        />
                      </svg>
                    </div>
                  </button>
                </div>
              </div>

              <div className="mt-7 overflow-hidden">
                <h1 className="bb-word-curtain text-[2.15rem] font-extrabold leading-tight tracking-[-0.035em] text-white">
                  BerkasBeres
                </h1>
              </div>
              <span className="bb-rule-draw mt-3 h-[2px] w-9 rounded-full bg-white/45" aria-hidden />
              <p className="bb-sub-rise mt-3 max-w-[26ch] text-[0.98rem] font-medium leading-relaxed text-white/92">
                {t("tagline")}
              </p>
            </div>

            {/* Clean ivory CTA anchored in exact same position as Slides 1-3 */}
            <footer className="relative z-10 px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-2">
              <button
                type="button"
                onClick={enterSlides}
                className="inline-flex h-[56px] w-full items-center justify-center gap-2.5 rounded-[18px] bg-[#fffdf9] px-6 text-[1.02rem] font-bold text-[#1c1f26] shadow-[0_16px_34px_-12px_rgba(92,20,0,0.45)] transition-[transform,background-color] hover:bg-white active:scale-[0.985]"
              >
                <span>{t("introCta")}</span>
                <ArrowRight size={19} strokeWidth={2.4} className="bb-cta-arrow" aria-hidden />
              </button>
              <p className="mt-2.5 text-center text-[0.76rem] font-medium text-white/75">{t("introHint")}</p>
            </footer>
          </>
        ) : (
          /* Phase 2: 3-slide Minimalist Editorial Welcome Screen */
          <>
            {/* Top navigation bar: 01 / 03 + 3-segment progress + Skip */}
            <header className="relative z-10 flex items-center gap-3 px-6 pt-[max(env(safe-area-inset-top),20px)] text-white">
              <span className="text-[0.82rem] font-semibold tracking-wider text-white/85 tabular">
                0{step + 1} <span className="text-white/45">/ 0{SLIDES.length}</span>
              </span>
              <div className="flex flex-1 items-center gap-1.5" role="tablist" aria-label="Welcome slides">
                {SLIDES.map((s, idx) => (
                  <button
                    key={s.img}
                    type="button"
                    role="tab"
                    aria-selected={idx === step}
                    aria-label={`0${idx + 1} / 0${SLIDES.length}`}
                    onClick={() => setStep(idx)}
                    className="flex h-6 flex-1 items-center"
                  >
                    <span
                      className={`h-[3px] w-full rounded-full transition-colors duration-300 ${
                        idx === step ? "bg-[#ffd5bf]" : idx < step ? "bg-white/60" : "bg-white/25"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={finish}
                className="inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[0.88rem] font-semibold text-white/90 transition-colors hover:text-white"
              >
                {t("skip")}
              </button>
            </header>

            {/* Editorial two-tone headline + calm subtitle in upper clean zone */}
            <section key={step} className="bb-welcome-copy relative z-10 px-6 pt-6 text-white">
              <h1 className="text-[2.35rem] font-extrabold leading-[1.06] tracking-[-0.03em]">
                <span className="block text-white">{t(current.line1)}</span>
                <span className="block" style={{ color: current.accent }}>
                  {t(current.line2)}
                </span>
              </h1>
              <p className="mt-3.5 max-w-[32ch] text-[0.98rem] font-medium leading-relaxed text-white/85">
                {t(current.sub)}
              </p>
            </section>

            {/* Open middle stage lets the tactile studio hero visual shine */}
            <div className="flex-1" aria-hidden />

            {/* Clean ivory/white primary CTA button anchored at bottom */}
            <footer className="relative z-10 px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-4">
              <button
                type="button"
                onClick={next}
                className="inline-flex h-[56px] w-full items-center justify-center gap-2.5 rounded-[18px] bg-[#fff9f5] px-6 text-[1.02rem] font-bold text-[#1c1f26] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.45)] transition-[transform,background-color] hover:bg-white active:scale-[0.985]"
              >
                <span>{isLast ? t("wStart") : t("wContinue")}</span>
                <ArrowRight size={19} strokeWidth={2.4} className="bb-cta-arrow" aria-hidden />
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
