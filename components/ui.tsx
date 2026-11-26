"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, Camera } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { SERVICES } from "@/lib/services";
import { useChecks, isPassing } from "@/lib/check-store";
import { useVault } from "@/lib/vault";
import { useDialogBehavior } from "@/lib/browser";
import { SettingsButton } from "@/components/Settings";
import {
  NavHomeIcon,
  NavChatIcon,
  NavScanFabIcon,
  NavNearbyIcon,
  NavVaultIcon,
  ServiceBadge,
} from "@/components/icons";

export function Logo({ size = 32, light = false }: { size?: number; light?: boolean }) {
  const tile = light ? "#ffffff" : "var(--color-brand)";
  const fg = light ? "var(--color-brand)" : "#ffffff";
  return (
    <span className={`inline-flex items-center gap-2.5 font-extrabold tracking-[-0.02em] ${light ? "text-white" : "text-ink"}`}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill={tile} />
        {/* Folded-corner document silhouette (Concept 1) */}
        <path
          d="M11.6 6.2h6.8L23.8 11.6v11.2a3 3 0 0 1-3 3h-9.2a3 3 0 0 1-3-3V9.2a3 3 0 0 1 3-3Z"
          fill={fg}
        />
        {/* Clean negative-space fold crease */}
        <path
          d="M17.8 5.6v4.1a2.3 2.3 0 0 0 2.3 2.3h4.3"
          fill="none"
          stroke={tile}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Bold negative-space checkmark slicing cleanly through the right edge */}
        <path
          d="m11.8 16.9 3.6 3.6 9.2-9.2"
          fill="none"
          stroke={tile}
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="text-[1.1rem]">BerkasBeres</span>
    </span>
  );
}

export function LangToggle({ onDark = false }: { onDark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`flex rounded-full p-1 text-[0.8rem] font-semibold ${onDark ? "bg-white/10 ring-1 ring-white/10" : "bg-white shadow-card"}`}
    >
      {(["id", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`min-h-[36px] min-w-[38px] rounded-full px-2.5 transition-colors ${
            lang === l ? (onDark ? "bg-white text-brand-deep" : "bg-ink text-white") : onDark ? "text-white hover:bg-white/10" : "text-ink-soft hover:text-ink"
          }`}
        >
          {l === "id" ? "ID" : "EN"}
        </button>
      ))}
    </div>
  );
}

export function TopBar({ back, title, right, onDark = false }: { back?: string; title?: string; right?: ReactNode; onDark?: boolean }) {
  const { t } = useLang();
  return (
    <header
      className={`sticky top-0 z-20 flex items-center gap-2 px-4 pb-2 pt-[max(env(safe-area-inset-top),12px)] ${
        onDark ? "text-white" : "bg-paper/90 backdrop-blur"
      }`}
    >
      {back ? (
        <Link
          href={back}
          aria-label={t("back")}
          className={`grid size-11 place-items-center rounded-full transition-colors ${onDark ? "bg-white/10 ring-1 ring-white/10 hover:bg-white/20" : "bg-white shadow-card hover:bg-paper"}`}
        >
          <ChevronLeft size={21} aria-hidden />
        </Link>
      ) : (
        <Link href="/" aria-label="BerkasBeres" className="inline-flex min-h-[44px] items-center">
          <Logo light={onDark} />
        </Link>
      )}
      {title && <span className="ml-1 truncate text-[1rem] font-semibold">{title}</span>}
      <div className="ml-auto flex items-center gap-2">{right ?? (<><SettingsButton onDark={onDark} /><LangToggle onDark={onDark} /></>)}</div>
    </header>
  );
}

const POPULAR_SCAN_SERVICES = ["ktp-hilang", "kk-menikah", "akta-lahir", "pindah", "domisili", "sktm"]
  .map((id) => SERVICES.find((s) => s.id === id))
  .filter((s): s is (typeof SERVICES)[number] => Boolean(s));

