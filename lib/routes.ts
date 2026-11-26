import { PLACE_LABEL, type DocType, type Lang, type PlaceKind, type Service, type Text } from "./services";
import type { VaultDocMeta } from "./vault";

export type RouteStop = {
  id: string;
  kind: PlaceKind | "rtrw";
  title: Text;
  hours: Text;
  bringIn: Text;
  takeHome: Text;
  tip?: Text;
  /** Optional query param value for /nearby?kind=... */
  nearbyKind?: PlaceKind;
};

export function getServiceRoute(service: Service): RouteStop[] {
  const needsRtRw = service.requirements.some((r) => r.type === "surat_pengantar_rt_rw");
  const stops: RouteStop[] = [];

  if (needsRtRw) {
    stops.push({
      id: "rtrw",
      kind: "rtrw",
      title: { en: "Neighborhood leader (RT & RW)", id: "Ketua RT & RW setempat" },
      hours: { en: "Usually morning or evening at RT/RW house", id: "Biasanya pagi/sore di rumah Pak RT & RW" },
      bringIn: {
        en: "Original KTP-el & Family Card (KK) to verify residence.",
        id: "KTP-el & Kartu Keluarga (KK) asli untuk verifikasi warga.",
      },
      takeHome: {
        en: "Signed & stamped RT/RW cover letter (check the date!).",
        id: "Surat Pengantar RT/RW bertanda tangan & berstempel (cek tanggalnya!).",
      },
      tip: {
        en: "You can prepare the draft or WhatsApp message first via the Draft Letter tool.",
        id: "Kamu bisa siapkan draft surat atau pesan WA dulu lewat fitur Draft Surat.",
      },
    });
  }

  for (const place of service.places) {
    if (place === "police") {
      stops.push({
        id: "police",
        kind: "police",
        title: PLACE_LABEL.police,
        hours: { en: "SPKT counter — usually open 24 hours", id: "Loket SPKT — umumnya buka 24 jam" },
        bringIn: {
          en: "Photocopy of the lost card (if any) and your Family Card (KK) to check the NIK.",
          id: "Fotokopi kartu yang hilang (jika ada) dan Kartu Keluarga (KK) untuk cek NIK.",
        },
        takeHome: {
          en: "Official Police Loss Report (Surat Keterangan Kehilangan) with stamp.",
          id: "Surat Keterangan Kehilangan resmi dari kepolisian lengkap dengan stempel.",
        },
        nearbyKind: "police",
      });
    } else if (place === "kelurahan") {
      const isFinalAtKelurahan = service.places[service.places.length - 1] === "kelurahan";
      stops.push({
        id: "kelurahan",
        kind: "kelurahan",
        title: PLACE_LABEL.kelurahan,
        hours: { en: "Mon–Fri, approx. 08:00–15:00 local time", id: "Senin–Jumat, sekitar 08.00–15.00 WIB" },
        bringIn: {
          en: "All required original documents + 2 photocopies inside a neat folder.",
          id: "Seluruh dokumen asli sesuai daftar + fotokopi 2 rangkap di dalam map rapi.",
        },
        takeHome: isFinalAtKelurahan
          ? {
              en: `Your finished ${service.output.en} signed & stamped by the Lurah.`,
              id: `${service.output.id} yang sudah ditandatangani & distempel Lurah.`,
            }
          : {
              en: "Kelurahan cover letter / registration form (e.g. F-1.01 / F-1.02) for the next office.",
              id: "Surat pengantar kelurahan / formulir permohonan (mis. F-1.01 / F-1.02) untuk tahap berikutnya.",
            },
        tip: {
          en: "Some regions accept online submissions via local Dukcapil apps — ask the front desk.",
          id: "Beberapa daerah sudah mendukung pengajuan online (mis. aplikasi Dukcapil daerah) — tanyakan di loket.",
        },
        nearbyKind: "kelurahan",
      });
    } else if (place === "kecamatan") {
      stops.push({
        id: "kecamatan",
        kind: "kecamatan",
        title: PLACE_LABEL.kecamatan,
        hours: { en: "Mon–Fri, approx. 08:00–15:00 local time", id: "Senin–Jumat, sekitar 08.00–15.00 WIB" },
        bringIn: {
          en: "All original requirements + kelurahan/police letters.",
          id: "Seluruh berkas asli + surat dari kelurahan/kepolisian.",
        },
        takeHome:
          service.id === "ktp-baru"
            ? {
                en: "Biometric recording receipt (photo & fingerprints) and your new KTP-el.",
                id: "Bukti perekaman biometrik (foto & sidik jari) serta KTP-el baru.",
              }
            : {
                en: "Signed verification / replacement receipt or newly printed card.",
                id: "Tanda terima proses atau kartu pengganti jika blanko tersedia di kecamatan.",
              },
        nearbyKind: "kecamatan",
      });
    } else if (place === "dukcapil") {
      stops.push({
        id: "dukcapil",
        kind: "dukcapil",
        title: PLACE_LABEL.dukcapil,
        hours: { en: "Mon–Fri, approx. 08:00–15:00 (check local MPP hours)", id: "Senin–Jumat, sekitar 08.00–15.00 (cek jam MPP setempat)" },
        bringIn: {
          en: "Complete folder from previous steps + original KTP & KK.",
          id: "Map berkas lengkap dari tahap sebelumnya + KTP & KK asli.",
        },
        takeHome: {
          en: `Official ${service.output.en} (now printed on HVS A4 with QR barcode, or digital PDF via email/WA).`,
          id: `${service.output.id} resmi (kini dicetak di kertas HVS A4 ber-QR, atau PDF resmi via email/WA).`,
        },
        tip: {
          en: "Keep an active email & WhatsApp number ready — Dukcapil often sends the digital PDF there.",
          id: "Siapkan alamat email & nomor WA aktif — Dukcapil sering mengirim file PDF dokumen resmi ke sana.",
        },
        nearbyKind: "dukcapil",
      });
    } else if (place === "kua") {
      stops.push({
        id: "kua",
        kind: "kua",
        title: PLACE_LABEL.kua,
        hours: { en: "Mon–Fri, approx. 08:00–15:00 local time", id: "Senin–Jumat, sekitar 08.00–15.00 WIB" },
        bringIn: { en: "Original documents + cover letters.", id: "Dokumen asli + surat pengantar." },
        takeHome: { en: "Verified KUA letter / certificate.", id: "Surat atau kutipan resmi dari KUA." },
        nearbyKind: "kua",
      });
    }
  }

  return stops;
}

