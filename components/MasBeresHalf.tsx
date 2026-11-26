"use client";

import Image from "next/image";

// Static half-body Mas Beres facing left toward the Home hero copy,
// wearing a warm BerkasBeres orange jacket and holding the BERES folder.
export function MasBeresHalf() {
  return (
    <div className="relative flex h-[182px] w-full items-end justify-end pr-0.5 select-none" aria-hidden>
      {/* Subtle warm studio rim light behind his silhouette so hair & shoulders pop */}
      <div className="pointer-events-none absolute bottom-2 right-1 h-[146px] w-[146px] rounded-full bg-[radial-gradient(circle,rgba(255,134,82,0.28)_0%,rgba(242,84,27,0.1)_48%,transparent_72%)]" />

      <div className="relative h-[180px] w-[132px] overflow-hidden">
        <Image
          src="/mascot/mas-beres-hero-left.png"
          alt=""
          width={286}
          height={456}
          priority
          unoptimized
          draggable={false}
          className="h-auto w-full object-contain object-top drop-shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
        />
        {/* Soft bottom vignette so his waist blends cleanly into the espresso hero edge */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#190b06] via-[#190b06]/60 to-transparent" />
      </div>
    </div>
  );
}
