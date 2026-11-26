"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { LocateFixed, Loader2, Navigation, ExternalLink, ShieldCheck, Building2, Shield, BookOpen } from "lucide-react";
import { SERVICES, PLACE_LABEL, getService, type PlaceKind } from "@/lib/services";
import { useLang } from "@/lib/i18n";
import { useSearchParam } from "@/lib/browser";
import { TopBar, BottomNav, HERO, CARD, PRIMARY } from "@/components/ui";
import { Select } from "@/components/Select";

const NearbyMap = dynamic(() => import("@/components/NearbyMap"), {
  ssr: false,
  loading: () => <div className="bb-skeleton h-full w-full" />,
});

type Place = { id: string; name: string; kind: PlaceKind; lat: number; lon: number; distance: number; address?: string };
type Phase = "idle" | "locating" | "searching" | "done" | "denied" | "unsupported" | "failed";
const ALL_KINDS: PlaceKind[] = ["kelurahan", "kecamatan", "dukcapil", "police", "kua"];

export default function NearbyPage() {
  const { t, pick } = useLang();
  const initialService = useSearchParam("service");
  const [chosen, setChosen] = useState<string | null>(null);
  const serviceId = chosen ?? initialService ?? "";
  const service = getService(serviceId);
  const kinds = service ? service.places : ALL_KINDS;

  const [phase, setPhase] = useState<Phase>("idle");
  const [user, setUser] = useState<[number, number] | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [radiusKm, setRadiusKm] = useState(15);
  const [kindFilter, setKindFilter] = useState<PlaceKind | "all">("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  async function search(at: [number, number], forKinds: PlaceKind[]) {
    setPhase("searching");
    setActiveId(null);
    try {
      const params = new URLSearchParams({
        lat: at[0].toFixed(3),
        lon: at[1].toFixed(3),
        kinds: forKinds.join(","),
      });
      const res = await fetch(`/api/places?${params}`);
      if (!res.ok) throw new Error("places");
      const data = (await res.json()) as { places: Place[]; radiusKm: number };
      setPlaces(data.places);
      setRadiusKm(data.radiusKm);
      setPhase("done");
    } catch {
      setPhase("failed");
    }
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setPhase("unsupported");
      return;
    }
    setPhase("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Round to ~100 m before it leaves this function.
        const at: [number, number] = [Math.round(pos.coords.latitude * 1000) / 1000, Math.round(pos.coords.longitude * 1000) / 1000];
        setUser(at);
        search(at, kinds);
      },
      (err) => setPhase(err.code === err.PERMISSION_DENIED ? "denied" : "failed"),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  }

  function changeService(id: string) {
    setChosen(id);
    setKindFilter("all");
    const next = getService(id);
    if (user) search(user, next ? next.places : ALL_KINDS);
  }

  const shown = useMemo(() => places.filter((p) => kindFilter === "all" || p.kind === kindFilter), [places, kindFilter]);
  // Name + address makes Google resolve its own listing for the office. Raw OSM
  // coordinates can land a few hundred metres off, so they are only the fallback.
  const directionsUrl = (p: Place) => {
    const dest = p.address ? `${p.name}, ${p.address}, Indonesia` : `${p.lat},${p.lon}`;
    return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(dest)}`;
  };
  const fmt = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
  const gmapsSearch = (k: PlaceKind) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(PLACE_LABEL[k].id + (user ? ` near ${user[0]},${user[1]}` : ""))}`;

  const placeIcon = (kind: PlaceKind) => {
    if (kind === "police") return <Shield size={14} className="shrink-0 text-ink-soft" aria-hidden />;
    if (kind === "kua") return <BookOpen size={14} className="shrink-0 text-ink-soft" aria-hidden />;
    return <Building2 size={14} className="shrink-0 text-ink-soft" aria-hidden />;
  };

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} rounded-b-[28px] pb-6`}>
        <TopBar onDark title={t("nearTitle")} back="/" />
        <section className="px-5 pt-2.5">
          <label htmlFor="errand" className="text-[0.84rem] font-semibold text-white">
            {t("forErrand")}
          </label>
          <div className="mt-1.5">
            <Select
              id="errand"
              value={serviceId}
              onChange={changeService}
              options={[
                { value: "", label: t("anyErrand") },
                ...SERVICES.map((s) => ({ value: s.id, label: pick(s.title), hint: pick(s.output) })),
              ]}
            />
          </div>
          {service && (
            <ol className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.86rem] text-white">
              {service.places.map((k, i) => (
                <li key={k} className="flex items-center gap-2">
                  {i > 0 && <span className="opacity-75">›</span>}
                  <span className={i === 0 ? "rounded-full bg-black/15 px-2.5 py-0.5 font-semibold" : "font-medium"}>{pick(PLACE_LABEL[k])}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <main className="flex flex-1 flex-col px-4 pb-8 pt-4">
        {!user ? (
          <div className="space-y-3">
            <section className={`${CARD} overflow-hidden p-4`}>
              <div className="relative aspect-[2/1] w-full overflow-hidden rounded-2xl bg-[#f6f2eb] ring-1 ring-ink/[0.04]">
                <Image
                  src="/mascot/mas-beres-nearby.png"
                  alt=""
                  fill
                  priority
                  unoptimized
                  className="object-cover object-center"
                />
              </div>
              <p className="mt-4 text-[1rem] font-bold leading-snug text-ink">{t("nearIntro")}</p>
              {service?.firstStep && <p className="mt-2.5 rounded-xl bg-peach px-3.5 py-2.5 text-[0.86rem] font-semibold text-ember">{pick(service.firstStep)}</p>}
              <button type="button" onClick={locate} disabled={phase === "locating"} className={`${PRIMARY} mt-4`}>
                {phase === "locating" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <LocateFixed size={18} aria-hidden />}
                {phase === "locating" ? t("locating") : t("useLocation")}
              </button>
              {(phase === "denied" || phase === "unsupported" || phase === "failed") && (
                <p className="mt-3 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[0.86rem] font-medium text-warn" role="alert">
                  {phase === "denied" ? t("locationDenied") : phase === "unsupported" ? t("locationUnsupported") : t("placesFailed")}
                </p>
              )}
              <p className="mt-4 flex gap-2 text-[0.82rem] leading-snug text-ink-soft">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />
                {t("locationPrivacy")}
              </p>
            </section>

            {service && (
              <section className={`${CARD} p-4`}>
                <h2 className="text-[0.86rem] font-bold text-ink-soft">{t("stepOrderTitle")}</h2>
                <ol className="mt-3 space-y-2">
                  {service.places.map((k, i) => (
                    <li key={k} className="flex items-center gap-3 text-[0.92rem] font-semibold">
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[0.8rem] font-bold ${i === 0 ? "bg-brand text-white" : "bg-paper text-ink-soft"}`}>
                        {i + 1}
                      </span>
                      <span>{pick(PLACE_LABEL[k])}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        ) : (
          <>
            <div className={`${CARD} relative h-[260px] overflow-hidden`}>
              <NearbyMap user={user} places={shown} activeId={activeId} onSelect={setActiveId} />
              <button
                type="button"
                onClick={locate}
                aria-label={t("useLocation")}
                className="absolute bottom-3 right-3 z-[500] grid size-11 place-items-center rounded-full bg-white text-ink shadow-card hover:bg-paper"
              >
                <LocateFixed size={19} aria-hidden />
              </button>
            </div>

            <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
              {(["all", ...kinds] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={kindFilter === k}
                  onClick={() => setKindFilter(k)}
                  className={`min-h-[40px] shrink-0 rounded-full px-4 py-2 text-[0.84rem] font-semibold transition-colors ${
                    kindFilter === k
                      ? "bg-ink text-white"
                      : "bg-white text-ink-soft ring-1 ring-ink/[0.07] hover:text-ink"
                  }`}
                >
                  {k === "all" ? t("kindAll") : pick(PLACE_LABEL[k])}
                </button>
              ))}
            </div>

            {phase === "searching" && (
              <div className="mt-3 space-y-2.5" aria-label={t("searchingPlaces")}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`${CARD} bb-skeleton h-[96px] p-4`} />
                ))}
              </div>
            )}
            {phase === "failed" && (
              <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-[0.88rem] font-medium text-warn" role="alert">
                {t("placesFailed")}
              </p>
            )}
            {phase === "done" && shown.length === 0 && (
              <div className={`${CARD} mt-4 p-5`}>
                <p className="text-[0.9rem] leading-relaxed text-ink-soft">{t("placesNone", { km: radiusKm })}</p>
                <a href={gmapsSearch(kindFilter === "all" ? kinds[0] : kindFilter)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-ink underline underline-offset-4">
                  {t("openGmaps")} <ExternalLink size={15} aria-hidden />
                </a>
              </div>
            )}

            {phase === "done" && shown.length > 0 && (
              <ul className="mt-3 space-y-2.5">
                {shown.map((p) => {
                  const step = service ? service.places.indexOf(p.kind) : -1;
                  return (
                    <li key={p.id}>
                      <div
                        className={`${CARD} flex items-start gap-3 p-4 transition-shadow ${activeId === p.id ? "ring-2 ring-ink" : ""}`}
                        onMouseEnter={() => setActiveId(p.id)}
                      >
                        <button type="button" onClick={() => setActiveId(p.id)} className="min-w-0 flex-1 text-left">
                          <span className="flex flex-wrap items-center gap-1.5 text-[0.76rem] font-semibold text-ink-soft">
                            {step >= 0 && service && service.places.length > 1 && (
                              <span className={`rounded-full px-2 py-0.5 ${step === 0 ? "bg-brand text-white" : "bg-[#f5f4f1] text-ink-soft"}`}>
                                {step === 0 ? t("stepFirst") : t("stepThen")}
                              </span>
                            )}
                            {placeIcon(p.kind)}
                            <span>{pick(PLACE_LABEL[p.kind])}</span>
                          </span>
                          <span className="mt-1 block text-[0.98rem] font-bold leading-snug text-ink">{p.name}</span>
                          {p.address && <span className="mt-0.5 block text-[0.82rem] leading-snug text-ink-soft">{p.address}</span>}
                          <span className="mt-1.5 block text-[0.82rem] font-bold text-brand-deep tabular">{t("away", { d: fmt(p.distance) })}</span>
                        </button>
                        <a
                          href={directionsUrl(p)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[0.84rem] font-bold text-white transition-colors hover:bg-[#2a2f3a]"
                        >
                          <Navigation size={15} aria-hidden /> {t("directions")}
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="mt-4 px-1 text-[0.76rem] leading-snug text-ink-soft">{t("mapSource")}</p>
            {service && (
              <Link href={`/check/${service.id}`} className={`${PRIMARY} mt-4`}>
                {t("chatStart")}
              </Link>
            )}
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
}