function NavTab({
  href,
  label,
  active,
  badge,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  badge?: boolean;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[0.72rem] font-semibold transition-colors ${
        active ? "text-ink" : "text-[#7d8394] hover:text-ink"
      }`}
    >
      <span
        className={`h-[3px] w-5 rounded-full transition-opacity ${active ? "bg-ink opacity-100" : "opacity-0"}`}
        aria-hidden
      />
      <span className="relative flex items-center justify-center">
        {icon}
        {badge && <span className="absolute -right-1 -top-0.5 size-2.5 rounded-full bg-ok ring-2 ring-white" aria-hidden />}
      </span>
      <span className="leading-none">{label}</span>
    </Link>
  );
}

export function BottomNav({ staticLayout = false }: { staticLayout?: boolean }) {
  const { t } = useLang();
  const path = usePathname();
  const vault = useVault();
  const hasVaultActivity = useMemo(() => Object.keys(vault).length > 0, [vault]);
  const [scanOpen, setScanOpen] = useState(false);

  const onScanClick = () => {
    if (path.startsWith("/check/")) {
      window.dispatchEvent(new Event("bb-quick-scan"));
      return;
    }
    setScanOpen(true);
  };

  const nav = (
    <nav
      aria-label="Main"
      className={
        staticLayout
          ? "relative z-30 w-full shrink-0 rounded-t-[24px] border-t border-line/80 bg-white px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 shadow-[0_-8px_28px_-10px_rgba(16,24,40,0.12)]"
          : "fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[460px] rounded-t-[24px] border-t border-line/80 bg-white px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 shadow-[0_-8px_28px_-10px_rgba(16,24,40,0.12)]"
      }
    >
      {/* Smooth raised center cradle matching modern curved-dock bottom nav */}
      <svg
        width="104"
        height="18"
        viewBox="0 0 104 18"
        className="pointer-events-none absolute -top-[14px] left-1/2 -translate-x-1/2"
        aria-hidden
      >
        <path d="M0 18 C20 18 26 1 52 1 C78 1 84 18 104 18 Z" fill="#ffffff" />
      </svg>

      <div className="relative grid grid-cols-5 items-end">
        <NavTab href="/" label={t("navHome")} active={path === "/"} icon={<NavHomeIcon active={path === "/"} />} />
        <NavTab href="/chat" label={t("navChat")} active={path.startsWith("/chat")} icon={<NavChatIcon active={path.startsWith("/chat")} />} />

        <div className="flex flex-col items-center justify-end pb-1">
          <button
            type="button"
            onClick={onScanClick}
            aria-label={t("quickScanTitle")}
            className="-mt-[22px] grid size-[52px] place-items-center rounded-full bg-[linear-gradient(155deg,#ff6f36_0%,#f2541b_52%,#d6400a_100%)] text-white shadow-[0_8px_16px_-6px_rgba(242,84,27,0.5)] transition-transform hover:brightness-105 active:scale-95"
          >
            <NavScanFabIcon />
          </button>
          <span className="mt-1 text-[0.72rem] font-bold leading-none text-ink">{t("navScan")}</span>
        </div>

        <NavTab href="/nearby" label={t("navNearby")} active={path.startsWith("/nearby")} icon={<NavNearbyIcon active={path.startsWith("/nearby")} />} />
        <NavTab
          href="/berkas"
          label={t("navVault")}
          active={path.startsWith("/berkas") || path.startsWith("/tools")}
          badge={hasVaultActivity}
          icon={<NavVaultIcon active={path.startsWith("/berkas") || path.startsWith("/tools")} />}
        />
      </div>
    </nav>
  );

  return (
    <>
      {!staticLayout && <div className="h-[96px] shrink-0" aria-hidden />}
      {nav}
      {scanOpen && createPortal(<QuickPhotoSheet onClose={() => setScanOpen(false)} />, document.body)}
    </>
  );
}

function QuickPhotoSheet({ onClose }: { onClose: () => void }) {
  const { t, pick } = useLang();
  const router = useRouter();
  const { items } = useChecks();
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogBehavior(onClose, closeRef);

  let resume: { s: (typeof SERVICES)[number]; done: number; nextReq: (typeof SERVICES)[number]["requirements"][number] | undefined } | null = null;
  for (const s of SERVICES) {
    const done = s.requirements.filter((r) => isPassing(items[`${s.id}/${r.id}`])).length;
    if (done > 0 && done < s.requirements.length) {
      resume = { s, done, nextReq: s.requirements.find((r) => !isPassing(items[`${s.id}/${r.id}`])) };
      break;
    }
  }

  const goScan = (serviceId: string) => {
    onClose();
    router.push(`/check/${serviceId}?scan=1`);
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center text-ink" role="dialog" aria-modal="true" aria-label={t("quickScanTitle")}>
      <button type="button" aria-label={t("cancel")} onClick={onClose} className="fade-in absolute inset-0 bg-ink/45" />
      <div className="sheet-up relative max-h-[86dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[1.18rem] font-bold leading-tight">{t("quickScanTitle")}</h2>
            <p className="mt-0.5 text-[0.86rem] text-ink-soft">{t("quickScanSub")}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("cancel")} className="-mr-2 -mt-1 grid size-10 place-items-center rounded-full text-ink-soft hover:bg-paper">
            <X size={20} aria-hidden />
          </button>
        </div>

        {resume && (
          <button
            type="button"
            onClick={() => goScan(resume.s.id)}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-[linear-gradient(155deg,#ff6f36_0%,#f2541b_55%,#d6400a_100%)] p-4 text-left text-white shadow-[0_10px_22px_-8px_rgba(242,84,27,0.65)] transition-transform active:scale-[0.99]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/20">
              <Camera size={22} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.98rem] font-bold">{t("quickScanResume", { s: pick(resume.s.output) })}</span>
              {resume.nextReq && (
                <span className="mt-0.5 block truncate text-[0.82rem] font-medium text-white/95">
                  {t("quickScanNext", { d: pick(resume.nextReq.name) })}
                </span>
              )}
            </span>
            <ChevronRight size={20} className="shrink-0" aria-hidden />
          </button>
        )}

        <p className="mt-5 text-[0.82rem] font-bold text-ink-soft">{t("quickScanPopular")}</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          {POPULAR_SCAN_SERVICES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goScan(s.id)}
              className="flex items-center gap-2.5 rounded-2xl bg-paper p-3 text-left transition-colors hover:bg-line/70 active:scale-[0.98]"
            >
              <ServiceBadge id={s.id} size={40} surface="white" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.88rem] font-bold leading-snug text-ink">{pick(s.title)}</span>
                <span className="block truncate text-[0.75rem] text-ink-soft">{pick(s.output)}</span>
              </span>
            </button>
          ))}
        </div>

        <Link
          href="/"
          onClick={onClose}
          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-line text-[0.9rem] font-semibold text-ink hover:bg-paper"
        >
          {t("splashAll")}
        </Link>
      </div>
    </div>
  );
}

// Dark editorial gradient used for flow headers (home, check, book, nearby).
export const HERO = "bb-hero text-white";
// Solid brand orange, kept for the ticket and staff strips.
export const HERO_ORANGE = "bg-[linear-gradient(160deg,#f56327_0%,#f2541b_48%,#d6410c_100%)] text-white";

// Cropped studio photo from the welcome set, reused for empty states so the
// whole app shares one realistic look. `position` is the CSS background-position.
export function StudioPhoto({ src, position = "center", height = 160, className = "" }: { src: string; position?: string; height?: number; className?: string }) {
  return (
    <div aria-hidden className={`relative overflow-hidden bg-[#14171e] ${className}`} style={{ height }}>
      <div className="absolute inset-0 bg-cover" style={{ backgroundImage: `url(${src})`, backgroundPosition: position }} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,10,10,0)_55%,rgba(12,10,10,0.4)_100%)]" />
    </div>
  );
}

