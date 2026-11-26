"use client";

import type { Category, DocType } from "@/lib/services";

// Custom geometric duotone icons designed specifically for BerkasBeres.
// Avoids thin monochrome boilerplate outlines and gives each category and
// document type a clear, calm civic identity.

/* -------------------------------------------------------------------------- */
/* BottomNav Icons (outline inactive -> solid duotone active)                 */
/* -------------------------------------------------------------------------- */

export function NavHomeIcon({ active = false }: { active?: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M3.6 10.6 10.8 4.4a1.9 1.9 0 0 1 2.4 0l7.2 6.2c.5.4.8 1 .8 1.6v6.7A2.1 2.1 0 0 1 19.1 21H4.9a2.1 2.1 0 0 1-2.1-2.1v-6.7c0-.6.3-1.2.8-1.6Z"
          fill="currentColor"
        />
        <rect x="9.5" y="13.5" width="5" height="7.5" rx="1.6" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4.2 10.7 11 4.9a1.6 1.6 0 0 1 2 0l6.8 5.8c.4.3.7.9.7 1.4v6.3a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8v-6.3c0-.5.3-1.1.7-1.4Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M9.75 20.2v-5a1.5 1.5 0 0 1 1.5-1.5h1.5a1.5 1.5 0 0 1 1.5 1.5v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function NavChatIcon({ active = false }: { active?: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3.5c4.97 0 9 3.58 9 8 0 4.42-4.03 8-9 8-1.26 0-2.46-.23-3.55-.64L4.2 20.4c-.55.2-1.1-.33-.92-.89l1.02-3.22C3.48 14.95 3 13.28 3 11.5c0-4.42 4.03-8 9-8Z"
          fill="currentColor"
        />
        <path d="M8.4 10.4h7.2M8.4 13.4h4.6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 4c4.7 0 8.5 3.36 8.5 7.5S16.7 19 12 19c-1.24 0-2.42-.24-3.48-.66l-3.7 1.32c-.4.14-.79-.24-.66-.65l.98-3.04A7.1 7.1 0 0 1 3.5 11.5C3.5 7.36 7.3 4 12 4Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M8.5 10.4h7M8.5 13.4h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Center raised FAB icon: crisp document viewfinder + camera shutter lens
export function NavScanFabIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4.2 8.2V6.3A2.1 2.1 0 0 1 6.3 4.2h1.9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M15.8 4.2h1.9a2.1 2.1 0 0 1 2.1 2.1v1.9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.8 15.8v1.9a2.1 2.1 0 0 1-2.1 2.1h-1.9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M8.2 19.8H6.3a2.1 2.1 0 0 1-2.1-2.1v-1.9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="7.4" y="7.8" width="9.2" height="8.4" rx="2.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.1" fill="currentColor" />
    </svg>
  );
}

export function NavNearbyIcon({ active = false }: { active?: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 2.8c-4.3 0-7.8 3.45-7.8 7.72 0 5.05 5.45 9.33 7.12 10.5a1.18 1.18 0 0 0 1.36 0c1.67-1.17 7.12-5.45 7.12-10.5 0-4.27-3.5-7.72-7.8-7.72Z"
          fill="currentColor"
        />
        <circle cx="12" cy="10.4" r="3" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3.4c-4.03 0-7.3 3.22-7.3 7.2 0 4.65 4.95 8.6 6.62 9.78a1.15 1.15 0 0 0 1.36 0c1.67-1.18 6.62-5.13 6.62-9.78 0-3.98-3.27-7.2-7.3-7.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.5" r="2.6" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  );
}

export function NavTicketIcon({ active = false }: { active?: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M4.8 5.5h14.4A1.8 1.8 0 0 1 21 7.3v2.45a2.25 2.25 0 0 0 0 4.5v2.45a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 16.7v-2.45a2.25 2.25 0 0 0 0-4.5V7.3a1.8 1.8 0 0 1 1.8-1.8Z"
          fill="currentColor"
        />
        <path d="M9.5 6.5v11" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2.2 2.4" />
        <rect x="12.5" y="9.5" width="4.5" height="5" rx="1" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 6h14a1.5 1.5 0 0 1 1.5 1.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5v-2.2a2.3 2.3 0 0 0 0-4.6V7.5A1.5 1.5 0 0 1 5 6Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M9.5 6.8v10.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeDasharray="2 2.4" />
      <path d="M13 10.2h3.5M13 13.6h2.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function NavVaultIcon({ active = false }: { active?: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M3.5 7.2A2.2 2.2 0 0 1 5.7 5h3.7c.6 0 1.15.27 1.52.73l1.1 1.37c.18.23.46.36.75.36h5.53a2.2 2.2 0 0 1 2.2 2.2v7.64a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2V7.2Z"
          fill="currentColor"
        />
        <path d="m8.8 13.4 2.1 2.1 4.4-4.4" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3.8 7.3A2 2 0 0 1 5.8 5.3h3.4c.55 0 1.07.25 1.41.68l.95 1.18c.18.22.44.34.72.34h5.92a2 2 0 0 1 2 2v7.7a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2V7.3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="m9 13.3 2 2 4.1-4.1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Unified Monochrome Ink Icon System (matches BottomNav solid-cutout craft)  */
/* -------------------------------------------------------------------------- */

export const CATEGORY_THEME: Record<Category, { bg: string; fg: string; soft: string; border: string }> = {
  family: { bg: "#F5F4F1", fg: "#1C1F26", soft: "#EBE9E4", border: "#E5E2DC" },
  identity: { bg: "#F5F4F1", fg: "#1C1F26", soft: "#EBE9E4", border: "#E5E2DC" },
  moving: { bg: "#F5F4F1", fg: "#1C1F26", soft: "#EBE9E4", border: "#E5E2DC" },
  letters: { bg: "#F5F4F1", fg: "#1C1F26", soft: "#EBE9E4", border: "#E5E2DC" },
};

export function CategoryIcon({ category, cutout = "#ffffff" }: { category: Category; cutout?: string }) {
  switch (category) {
    case "family":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="9" cy="8.2" r="3.2" fill="currentColor" />
          <path d="M3.2 18.8c.5-3.2 2.8-5.1 5.8-5.1s5.3 1.9 5.8 5.1a1 1 0 0 1-1 1.2H4.2a1 1 0 0 1-1-1.2Z" fill="currentColor" />
          <circle cx="16.2" cy="9.2" r="2.6" fill="currentColor" fillOpacity="0.58" />
          <path d="M15.4 14.2c2.5.3 4.5 1.9 5.2 4.6a1 1 0 0 1-1 1.2h-3.4" fill="currentColor" fillOpacity="0.58" />
        </svg>
      );
    case "identity":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="2.4" y="5" width="19.2" height="14" rx="2.5" fill="currentColor" />
          <rect x="5.4" y="8.4" width="4.8" height="7" rx="1.2" fill={cutout} />
          <path d="M12.6 10.4h5.6M12.6 14h4" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "moving":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M3.6 10.6 10.8 4.4a1.9 1.9 0 0 1 2.4 0l7.2 6.2c.5.4.8 1 .8 1.6v6.7A2.1 2.1 0 0 1 19.1 21H4.9a2.1 2.1 0 0 1-2.1-2.1v-6.7c0-.6.3-1.2.8-1.6Z"
            fill="currentColor"
          />
          <path d="M9.4 14.2h5.4M12.6 11.8l2.4 2.4-2.4 2.4" stroke={cutout} strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "letters":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="4.6" y="3" width="14.8" height="18" rx="2.3" fill="currentColor" />
          <path d="M8.2 8.4h7.6M8.2 12h5" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="14.6" cy="16" r="2.1" fill={cutout} />
        </svg>
      );
  }
}

function ServiceGlyph({ id, cutout }: { id: string; cutout: string }) {
  switch (id) {
    case "kk-menikah":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="9" cy="8.2" r="3.2" fill="currentColor" />
          <path d="M3.2 18.8c.5-3.2 2.8-5.1 5.8-5.1s5.3 1.9 5.8 5.1a1 1 0 0 1-1 1.2H4.2a1 1 0 0 1-1-1.2Z" fill="currentColor" />
          <circle cx="16.2" cy="9.2" r="2.6" fill="currentColor" fillOpacity="0.58" />
          <path d="M15.4 14.2c2.5.3 4.5 1.9 5.2 4.6a1 1 0 0 1-1 1.2h-3.4" fill="currentColor" fillOpacity="0.58" />
        </svg>
      );
    case "akta-lahir":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M6.4 3h7.8L19 7.8v11.4A1.8 1.8 0 0 1 17.2 21H6.4A1.8 1.8 0 0 1 4.6 19.2V4.8A1.8 1.8 0 0 1 6.4 3Z"
            fill="currentColor"
          />
          <path d="M13.8 3v4.2a1.2 1.2 0 0 0 1.2 1.2H19" stroke={cutout} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="11.8" cy="11.8" r="2.1" fill={cutout} />
          <path d="M8.6 17.2c.7-1.4 1.8-2 3.2-2s2.5.6 3.2 2" stroke={cutout} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "kia":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="2.5" y="5" width="19" height="14" rx="2.4" fill="currentColor" />
          <circle cx="8.2" cy="10.6" r="1.9" fill={cutout} />
          <path d="M5.8 15.4c.5-1.1 1.3-1.6 2.4-1.6s1.9.5 2.4 1.6" stroke={cutout} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M13.4 10.2h5M13.4 13.8h3.6" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "akta-kematian":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="4.6" y="3" width="14.8" height="18" rx="2.2" fill="currentColor" />
          <path d="M8.2 8.4h7.6M8.2 12h5.2" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="14.8" cy="16" r="2.1" fill={cutout} />
        </svg>
      );
    case "kk-ubah":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="3.8" y="3.4" width="13.8" height="17" rx="2.2" fill="currentColor" />
          <path d="M7.2 8.4h7M7.2 12h4.4" stroke={cutout} strokeWidth="1.85" strokeLinecap="round" />
          <path
            d="m13.6 18.2 5.4-5.4a1.55 1.55 0 0 1 2.2 2.2l-5.4 5.4-3.1.8.9-3Z"
            fill="currentColor"
            stroke={cutout}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "ktp-baru":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="2.4" y="5.4" width="17.8" height="13.4" rx="2.4" fill="currentColor" />
          <rect x="5.4" y="8.8" width="4.4" height="6.4" rx="1.1" fill={cutout} />
          <path d="M12.2 10.4h5M12.2 13.8h3.4" stroke={cutout} strokeWidth="1.85" strokeLinecap="round" />
          <circle cx="18.6" cy="6.6" r="3.9" fill="currentColor" stroke={cutout} strokeWidth="1.6" />
          <path d="M18.6 5.1v3M17.1 6.6h3" stroke={cutout} strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      );
    case "ktp-hilang":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="2.4" y="5.2" width="17.8" height="13.4" rx="2.4" fill="currentColor" />
          <rect x="5.4" y="8.6" width="4.4" height="6.4" rx="1.1" fill={cutout} />
          <path d="M12.2 10.2h4.6M12.2 13.6h2.6" stroke={cutout} strokeWidth="1.85" strokeLinecap="round" />
          <circle cx="18.4" cy="16.4" r="3.9" fill="currentColor" stroke={cutout} strokeWidth="1.6" />
          <path d="M18.4 14.6v2.1" stroke={cutout} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="18.4" cy="18.4" r="0.9" fill={cutout} />
        </svg>
      );
    case "kk-hilang":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="3.4" y="3.4" width="14.6" height="17" rx="2.2" fill="currentColor" />
          <path d="M6.8 8.2h7.8M6.8 11.6h4.6" stroke={cutout} strokeWidth="1.85" strokeLinecap="round" />
          <circle cx="16.2" cy="15.8" r="3.8" fill={cutout} stroke="currentColor" strokeWidth="2.1" />
          <path d="m19 18.6 2.2 2.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "pindah":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M3.6 10.6 10.8 4.4a1.9 1.9 0 0 1 2.4 0l7.2 6.2c.5.4.8 1 .8 1.6v6.7A2.1 2.1 0 0 1 19.1 21H4.9a2.1 2.1 0 0 1-2.1-2.1v-6.7c0-.6.3-1.2.8-1.6Z"
            fill="currentColor"
          />
          <path d="M9.4 14.2h5.4M12.6 11.8l2.4 2.4-2.4 2.4" stroke={cutout} strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "pindah-datang":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M3.6 10.6 10.8 4.4a1.9 1.9 0 0 1 2.4 0l7.2 6.2c.5.4.8 1 .8 1.6v6.7A2.1 2.1 0 0 1 19.1 21H4.9a2.1 2.1 0 0 1-2.1-2.1v-6.7c0-.6.3-1.2.8-1.6Z"
            fill="currentColor"
          />
          <path d="M12 10.8v5.4M9.6 14l2.4 2.4 2.4-2.4" stroke={cutout} strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "domisili":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M11.1 4.1a1.6 1.6 0 0 1 1.8 0l7.4 4.8c.7.4.4 1.5-.4 1.5H4.1c-.8 0-1.1-1.1-.4-1.5l7.4-4.8Z" fill="currentColor" />
          <rect x="4.8" y="10.2" width="14.4" height="8.6" rx="1.2" fill="currentColor" />
          <path d="M8.6 12.2v5M12 12.2v5M15.4 12.2v5" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
          <rect x="3.2" y="18.6" width="17.6" height="2.2" rx="1.1" fill="currentColor" />
        </svg>
      );
    case "sktm":
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="4.6" y="3" width="14.8" height="18" rx="2.2" fill="currentColor" />
          <path d="M8.2 8.2h7.6M8.2 11.6h4.6" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
          <path d="m11.8 16 1.6 1.6 3.2-3.4" stroke={cutout} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="4.6" y="3" width="14.8" height="18" rx="2.2" fill="currentColor" />
          <path d="M8.2 8.8h7.6M8.2 12.6h5.2" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
  }
}

