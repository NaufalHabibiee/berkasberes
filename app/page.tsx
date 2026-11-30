"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import {
  Search,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
  MapPin,
  X,
  FileText,
  Image as ImageIcon,
  Printer,
  FolderOpen,
  Ticket,
} from "lucide-react";
import { SERVICES, CATEGORY_LABEL, OFFICE, type Category, type PlaceKind } from "@/lib/services";
import { useLang, type StringKey } from "@/lib/i18n";
import { useChecks, isPassing, parseTicket } from "@/lib/check-store";
import { useVault, isVaultPassing, getExpiringAlerts } from "@/lib/vault";
import { useHydrated, useLocalStorage } from "@/lib/browser";
import { useEasyMode } from "@/lib/prefs";
import { TopBar, BottomNav, HERO, ServiceIcon } from "@/components/ui";
import { CategoryIcon } from "@/components/icons";
import { MasBeresHalf } from "@/components/MasBeresHalf";

const CATEGORY_LIST: Category[] = ["family", "identity", "moving", "letters"];
const POPULAR_IDS = ["kk-menikah", "ktp-hilang", "akta-lahir", "domisili"];

const CAT_STYLES: Record<Category, { bg: string; fg: string; shortKey: StringKey }> = {
  family: { bg: "#fdf2ed", fg: "#b43c12", shortKey: "catShort_family" },
  identity: { bg: "#eef2f7", fg: "#2c4366", shortKey: "catShort_identity" },
  moving: { bg: "#edf5f0", fg: "#1f5c3e", shortKey: "catShort_moving" },
  letters: { bg: "#f7f1e7", fg: "#7a5024", shortKey: "catShort_letters" },
};

const POP_TONE: Record<string, { top: string; pill: string }> = {
  "kk-menikah": { top: "bg-[#fdf2ed]", pill: "bg-white/90 text-[#b43c12]" },
  "ktp-hilang": { top: "bg-[#eef2f7]", pill: "bg-white/90 text-[#2c4366]" },
  "akta-lahir": { top: "bg-[#edf5f0]", pill: "bg-white/90 text-[#1f5c3e]" },
  domisili: { top: "bg-[#f7f1e7]", pill: "bg-white/90 text-[#7a5024]" },
};

const SHORT_PLACE: Record<PlaceKind, { en: string; id: string }> = {
  kelurahan: { en: "Kelurahan", id: "Kelurahan" },
  kecamatan: { en: "Kecamatan", id: "Kecamatan" },
  dukcapil: { en: "Dukcapil", id: "Dukcapil" },
  police: { en: "Police", id: "Polsek" },
  kua: { en: "KUA", id: "KUA" },
};

