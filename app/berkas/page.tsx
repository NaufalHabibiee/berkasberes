"use client";

import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Printer,
  Route,
  ShieldCheck,
  Trash2,
  FolderOpen,
} from "lucide-react";
import { SERVICES } from "@/lib/services";
import { useLang } from "@/lib/i18n";
import { useChecks, isPassing } from "@/lib/check-store";
import {
  useVault,
  clearVaultService,
  getExpiringAlerts,
  isVaultPassing,
} from "@/lib/vault";
import { getServiceRoute } from "@/lib/routes";
import { TopBar, BottomNav, HERO, CARD, PRIMARY, ServiceIcon } from "@/components/ui";

export default function BerkasPage() {
  const { t, pick, lang } = useLang();
  const { items, clearService } = useChecks();
  const vault = useVault();

  const alerts = getExpiringAlerts(vault);

  const activeServices = SERVICES.map((service) => {
    const entry = vault[service.id];
    const liveCount = service.requirements.filter((r) => Boolean(items[`${service.id}/${r.id}`])).length;
    if (!entry && liveCount === 0) return null;

    const readyCount = service.requirements.filter((r) => {
      const live = items[`${service.id}/${r.id}`];
      if (live) return isPassing(live);
      return isVaultPassing(entry?.docs[r.id]);
    }).length;

    const total = service.requirements.length;
    const packedCount = entry?.packed.length ?? 0;
    const stopsTotal = getServiceRoute(service).length;
    const stopsDone = entry?.routeDone.length ?? 0;
    const updatedAt = entry?.updatedAt ?? 0;

    return {
      service,
      readyCount,
      total,
      packedCount,
      stopsTotal,
      stopsDone,
      updatedAt,
    };
  })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const handleClear = (serviceId: string) => {
    clearService(serviceId);
    clearVaultService(serviceId);
  };

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <div className={`${HERO} rounded-b-[28px] pb-6`}>
        <TopBar onDark />
        <section className="flex items-center justify-between gap-3 px-5 pt-3.5">
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.45rem] font-extrabold leading-[1.14] tracking-[-0.02em] text-white">
              {t("vaultTitle")}
            </h1>
            <p className="mt-1.5 text-[0.82rem] leading-snug text-white/75">{t("vaultSub")}</p>
          </div>
          <Image
            src="/mascot/mas-beres-avatar.png"
            alt=""
            width={52}
            height={52}
            unoptimized
            className="size-[52px] shrink-0 rounded-2xl ring-2 ring-white/20"
          />
        </section>
      </div>

      <main className="flex flex-1 flex-col px-4 pb-6 pt-4">
        {/* Privacy note */}
        <p className="flex items-center gap-2 rounded-2xl bg-[#eaf6ee] px-3.5 py-2.5 text-[0.78rem] font-semibold leading-snug text-ok ring-1 ring-ok/12">
          <ShieldCheck size={16} className="shrink-0" aria-hidden />
          <span>{t("vaultPrivacy")}</span>
        </p>

        {/* Expiring letter alerts */}
        {alerts.length > 0 && (
          <section className="mt-4 rounded-[20px] bg-[#fff7f2] p-4 ring-1 ring-brand/30" aria-labelledby="alerts-heading">
            <div className="flex items-center gap-2 text-brand-deep">
              <AlertTriangle size={18} aria-hidden />
              <h2 id="alerts-heading" className="text-[0.94rem] font-extrabold">
                {t("vaultAlertsTitle")}
              </h2>
            </div>
            <ul className="mt-2.5 space-y-2">
              {alerts.map((a) => {
                const svc = SERVICES.find((s) => s.id === a.serviceId);
                return (
                  <li key={`${a.serviceId}-${a.req.id}`}>
                    <Link
                      href={`/check/${a.serviceId}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-[0.82rem] ring-1 ring-brand/15 transition-colors hover:bg-[#fffaf7]"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-ink">{pick(a.req.name)}</span>
                        {svc && <span className="block truncate text-[0.74rem] text-ink-soft">{pick(svc.output)}</span>}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[0.72rem] font-bold tabular ${
                          a.daysLeft <= 0 ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"
                        }`}
                      >
                        {a.daysLeft <= 0 ? t("vaultExpiredBadge") : t("vaultDaysLeft", { n: a.daysLeft })}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Active service progress list */}
        <section className="mt-5" aria-labelledby="active-services-heading">
          <div className="flex items-baseline justify-between px-1">
            <h2 id="active-services-heading" className="text-[1.02rem] font-bold tracking-[-0.015em] text-ink">
              {t("vaultActiveTitle")}
            </h2>
            {activeServices.length > 0 && (
              <span className="text-[0.78rem] font-semibold text-ink-soft tabular">
                {activeServices.length} {lang === "id" ? "layanan" : "services"}
              </span>
            )}
          </div>

          {activeServices.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {activeServices.map(({ service, readyCount, total, packedCount, stopsDone, stopsTotal }) => {
                const pct = Math.round((readyCount / total) * 100);
                const allDone = readyCount === total;
                return (
                  <li key={service.id} className={`${CARD} p-4`}>
                    <div className="flex items-start gap-3">
                      <ServiceIcon id={service.id} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-[0.96rem] font-bold text-ink">{pick(service.output)}</h3>
                            <p className="truncate text-[0.78rem] text-ink-soft">{pick(service.title)}</p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[0.72rem] font-bold tabular ${
                              allDone ? "bg-ok-soft text-ok" : "bg-[#fff1ea] text-brand-deep"
                            }`}
                          >
                            {readyCount}/{total}
                          </span>
                        </div>

                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-paper">
                          <div
                            className={`h-full rounded-full transition-all ${allDone ? "bg-ok" : "bg-brand"}`}
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>

                        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.74rem] font-medium text-ink-soft">
                          <span>
                            {lang === "id" ? "Map:" : "Packed:"} <strong className="text-ink tabular">{packedCount}/{total}</strong>
                          </span>
                          <span>
                            {lang === "id" ? "Rute:" : "Route:"} <strong className="text-ink tabular">{stopsDone}/{stopsTotal}</strong>
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2 border-t border-line pt-3">
                      <Link
                        href={`/check/${service.id}`}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-ink px-3 text-[0.82rem] font-bold text-white transition-colors hover:bg-[#2a2f3a]"
                      >
                        <span>{t("vaultContinue")}</span>
                        <ChevronRight size={14} aria-hidden />
                      </Link>
                      <Link
                        href={`/check/${service.id}?tab=pack`}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#fdf2ed] px-3 text-[0.82rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc]"
                      >
                        <Route size={14} aria-hidden />
                        <span>{t("vaultPackList")}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleClear(service.id)}
                        aria-label={`${t("vaultRemove")} ${pick(service.output)}`}
                        className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#f5f4f1] text-ink-soft transition-colors hover:bg-bad-soft hover:text-bad"
                      >
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={`${CARD} mt-3 flex flex-col items-center p-6 text-center`}>
              <span className="grid size-14 place-items-center rounded-2xl bg-[#f5f4f1] text-ink">
                <FolderOpen size={26} aria-hidden />
              </span>
              <h3 className="mt-3 text-[1rem] font-bold text-ink">{t("vaultEmptyTitle")}</h3>
              <p className="mt-1 max-w-[300px] text-[0.82rem] leading-relaxed text-ink-soft">{t("vaultEmptyBody")}</p>
              <Link href="/" className={`${PRIMARY} mt-4 h-12 text-[0.9rem]`}>
                {t("startCheck")}
              </Link>
            </div>
          )}
        </section>

        {/* Citizen Offline Document Toolkit */}
        <section className="mt-6" aria-labelledby="vault-tools-heading">
          <div className="px-1">
            <h2 id="vault-tools-heading" className="text-[1.02rem] font-bold tracking-[-0.015em] text-ink">
              {t("toolsHeading")}
            </h2>
            <p className="mt-0.5 text-[0.78rem] text-ink-soft">{t("toolsSub")}</p>
          </div>

          <div className="mt-3 space-y-2.5">
            <Link
              href="/tools/surat"
              className={`${CARD} flex items-center gap-3.5 p-3.5 transition-colors hover:bg-[#faf9f7] active:scale-[0.99]`}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#1c1f26] text-[#ffd5bf]">
                <FileText size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-bold text-ink">{t("toolSuratTitle")}</span>
                <span className="block truncate text-[0.78rem] text-ink-soft">{t("toolSuratSub")}</span>
              </span>
              <ArrowRight size={17} className="shrink-0 text-ink-soft" aria-hidden />
            </Link>

            <Link
              href="/tools/foto"
              className={`${CARD} flex items-center gap-3.5 p-3.5 transition-colors hover:bg-[#faf9f7] active:scale-[0.99]`}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#fdf2ed] text-[#b43c12] ring-1 ring-[#b43c12]/14">
                <ImageIcon size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-bold text-ink">{t("toolFotoTitle")}</span>
                <span className="block truncate text-[0.78rem] text-ink-soft">{t("toolFotoSub")}</span>
              </span>
              <ArrowRight size={17} className="shrink-0 text-ink-soft" aria-hidden />
            </Link>

            <Link
              href="/tools/fotokopi"
              className={`${CARD} flex items-center gap-3.5 p-3.5 transition-colors hover:bg-[#faf9f7] active:scale-[0.99]`}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#eef2f7] text-[#2c4366] ring-1 ring-[#2c4366]/14">
                <Printer size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-bold text-ink">{t("toolFotokopiTitle")}</span>
                <span className="block truncate text-[0.78rem] text-ink-soft">{t("toolFotokopiSub")}</span>
              </span>
              <ArrowRight size={17} className="shrink-0 text-ink-soft" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