export function ServiceBadge({
  id,
  size = 46,
  surface = "soft",
}: {
  id: string;
  size?: number;
  surface?: "soft" | "white" | "dark";
}) {
  const styles =
    surface === "dark"
      ? { box: "bg-white/12 text-white ring-1 ring-white/14", cutout: "#222736" }
      : surface === "white"
        ? { box: "bg-white text-ink ring-1 ring-ink/[0.08] shadow-[0_1px_2px_rgba(16,24,40,0.05)]", cutout: "#ffffff" }
        : { box: "bg-[#f5f4f1] text-ink ring-1 ring-ink/[0.05]", cutout: "#f5f4f1" };

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[14px] ${styles.box}`}
      style={{ width: size, height: size }}
    >
      <ServiceGlyph id={id} cutout={styles.cutout} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Document Type Icons (same crisp solid-cutout language for CheckFlow cards) */
/* -------------------------------------------------------------------------- */

export function DocTypeIcon({ type }: { type: DocType }) {
  const cutout = "#f5f4f1";
  switch (type) {
    case "ktp_el":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <rect x="2.4" y="5" width="19.2" height="14" rx="2.5" fill="currentColor" />
          <rect x="5.4" y="8.4" width="4.8" height="7" rx="1.2" fill={cutout} />
          <path d="M12.6 10.4h5.6M12.6 14h4" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "kartu_keluarga":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <rect x="2.4" y="4.4" width="19.2" height="15.2" rx="2.5" fill="currentColor" />
          <path d="M6 8.4h12" stroke={cutout} strokeWidth="2" strokeLinecap="round" />
          <rect x="6" y="11.4" width="12" height="5.2" rx="1" fill={cutout} />
          <path d="M10 11.4v5.2M14 11.4v5.2" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "buku_nikah":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <path d="M3.5 6.4A2.2 2.2 0 0 1 5.7 4.2h5.4v15.6H5.7a2.2 2.2 0 0 1-2.2-2.2V6.4Z" fill="currentColor" />
          <path d="M12.9 4.2h5.4a2.2 2.2 0 0 1 2.2 2.2v11.2a2.2 2.2 0 0 1-2.2 2.2h-5.4V4.2Z" fill="currentColor" />
          <circle cx="7.4" cy="11.2" r="1.5" fill={cutout} />
          <path d="M15.2 10h2.8M15.2 13.2h2.2" stroke={cutout} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "surat_kehilangan_polisi":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <path
            d="M12 3.2 19 6v5.6c0 4.4-3 7.6-7 9.2-4-1.6-7-4.8-7-9.2V6l7-2.8Z"
            fill="currentColor"
          />
          <path d="m9.2 11.8 2 2 3.8-4" stroke={cutout} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "surat_pengantar_rt_rw":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <rect x="4.6" y="3" width="14.8" height="18" rx="2.4" fill="currentColor" />
          <path d="M8.2 8.2h7.6M8.2 11.6h5" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="14.6" cy="15.8" r="2.2" fill={cutout} />
        </svg>
      );
    case "pas_foto":
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <rect x="5" y="3.2" width="14" height="17.6" rx="2.4" fill="currentColor" />
          <circle cx="12" cy="10" r="2.6" fill={cutout} />
          <path d="M8.2 17.2c.8-2 2.1-3 3.8-3s3 1 3.8 3" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-ink" aria-hidden>
          <path
            d="M6.4 3h7.8L19 7.8v11.4A1.8 1.8 0 0 1 17.2 21H6.4A1.8 1.8 0 0 1 4.6 19.2V4.8A1.8 1.8 0 0 1 6.4 3Z"
            fill="currentColor"
          />
          <path d="M13.8 3v4.2a1.2 1.2 0 0 0 1.2 1.2H19" stroke={cutout} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.2 12.2h7.6M8.2 15.8h5" stroke={cutout} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Clean Flat-Vector Stylized Mini-Map Graphic for Nearby Empty State         */
/* -------------------------------------------------------------------------- */

export function NearbyMapIllustration() {
  return (
    <div className="relative h-[132px] w-full overflow-hidden rounded-2xl bg-[#EEF2F6]" aria-hidden>
      <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        {/* Soft civic map blocks */}
        <rect x="0" y="0" width="400" height="140" fill="#EFF2F7" />
        <rect x="26" y="18" width="96" height="44" rx="10" fill="#E3E8F0" />
        <rect x="274" y="14" width="106" height="48" rx="10" fill="#DCF2E9" />
        <rect x="18" y="84" width="120" height="42" rx="10" fill="#E3E8F0" />
        <rect x="262" y="82" width="118" height="44" rx="10" fill="#E3E8F0" />
        <rect x="150" y="22" width="102" height="38" rx="10" fill="#E7ECF4" />
        {/* Crisp white road network */}
        <path d="M-10 70 H410" stroke="#FFFFFF" strokeWidth="14" />
        <path d="M138 -10 V150" stroke="#FFFFFF" strokeWidth="11" />
        <path d="M256 -10 V150" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M138 70 Q198 70 256 42" stroke="#F2541B" strokeWidth="3.5" strokeDasharray="6 6" fill="none" opacity="0.65" />
        {/* Pulsing center pin */}
        <circle cx="200" cy="70" r="24" fill="#F2541B" opacity="0.14" />
        <circle cx="200" cy="70" r="14" fill="#F2541B" opacity="0.22" />
        <path
          d="M200 44c-8.3 0-15 6.6-15 14.8 0 9.6 10.6 17.8 13.8 20.1a2.1 2.1 0 0 0 2.4 0c3.2-2.3 13.8-10.5 13.8-20.1 0-8.2-6.7-14.8-15-14.8Z"
          fill="#F2541B"
        />
        <circle cx="200" cy="58.5" r="5.2" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