export type CopyRule = {
  originals: boolean;
  copies: number; // recommended photocopies
  note: Text;
};

export function getCopyRule(type: DocType): CopyRule {
  switch (type) {
    case "pas_foto":
      return {
        originals: true,
        copies: 2,
        note: { en: "Print 2–4 sheets (3×4 or 4×6)", id: "Cetak 2–4 lembar (3×4 atau 4×6)" },
      };
    case "surat_pengantar_rt_rw":
    case "surat_kehilangan_polisi":
    case "surat_keterangan_lahir":
    case "surat_keterangan_kematian":
    case "surat_pindah":
      return {
        originals: true,
        copies: 1,
        note: { en: "Original handed in + 1 copy for your backup", id: "Asli diserahkan + 1 fotokopi untuk arsipmu" },
      };
    default:
      return {
        originals: true,
        copies: 2,
        note: { en: "Bring original (shown only) + 2 clear photocopies", id: "Bawa asli (ditunjukkan) + 2 lembar fotokopi jelas" },
      };
  }
}

export function buildWhatsappChecklist(
  service: Service,
  lang: Lang,
  docStatuses: Record<string, VaultDocMeta | undefined>,
  packedIds: string[],
): string {
  const isId = lang === "id";
  const stops = getServiceRoute(service);
  const packed = new Set(packedIds);

  const lines: string[] = [];
  lines.push(isId ? `*Checklist Berkas — ${service.output.id}*` : `*Document Checklist — ${service.output.en}*`);
  lines.push(isId ? `Keperluan: ${service.title.id}` : `Service: ${service.title.en}`);
  lines.push("");
  lines.push(isId ? "*Dokumen yang perlu disiapkan:*" : "*Documents to prepare:*");

  service.requirements.forEach((req, idx) => {
    const meta = docStatuses[req.id];
    const isPacked = packed.has(req.id);
    const rule = getCopyRule(req.type);
    const mark = isPacked || meta?.status === "ready" ? "✅" : meta?.status === "manual" ? "🟡" : "⬜";
    const statusLabel = isPacked
      ? isId
        ? "Sudah di map"
        : "Packed"
      : meta?.status === "ready"
        ? isId
          ? "Lolos cek HP"
          : "Checked OK"
        : meta?.status === "manual"
          ? isId
            ? "Cek manual"
            : "Manual check"
          : isId
            ? "Belum dicek"
            : "Not checked yet";
    lines.push(`${mark} ${idx + 1}. ${req.name[lang]} (${statusLabel})`);
    lines.push(`   ↳ ${rule.note[lang]}`);
  });

  lines.push("");
  lines.push(isId ? "*Perlengkapan tambahan:*" : "*Extra items:*");
  lines.push(isId ? "• Map plastik / snelhecter + pulpen tinta hitam" : "• Plastic folder + black pen");
  lines.push(isId ? "• Alamat email & nomor WA aktif (untuk file PDF Dukcapil)" : "• Active email & WhatsApp (for digital Dukcapil PDF)");
  lines.push("");
  lines.push(isId ? "*Urutan kantor yang dituju:*" : "*Office visit order:*");
  stops.forEach((st, i) => {
    lines.push(`${i + 1}. ${st.title[lang]}`);
  });
  lines.push("");
  lines.push(
    isId
      ? "Catatan: Pengurusan administrasi kependudukan resmi GRATIS (Rp 0) sesuai UU No. 24/2013."
      : "Note: Official civil registration services are FREE (Rp 0) under Indonesian Law No. 24/2013.",
  );
  lines.push("— BerkasBeres");

  return lines.join("\n");
}

