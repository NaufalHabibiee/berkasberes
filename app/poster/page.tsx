"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer } from "lucide-react";
import { SERVICES } from "@/lib/services";
import { useLang } from "@/lib/i18n";
import { useOrigin } from "@/lib/browser";
import { Logo, LangToggle, ServiceIcon } from "@/components/ui";

// Printable office poster: residents scan it at the kelurahan or from a
// WhatsApp group link. Used as the first shot of the demo video.
export default function PosterPage() {
  const { t, pick } = useLang();
  const [qr, setQr] = useState<string | null>(null);
  const origin = useOrigin();
  const url = origin.replace(/^https?:\/\//, "");

  useEffect(() => {
    if (!origin) return;
    QRCode.toDataURL(origin + "/", { margin: 1, width: 720, color: { dark: "#1c1f26", light: "#ffffff" } }).then(setQr);
  }, [origin]);

  return (
    <main className="flex flex-1 flex-col bg-white px-6 pb-10 pt-6">
      <div className="no-print mb-6 flex items-center justify-between">
        <LangToggle />
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#2a2f3a]">
          <Printer size={16} aria-hidden /> {t("print")}
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Logo size={40} />
        <Image
          src="/mascot/mas-beres-avatar.png"
          alt=""
          width={44}
          height={44}
          unoptimized
          className="size-11 rounded-2xl ring-1 ring-brand/25"
        />
      </div>

      <h1 className="mt-5 text-[2.25rem] font-extrabold leading-[1.06] tracking-[-0.025em] text-ink">{t("posterHead")}</h1>
      <p className="mt-2.5 text-[1.04rem] text-ink-soft">{t("posterSub")}</p>

      <div className="mt-6 self-center rounded-[28px] bg-white p-4 shadow-[0_14px_34px_-14px_rgba(242,84,27,0.28)] ring-4 ring-brand">
        {qr ? <Image src={qr} alt="QR BerkasBeres" width={268} height={268} unoptimized /> : <div className="size-[268px]" />}
      </div>
      <p className="mt-3 text-center text-[1rem] font-extrabold tracking-tight text-brand-deep tabular">{url}</p>

      <ul className="mt-7 grid grid-cols-2 gap-2.5">
        {SERVICES.map((s) => (
          <li key={s.id} className="flex items-center gap-2.5 rounded-2xl bg-[#f7f6f4] px-3 py-2.5 ring-1 ring-ink/[0.05]">
            <ServiceIcon id={s.id} size={34} surface="white" />
            <span className="min-w-0 text-[0.84rem] font-bold leading-tight text-ink">{pick(s.output)}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