export function ServiceIcon({ id, size = 46, surface }: { id: string; size?: number; surface?: "soft" | "white" | "dark" }) {
  return <ServiceBadge id={id} size={size} surface={surface} />;
}

// Round rubber stamp, kept for the moment a document or ticket is confirmed.
export function Stamp({ label = "BERES", sub, size = 92, animate = true, color = "var(--color-brand)" }: { label?: string; sub?: string; size?: number; animate?: boolean; color?: string }) {
  const id = `arc-${label}-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={animate ? "stamp-thump" : ""}
      style={animate ? undefined : { transform: "rotate(-12deg)", opacity: 0.92 }}
      aria-hidden
    >
      <defs>
        <path id={id} d="M 50,50 m -34,0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0" />
      </defs>
      <g fill="none" stroke={color}>
        <circle cx="50" cy="50" r="46" strokeWidth="3" />
        <circle cx="50" cy="50" r="27" strokeWidth="1.6" />
        <text fill={color} stroke="none" fontSize="9" fontWeight="700" letterSpacing="3">
          <textPath href={`#${id}`} startOffset="0">
            BERKASBERES · DICEK · BERKASBERES · DICEK ·
          </textPath>
        </text>
        <text x="50" y="54" textAnchor="middle" fill={color} stroke="none" fontSize="13" fontWeight="800">
          {label}
        </text>
        {sub && (
          <text x="50" y="66" textAnchor="middle" fill={color} stroke="none" fontSize="6.5" fontWeight="700">
            {sub}
          </text>
        )}
      </g>
    </svg>
  );
}

export const PRIMARY =
  "inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[1rem] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(242,84,27,0.7)] transition-[transform,background-color] hover:bg-brand-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#e4e6ed] disabled:text-[#555b6d] disabled:shadow-none";

export const SECONDARY =
  "inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-[1rem] font-semibold text-white transition-colors hover:bg-[#2a2f3a] disabled:opacity-50";

export const CARD = "rounded-[22px] bg-white shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.05]";

export function PrimaryButton({
  children,
  disabled,
  onClick,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${PRIMARY} ${className}`}>
      {children}
    </button>
  );
}

// Circular progress like the reference health-score ring.
export function Ring({ value, total, size = 92, light = false }: { value: number; total: number; size?: number; light?: boolean }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${value}/${total}`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke={light ? "rgba(255,255,255,0.28)" : "var(--color-line)"} strokeWidth="9" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={light ? "#fff" : "var(--color-brand)"}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        transform="rotate(-90 50 50)"
        style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.2,0.8,0.2,1)" }}
      />
      <text x="50" y="57" textAnchor="middle" fontSize="22" fontWeight="700" fill={light ? "#fff" : "var(--color-ink)"} className="tabular">
        {value}/{total}
      </text>
    </svg>
  );
}