/** Renders a clean printable A4 canvas for the service's physical packing list & route. */
export function renderPackingListCanvas(
  service: Service,
  lang: Lang,
  docStatuses: Record<string, VaultDocMeta | undefined>,
  packedIds: string[],
): HTMLCanvasElement {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const isId = lang === "id";
  const packed = new Set(packedIds);
  const stops = getServiceRoute(service);

  // Clean paper background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Top dark espresso header band
  ctx.fillStyle = "#1c1f26";
  ctx.fillRect(0, 0, W, 210);
  ctx.fillStyle = "#f2541b";
  ctx.fillRect(0, 210, W, 8);

  ctx.fillStyle = "#ffd5bf";
  ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("BERKASBERES · DAFTAR BAWAAN & RUTE URUS", 72, 74);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(service.output[lang], 72, 134);

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "500 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const dateStr = new Date().toLocaleDateString(isId ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  ctx.fillText(`${service.title[lang]}  ·  ${dateStr}`, 72, 178);

  let y = 278;

  // Section 1: Documents
  ctx.fillStyle = "#1c1f26";
  ctx.font = "800 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(isId ? "1. Daftar Dokumen di Dalam Map" : "1. Documents to Pack in Folder", 72, y);
  y += 28;

  service.requirements.forEach((req) => {
    const meta = docStatuses[req.id];
    const isPacked = packed.has(req.id) || meta?.status === "ready";
    const rule = getCopyRule(req.type);

    // Card box
    ctx.fillStyle = "#f7f6f4";
    ctx.fillRect(72, y, W - 144, 102);
    ctx.strokeStyle = "#ebe9e4";
    ctx.lineWidth = 2;
    ctx.strokeRect(72, y, W - 144, 102);

    // Checkbox
    ctx.strokeStyle = isPacked ? "#15803d" : "#8b92a1";
    ctx.lineWidth = 3;
    ctx.strokeRect(100, y + 32, 34, 34);
    if (isPacked) {
      ctx.fillStyle = "#15803d";
      ctx.fillRect(100, y + 32, 34, 34);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(108, y + 49);
      ctx.lineTo(115, y + 57);
      ctx.lineTo(127, y + 41);
      ctx.stroke();
    }

    ctx.fillStyle = "#1c1f26";
    ctx.font = "700 25px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(req.name[lang], 156, y + 46);

    ctx.fillStyle = "#5a606f";
    ctx.font = "500 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(rule.note[lang], 156, y + 80);

    y += 116;
  });

  // Extra physical items
  y += 16;
  ctx.fillStyle = "#eaf6ee";
  ctx.fillRect(72, y, W - 144, 84);
  ctx.fillStyle = "#15803d";
  ctx.font = "700 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isId
      ? "✓ Jangan lupa: Map plastik, pulpen tinta hitam, email & nomor WA aktif"
      : "✓ Don't forget: Plastic folder, black pen, active email & WhatsApp number",
    98,
    y + 36,
  );
  ctx.fillStyle = "#1f5132";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isId
      ? "Pengurusan Adminduk resmi GRATIS (Rp 0) berdasarkan UU No. 24 Tahun 2013."
      : "Official civil registration is FREE (Rp 0) under Indonesian Law No. 24/2013.",
    98,
    y + 68,
  );

  y += 136;

  // Section 2: Route steps
  ctx.fillStyle = "#1c1f26";
  ctx.font = "800 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(isId ? "2. Urutan Kantor yang Dituju" : "2. Office Visit Route", 72, y);
  y += 30;

  stops.forEach((st, idx) => {
    if (y > H - 180) return;
    ctx.fillStyle = "#f2541b";
    ctx.beginPath();
    ctx.arc(96, y + 26, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(idx + 1), 96, y + 34);
    ctx.textAlign = "left";

    ctx.fillStyle = "#1c1f26";
    ctx.font = "700 25px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(st.title[lang], 134, y + 32);

    ctx.fillStyle = "#5a606f";
    ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`${isId ? "Bawa pulang:" : "Bring home:"} ${st.takeHome[lang]}`, 134, y + 64, W - 210);

    y += 96;
  });

  // Footer
  ctx.fillStyle = "#8b92a1";
  ctx.font = "500 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isId
      ? "Dibuat secara lokal di HP-mu lewat BerkasBeres — tanpa menyimpan data pribadi."
      : "Generated locally on your phone with BerkasBeres — no personal data stored.",
    72,
    H - 52,
  );

  return canvas;
}