export default function Home() {
  const { t, pick, lang } = useLang();
  const { items } = useChecks();
  const vault = useVault();
  const easy = useEasyMode();
  const hydrated = useHydrated();
  const [cat, setCat] = useState<Category | "all">("all");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState(false);
  const servicesRef = useRef<HTMLElement>(null);

  // Greeting follows the phone's clock. Skipped on the server render.
  let greeting: StringKey | null = null;
  if (hydrated) {
    const h = new Date().getHours();
    greeting = h < 11 ? "greetMorning" : h < 15 ? "greetNoon" : h < 18 ? "greetAfternoon" : "greetNight";
  }

  const progress = (id: string) => {
    const s = SERVICES.find((x) => x.id === id)!;
    const entry = vault[id];
    const done = s.requirements.filter((r) => {
      const live = items[`${id}/${r.id}`];
      if (live) return isPassing(live);
      return isVaultPassing(entry?.docs[r.id]);
    }).length;
    return { s, done };
  };
  const resume = SERVICES.map((s) => progress(s.id)).find((p) => p.done > 0 && p.done < p.s.requirements.length);

  // Saved arrival ticket, shown on home so it is seen before the visit day.
  // Stays until the resident removes it on the ticket page.
  const rawTicket = useLocalStorage("bb-ticket");
  const savedTicket = useMemo(() => parseTicket(rawTicket), [rawTicket]);
  const ticketSvc = savedTicket ? SERVICES.find((s) => s.id === savedTicket.payload.s) : undefined;
  const ticketStart = savedTicket ? new Date(savedTicket.payload.t) : null;
  const showTicket = Boolean(savedTicket && ticketSvc && ticketStart);
  const ticketWhen = ticketStart
    ? ticketStart.toLocaleString(lang === "id" ? "id-ID" : "en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      })
    : "";
  const expiringCount = useMemo(() => getExpiringAlerts(vault).length, [vault]);

  const popular = useMemo(
    () => POPULAR_IDS.map((id) => SERVICES.find((s) => s.id === id)).filter((s): s is (typeof SERVICES)[number] => Boolean(s)),
    [],
  );

  const searching = q.trim().length > 0;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return SERVICES.filter((s) => cat === "all" || s.category === cat).filter((s) => {
      if (!needle) return true;
      const hay = [s.title.en, s.title.id, s.output.en, s.output.id, ...s.keywords].join(" ").toLowerCase();
      return needle.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [cat, q]);

  const showCompactToggle = !searching && cat === "all" && list.length > 6;
  const visibleList = showCompactToggle && !expanded ? list.slice(0, 6) : list;

  const scrollToServices = (openAll = true) => {
    setCat("all");
    if (openAll) setExpanded(true);
    requestAnimationFrame(() => {
      servicesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const routeLabel = (places: PlaceKind[]) => places.map((p) => SHORT_PLACE[p][lang]).join(" › ");

  return (
    <div className="flex flex-1 flex-col bg-[#f7f6f4]">
      {/* Dark Espresso Hero: TopBar -> Search Bar -> 2-Column Copy + Orange-Jacket Mas Beres */}
      <div className={`${HERO} relative overflow-hidden rounded-b-[30px] ${searching ? "pb-5" : "pb-0"}`}>
        <TopBar onDark />

        <div className="px-5 pt-2">
          <label className="flex h-[48px] items-center gap-2.5 rounded-[16px] bg-white px-4 text-ink shadow-[0_10px_24px_-12px_rgba(0,0,0,0.45)] ring-1 ring-white/20 transition-shadow focus-within:ring-2 focus-within:ring-brand/60">
            <Search size={18} className="shrink-0 text-ink-soft" aria-hidden />
            <span className="sr-only">{t("searchPlaceholder")}</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-full min-w-0 flex-1 bg-transparent text-[0.94rem] outline-none placeholder:text-ink-soft"
            />
            {searching && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label={t("cancel")}
                className="grid size-7 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-paper hover:text-ink"
              >
                <X size={15} aria-hidden />
              </button>
            )}
          </label>

          {!searching && (
            <section className="mt-4 grid grid-cols-[1.22fr_0.92fr] items-end gap-2">
              <div className="min-w-0 pb-6">
                {greeting && <p className="bb-fadeup text-[0.78rem] font-semibold tracking-wide text-[#ffd5bf]">{t(greeting)}</p>}
                <h1 className="mt-1 text-[1.46rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-white">
                  {t("homeHello")}
                </h1>
                <p className="mt-2 text-[0.8rem] leading-snug text-white/78">{t("heroSub")}</p>
                <div className="mt-4">
                  {resume ? (
                    <Link
                      href={`/check/${resume.s.id}`}
                      className="group inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-[0.84rem] font-bold text-ink shadow-sm transition-transform hover:bg-paper active:scale-[0.97]"
                    >
                      <span>{t("continueCheck")}</span>
                      <ArrowRight size={15} className="text-brand-deep transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToServices(true)}
                      className="group inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-[0.84rem] font-bold text-ink shadow-sm transition-transform hover:bg-paper active:scale-[0.97]"
                    >
                      <span>{t("heroCta")}</span>
                      <ArrowRight size={15} className="text-brand-deep transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  )}
                </div>
              </div>

              <MasBeresHalf />
            </section>
          )}
        </div>
      </div>

      {/* Warm Stone Canvas (#f7f6f4) with Tactile White Cards */}
      <main className="flex flex-1 flex-col px-5 pb-4 pt-5">
        {/* Active arrival ticket (home only, not in the bottom nav) */}
        {!searching && hydrated && showTicket && ticketSvc && (
          <Link
            href="/ticket"
            aria-label={`${t("activeTicket")}: ${pick(ticketSvc.output)}`}
            className="mb-5 flex items-center gap-3.5 rounded-[20px] bg-white p-3.5 text-ink shadow-[0_10px_26px_-14px_rgba(24,18,12,0.25)] ring-1 ring-ink/[0.06] transition-transform active:scale-[0.99]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-ink text-white">
              <Ticket size={20} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.74rem] font-semibold text-ink-soft">
                {t("activeTicket")} · <span className="tabular">{savedTicket?.code}</span>
              </span>
              <span className="block truncate text-[0.95rem] font-bold text-ink">{pick(ticketSvc.output)}</span>
              <span className="mt-0.5 block truncate text-[0.78rem] text-ink-soft">
                {ticketWhen} · {pick(OFFICE.name)}
              </span>
              <span className="mt-1 block text-[0.72rem] font-semibold text-brand-deep">{t("tapToShowQr")}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-ink-soft" aria-hidden />
          </Link>
        )}

        {/* Active Progress Spotlight */}
        {!searching && resume && (
          <Link
            href={`/check/${resume.s.id}`}
            className="mb-5 flex items-center gap-3.5 rounded-[20px] bg-[#222736] p-3.5 text-white shadow-[0_12px_26px_-14px_rgba(16,24,40,0.45)] transition-transform active:scale-[0.99]"
          >
            <ServiceIcon id={resume.s.id} size={44} surface="dark" />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.74rem] font-semibold text-white/75">{t("continueCheck")}</span>
              <span className="block truncate text-[0.95rem] font-bold">{pick(resume.s.output)}</span>
              <span className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(resume.done / resume.s.requirements.length) * 100}%` }} />
                </span>
                <span className="text-[0.74rem] font-semibold text-white/90 tabular">{t("readyOf", { a: resume.done, b: resume.s.requirements.length })}</span>
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-white/70" aria-hidden />
          </Link>
        )}

        {/* Section 1: 4-Column Mineral Quick-Filter Strip (compact, zero truncation) */}
        {!searching && (
          <section aria-labelledby="cat-heading">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="cat-heading" className="text-[1.06rem] font-bold tracking-[-0.015em] text-ink">
                {t("serviceCategories")}
              </h2>
              <button
                type="button"
                onClick={() => scrollToServices(true)}
                className="inline-flex min-h-[36px] items-center gap-0.5 text-[0.82rem] font-bold text-brand-deep transition-colors hover:text-brand"
              >
                {t("viewAll")}
                <ChevronRight size={15} aria-hidden />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2" role="tablist" aria-label={t("serviceCategories")}>
              {CATEGORY_LIST.map((c) => {
                const active = cat === c;
                const st = CAT_STYLES[c];
                return (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCat((prev) => (prev === c ? "all" : c))}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-[18px] px-1.5 py-3 text-center transition-all active:scale-[0.97] ${
                      active
                        ? "bg-ink text-white shadow-[0_10px_22px_-10px_rgba(28,31,38,0.5)] ring-1 ring-ink"
                        : "bg-white text-ink shadow-[0_2px_10px_-4px_rgba(24,18,12,0.06)] ring-1 ring-ink/[0.05] hover:ring-ink/[0.14]"
                    }`}
                  >
                    <span
                      className="grid size-10 place-items-center rounded-[13px] transition-colors"
                      style={
                        active
                          ? { backgroundColor: "#f2541b", color: "#ffffff" }
                          : { backgroundColor: st.bg, color: st.fg }
                      }
                    >
                      <CategoryIcon category={c} cutout={active ? "#f2541b" : st.bg} />
                    </span>
                    <span className="w-full truncate text-[0.76rem] font-bold leading-tight">
                      {t(st.shortKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 2: Two-Tone Editorial Popular Showcase Carousel */}
        {!searching && cat === "all" && !easy && (
          <section className="mt-6" aria-labelledby="pop-heading">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="pop-heading" className="text-[1.06rem] font-bold tracking-[-0.015em] text-ink">
                {t("popularServices")}
              </h2>
              <button
                type="button"
                onClick={() => scrollToServices(true)}
                className="inline-flex min-h-[36px] items-center gap-0.5 text-[0.82rem] font-bold text-brand-deep transition-colors hover:text-brand"
              >
                {t("viewAll")}
                <ChevronRight size={15} aria-hidden />
              </button>
            </div>

            <div className="-mx-5 mt-2.5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {popular.map((s) => {
                const { done } = progress(s.id);
                const started = done > 0;
                const tone = POP_TONE[s.id] ?? { top: "bg-[#f5f4f1]", pill: "bg-white/90 text-ink" };
                return (
                  <Link
                    key={s.id}
                    href={`/check/${s.id}`}
                    className={`group flex w-[70%] max-w-[268px] shrink-0 snap-start flex-col overflow-hidden rounded-[22px] bg-white transition-all active:scale-[0.98] ${
                      started
                        ? "shadow-[0_12px_26px_-14px_rgba(242,84,27,0.35)] ring-1 ring-brand/45"
                        : "shadow-[0_4px_16px_-6px_rgba(24,18,12,0.08)] ring-1 ring-ink/[0.06] hover:ring-brand/30"
                    }`}
                  >
                    {/* Expressive tinted upper showcase band */}
                    <div className={`flex items-center justify-between gap-2 px-4 pb-3 pt-3.5 ${tone.top}`}>
                      <ServiceIcon id={s.id} size={40} surface="white" />
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.72rem] font-bold ring-1 ring-black/[0.05] tabular ${
                          started ? "bg-brand text-white" : tone.pill
                        }`}
                      >
                        {started ? (
                          `${done}/${s.requirements.length}`
                        ) : (
                          <>
                            <Clock size={11} aria-hidden />
                            {t("minutesShort", { n: s.minutes })}
                          </>
                        )}
                      </span>
                    </div>

                    {/* Crisp white lower details band */}
                    <div className="flex flex-1 flex-col justify-between p-4 pt-3">
                      <div>
                        <span className="block text-[0.96rem] font-bold leading-snug text-ink">{pick(s.title)}</span>
                        <span className="mt-0.5 block truncate text-[0.78rem] text-ink-soft">{pick(s.output)}</span>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line/80 pt-2.5 text-[0.74rem]">
                        <span className="truncate font-semibold text-ink-soft">
                          {routeLabel(s.places)} · {t("docsShort", { n: s.requirements.length })}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#f5f4f1] px-2.5 py-0.5 text-[0.72rem] font-bold text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                          {t("startCheckShort")}
                          <ArrowRight size={11} aria-hidden />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 3: Compact Warm Assistant + Nearby Banner */}
        {!searching && (
          <div className="mt-5 flex items-center gap-2.5 rounded-[20px] bg-white p-3 shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.06]">
            <Link href="/chat" className="group flex min-w-0 flex-1 items-center gap-3">
              <Image
                src="/mascot/mas-beres-avatar.png"
                alt=""
                width={42}
                height={42}
                unoptimized
                className="size-[42px] shrink-0 rounded-[13px] ring-1 ring-brand/20"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.86rem] font-bold text-ink">{t("askBannerTitle")}</span>
                <span className="mt-0.5 block truncate text-[0.75rem] text-ink-soft">{t("askBannerSub")}</span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#fdf2ed] text-[#b43c12] ring-1 ring-[#b43c12]/15 transition-all group-hover:bg-brand group-hover:text-white">
                <ArrowRight size={15} aria-hidden />
              </span>
            </Link>
            <Link
              href="/nearby"
              aria-label={t("navNearby")}
              className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#eef2f7] text-[#2c4366] ring-1 ring-[#2c4366]/12 transition-colors hover:bg-[#e3eaf3]"
            >
              <MapPin size={17} aria-hidden />
            </Link>
          </div>
        )}

        {/* Section 3.5: Asymmetric Bento Document Toolkit (Hero Flagship + 3-Col Strip) */}
        {!searching && (
          <section className="mt-6" aria-labelledby="tools-heading">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="tools-heading" className="text-[1.06rem] font-bold tracking-[-0.015em] text-ink">
                {t("toolsHeading")}
              </h2>
              <Link
                href="/berkas"
                className="inline-flex min-h-[36px] items-center gap-0.5 text-[0.82rem] font-bold text-brand-deep transition-colors hover:text-brand"
              >
                {t("toolVaultTitle")}
                <ChevronRight size={15} aria-hidden />
              </Link>
            </div>

            <div className="mt-2.5 space-y-2.5">
              {/* Featured Dark-Espresso Flagship Card: Draft Surat */}
              <Link
                href="/tools/surat"
                className="group flex items-center gap-3.5 rounded-[22px] bg-[linear-gradient(135deg,#1c1f26_0%,#2b2019_100%)] p-4 text-white shadow-[0_12px_24px_-12px_rgba(24,18,12,0.45)] transition-transform active:scale-[0.99]"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-white/12 text-[#ffd5bf] ring-1 ring-white/15">
                  <FileText size={22} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="inline-flex items-center rounded-full bg-white/12 px-2 py-0.5 text-[0.66rem] font-bold tracking-wide text-[#ffd5bf]">
                    PDF A4 + WA
                  </span>
                  <span className="mt-1 block truncate text-[0.96rem] font-extrabold leading-tight">
                    {t("toolSuratTitle")}
                  </span>
                  <span className="mt-0.5 block truncate text-[0.76rem] text-white/75">{t("toolSuratSub")}</span>
                </span>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/12 text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight size={16} aria-hidden />
                </span>
              </Link>

              {/* 3-Column Mineral Bento Utility Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                <Link
                  href="/tools/foto"
                  className="flex flex-col justify-between rounded-[20px] bg-[#fdf2ed] p-3.5 ring-1 ring-[#b43c12]/12 transition-transform hover:brightness-[0.98] active:scale-[0.98]"
                >
                  <span className="grid size-9 place-items-center rounded-[11px] bg-white text-[#b43c12] shadow-xs">
                    <ImageIcon size={18} aria-hidden />
                  </span>
                  <span className="mt-3 block text-[0.84rem] font-bold leading-snug text-ink">{t("toolFotoTitle")}</span>
                  <span className="mt-0.5 block text-[0.7rem] font-medium leading-tight text-[#7d4935]">3×4 · 4×6</span>
                </Link>

                <Link
                  href="/tools/fotokopi"
                  className="flex flex-col justify-between rounded-[20px] bg-[#eef2f7] p-3.5 ring-1 ring-[#2c4366]/12 transition-transform hover:brightness-[0.98] active:scale-[0.98]"
                >
                  <span className="grid size-9 place-items-center rounded-[11px] bg-white text-[#2c4366] shadow-xs">
                    <Printer size={18} aria-hidden />
                  </span>
                  <span className="mt-3 block text-[0.84rem] font-bold leading-snug text-ink">{t("toolFotokopiTitle")}</span>
                  <span className="mt-0.5 block text-[0.7rem] font-medium leading-tight text-[#3e5478]">PDF A4 B&amp;W</span>
                </Link>

                <Link
                  href="/berkas"
                  className="relative flex flex-col justify-between rounded-[20px] bg-[#edf5f0] p-3.5 ring-1 ring-[#1f5c3e]/12 transition-transform hover:brightness-[0.98] active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="grid size-9 place-items-center rounded-[11px] bg-white text-[#1f5c3e] shadow-xs">
                      <FolderOpen size={18} aria-hidden />
                    </span>
                    {expiringCount > 0 && (
                      <span className="rounded-full bg-[#b43c12] px-1.5 py-0.5 text-[0.65rem] font-bold text-white tabular">
                        {expiringCount}!
                      </span>
                    )}
                  </div>
                  <span className="mt-3 block text-[0.84rem] font-bold leading-snug text-ink">{t("toolVaultTitle")}</span>
                  <span className="mt-0.5 block text-[0.7rem] font-medium leading-tight text-[#2d664a]">
                    {lang === "id" ? "Progres" : "Progress"}
                  </span>
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Section 4: Clean White Directory with Quick Category Filter Chips */}
        <section ref={servicesRef} className={searching ? "" : "mt-6 scroll-mt-4"} aria-labelledby="all-heading">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="all-heading" className="text-[1.06rem] font-bold tracking-[-0.015em] text-ink">
              {cat !== "all" ? pick(CATEGORY_LABEL[cat]) : searching ? t("pickSituation") : t("allServices")}
            </h2>
            <span className="text-[0.8rem] font-semibold text-ink-soft tabular">{t("servicesCount", { n: list.length })}</span>
          </div>

          {!searching && (
            <div className="-mx-5 mt-2.5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
              {(["all", ...CATEGORY_LIST] as const).map((c) => {
                const active = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCat(c)}
                    className={`min-h-[34px] shrink-0 rounded-full px-3.5 text-[0.78rem] font-semibold transition-colors ${
                      active
                        ? "bg-ink text-white"
                        : "bg-white text-ink-soft ring-1 ring-ink/[0.07] hover:text-ink"
                    }`}
                  >
                    {c === "all" ? t("allCategories") : pick(CATEGORY_LABEL[c])}
                  </button>
                );
              })}
            </div>
          )}

          {visibleList.length ? (
            <>
              <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[22px] bg-white shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.05]">
                {visibleList.map((s) => {
                  const { done } = progress(s.id);
                  return (
                    <li key={s.id}>
                      <Link
                        href={`/check/${s.id}`}
                        className="flex items-center gap-3.5 px-3.5 py-3 transition-colors hover:bg-[#faf9f7] active:bg-[#f4f2ee]"
                      >
                        <ServiceIcon id={s.id} size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[0.94rem] font-bold leading-snug text-ink">{pick(s.title)}</span>
                          <span className="mt-0.5 block truncate text-[0.78rem] text-ink-soft">
                            {pick(s.output)} · {routeLabel(s.places)}
                          </span>
                        </span>
                        {done > 0 ? (
                          <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-[0.74rem] font-bold text-white tabular">
                            {done}/{s.requirements.length}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-[#f5f4f1] px-2.5 py-1 text-[0.74rem] font-semibold text-ink-soft tabular">
                            {t("docsShort", { n: s.requirements.length })}
                          </span>
                        )}
                        <ChevronRight size={17} className="shrink-0 text-ink-soft/70" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {showCompactToggle && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl bg-white text-[0.84rem] font-bold text-brand-deep shadow-[0_2px_8px_-4px_rgba(24,18,12,0.06)] ring-1 ring-ink/[0.06] transition-colors hover:bg-[#fff7f3]"
                >
                  <span>{expanded ? t("showLessServices") : t("showAllServices", { n: list.length })}</span>
                  {expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
                </button>
              )}
            </>
          ) : (
            <div className="mt-3 rounded-[22px] bg-white p-5 text-[0.9rem] leading-relaxed text-ink-soft shadow-[0_3px_14px_-6px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.05]">
              {t("noResults", { q })}{" "}
              <Link href="/chat" className="font-bold text-brand-deep underline underline-offset-4">
                {t("navChat")}
              </Link>
            </div>
          )}
        </section>

        {/* Quiet Privacy & Officer Footer */}
        <section className="mb-3 mt-6 space-y-2.5 rounded-[20px] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(24,18,12,0.05)] ring-1 ring-ink/[0.05]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 shrink-0 text-ok" size={20} aria-hidden />
            <p className="text-[0.86rem] font-semibold leading-snug text-ink">{t("privacyShort")}</p>
          </div>
          <p className="border-t border-line pt-2.5 text-[0.82rem] leading-snug text-ink-soft">{t("officerNote")}</p>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
