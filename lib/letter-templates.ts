// Client-side Indonesian civic letter draft generator & A4 Canvas renderer.
// Everything runs locally in browser memory — zero data persisted or uploaded.

export type LetterKind = "pengantar_rtrw" | "domisili" | "pernyataan_status" | "surat_kuasa";

export type LetterFormData = {
  kind: LetterKind;
  fullName: string;
  nik: string;
  birthPlaceDate: string;
  gender: "Laki-laki" | "Perempuan";
  religion: string;
  occupation: string;
  address: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  city: string;
  purpose: string;
  // Optional extra fields for Surat Kuasa
  proxyName: string;
  proxyNik: string;
  proxyRelation: string;
  // Optional extra field for Pernyataan
  statementVariant: "belum_menikah" | "beda_nama" | "kehilangan";
  statementDetail: string;
};

export const DEFAULT_LETTER_FORM: LetterFormData = {
  kind: "pengantar_rtrw",
  fullName: "",
  nik: "",
  birthPlaceDate: "",
  gender: "Laki-laki",
  religion: "Islam",
  occupation: "",
  address: "",
  rt: "001",
  rw: "001",
  kelurahan: "",
  kecamatan: "",
  city: "",
  purpose: "Pengurusan dokumen kependudukan (KTP / KK / Akta)",
  proxyName: "",
  proxyNik: "",
  proxyRelation: "Anggota keluarga",
  statementVariant: "belum_menikah",
  statementDetail: "",
};

const fill = (v: string, fallback: string) => (v.trim() ? v.trim() : fallback);

function formatTodayId(): string {
  return new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildWhatsappRtMessage(d: LetterFormData): string {
  const name = fill(d.fullName, "[Nama Lengkap]");
  const nik = fill(d.nik, "[NIK 16 digit]");
  const ttl = fill(d.birthPlaceDate, "[Tempat, Tanggal Lahir]");
  const addr = fill(d.address, "[Alamat lengkap]");
  const rtRw = `RT ${fill(d.rt, "...")} / RW ${fill(d.rw, "...")}`;
  const purpose = fill(d.purpose, "[Keperluan surat]");

  return [
    `Selamat pagi/siang Bapak/Ibu Ketua RT ${fill(d.rt, "...")},`,
    "",
    "Mohon izin, saya bermaksud mengajukan *Surat Pengantar RT/RW* untuk keperluan:",
    `*${purpose}*`,
    "",
    "Berikut data diri saya:",
    `• Nama: ${name}`,
    `• NIK: ${nik}`,
    `• Tempat/Tgl Lahir: ${ttl}`,
    `• Jenis Kelamin: ${d.gender}`,
    `• Pekerjaan: ${fill(d.occupation, "-")}`,
    `• Alamat: ${addr}, ${rtRw}`,
    "",
    "Kira-kira kapan waktu yang pas untuk saya datang mengambil/tanda tangan surat pengantarnya? Terima kasih banyak sebelumnya.",
  ].join("\n");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/**
 * Renders a crisp, print-ready A4 Indonesian official draft letter onto an HTML5 Canvas (1240 × 1754 px).
 */
export function renderLetterCanvas(d: LetterFormData): HTMLCanvasElement {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const marginX = 110;
  const contentW = W - marginX * 2;
  const serif = "'Times New Roman', Georgia, serif";

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#111111";

  let y = 108;

  const rtStr = fill(d.rt, "...");
  const rwStr = fill(d.rw, "...");
  const kelStr = fill(d.kelurahan, "....................");
  const kecStr = fill(d.kecamatan, "....................");
  const cityStr = fill(d.city, "....................");
  const fullName = fill(d.fullName, "........................................");
  const nik = fill(d.nik, "........................................");
  const ttl = fill(d.birthPlaceDate, "........................................");
  const occ = fill(d.occupation, "........................................");
  const addr = `${fill(d.address, "........................................")}, RT ${rtStr} / RW ${rwStr}, Kel. ${kelStr}, Kec. ${kecStr}`;
  const purpose = fill(d.purpose, "Pengurusan dokumen kependudukan");

  // Header / Kop for RT/RW letter
  if (d.kind === "pengantar_rtrw") {
    ctx.textAlign = "center";
    ctx.font = `700 28px ${serif}`;
    ctx.fillText(`RUKUN TETANGGA ${rtStr} / RUKUN WARGA ${rwStr}`, W / 2, y);
    y += 38;
    ctx.font = `700 24px ${serif}`;
    ctx.fillText(`KELURAHAN ${kelStr.toUpperCase()} — KECAMATAN ${kecStr.toUpperCase()}`, W / 2, y);
    y += 34;
    ctx.font = `400 22px ${serif}`;
    ctx.fillText(cityStr.toUpperCase(), W / 2, y);
    y += 22;

    // Double official rule
    ctx.fillRect(marginX, y, contentW, 4);
    ctx.fillRect(marginX, y + 8, contentW, 1.5);
    y += 58;
  }

  // Title
  ctx.textAlign = "center";
  const titleMap: Record<LetterKind, string> = {
    pengantar_rtrw: "SURAT PENGANTAR",
    domisili: "SURAT PERNYATAAN DOMISILI",
    pernyataan_status:
      d.statementVariant === "beda_nama"
        ? "SURAT PERNYATAAN BEDA NAMA / DATA"
        : d.statementVariant === "kehilangan"
          ? "SURAT PERNYATAAN KEHILANGAN DOKUMEN"
          : "SURAT PERNYATAAN BELUM PERNAH MENIKAH",
    surat_kuasa: "SURAT KUASA PENGURUSAN BERKAS",
  };
  const title = titleMap[d.kind];
  ctx.font = `700 30px ${serif}`;
  ctx.fillText(title, W / 2, y);
  const tw = ctx.measureText(title).width;
  ctx.fillRect(W / 2 - tw / 2, y + 7, tw, 2.5);
  y += 38;

  if (d.kind === "pengantar_rtrw") {
    ctx.font = `400 22px ${serif}`;
    ctx.fillText(`Nomor: ....... / RT.${rtStr} / RW.${rwStr} / ${new Date().getFullYear()}`, W / 2, y);
    y += 54;
  } else {
    y += 34;
  }

  // Body opening
  ctx.textAlign = "left";
  ctx.font = `400 24px ${serif}`;
  const opening =
    d.kind === "pengantar_rtrw"
      ? `Yang bertanda tangan di bawah ini, Ketua RT ${rtStr} / RW ${rwStr} Kelurahan ${kelStr}, Kecamatan ${kecStr}, menerangkan dengan sebenarnya bahwa:`
      : "Saya yang bertanda tangan di bawah ini:";
  y = wrapText(ctx, opening, marginX, y, contentW, 38) + 22;

  // Identity table helper
  const drawFields = (rows: [string, string][]) => {
    const labelX = marginX + 24;
    const colonX = marginX + 310;
    const valX = marginX + 334;
    const valMaxW = W - marginX - valX;
    for (const [label, val] of rows) {
      ctx.font = `400 24px ${serif}`;
      ctx.fillText(label, labelX, y);
      ctx.fillText(":", colonX, y);
      ctx.font = label === "Nama Lengkap" ? `700 24px ${serif}` : `400 24px ${serif}`;
      y = wrapText(ctx, val, valX, y, valMaxW, 36) + 6;
    }
  };

  drawFields([
    ["Nama Lengkap", fullName],
    ["NIK", nik],
    ["Tempat / Tgl Lahir", ttl],
    ["Jenis Kelamin", d.gender],
    ["Agama", fill(d.religion, "Islam")],
    ["Pekerjaan", occ],
    ["Alamat", addr],
  ]);

  y += 22;
  ctx.font = `400 24px ${serif}`;

  if (d.kind === "pengantar_rtrw") {
    y = wrapText(
      ctx,
      `Orang tersebut di atas adalah benar warga kami yang berdomisili di lingkungan RT ${rtStr} / RW ${rwStr} Kelurahan ${kelStr}. Surat pengantar ini diberikan kepada yang bersangkutan untuk keperluan:`,
      marginX,
      y,
      contentW,
      38,
    );
    y += 14;
    ctx.font = `700 25px ${serif}`;
    y = wrapText(ctx, `“${purpose}”`, marginX + 24, y, contentW - 48, 38) + 18;
    ctx.font = `400 24px ${serif}`;
    y = wrapText(
      ctx,
      "Demikian surat pengantar ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya. Atas perhatian dan bantuannya, kami ucapkan terima kasih.",
      marginX,
      y,
      contentW,
      38,
    );
  } else if (d.kind === "domisili") {
    y = wrapText(
      ctx,
      `Dengan ini menyatakan dengan sesungguhnya bahwa saya benar-benar bertempat tinggal / berdomisili di alamat tersebut di atas (${addr}).`,
      marginX,
      y,
      contentW,
      38,
    );
    y += 14;
    y = wrapText(
      ctx,
      `Surat pernyataan ini saya buat dengan sebenarnya untuk keperluan: ${purpose}. Apabila di kemudian hari pernyataan ini tidak benar, saya bersedia mempertanggungjawabkannya sesuai ketentuan hukum yang berlaku.`,
      marginX,
      y,
      contentW,
      38,
    );
  } else if (d.kind === "pernyataan_status") {
    const stmtBody =
      d.statementVariant === "beda_nama"
        ? `Dengan ini menyatakan bahwa perbedaan penulisan nama/data pada dokumen saya (${fill(d.statementDetail, "sebutkan dokumen terkait")}) merujuk pada satu orang yang sama, yaitu diri saya sendiri.`
        : d.statementVariant === "kehilangan"
          ? `Dengan ini menyatakan bahwa dokumen kependudukan saya (${fill(d.statementDetail, "KTP-el / Kartu Keluarga / Akta")}) benar-benar telah hilang/rusak dan belum ditemukan hingga surat ini dibuat.`
          : "Dengan ini menyatakan dengan sesungguhnya bahwa sampai saat surat pernyataan ini dibuat, saya berstatus BELUM PERNAH MENIKAH baik secara agama maupun secara hukum negara.";
    y = wrapText(ctx, stmtBody, marginX, y, contentW, 38) + 14;
    y = wrapText(
      ctx,
      `Pernyataan ini saya buat dengan penuh kesadaran tanpa paksaan pihak mana pun untuk keperluan: ${purpose}. Apabila pernyataan ini tidak benar, saya bersedia menanggung akibat hukumnya.`,
      marginX,
      y,
      contentW,
      38,
    );
  } else if (d.kind === "surat_kuasa") {
    y = wrapText(ctx, "Dengan ini memberikan kuasa penuh kepada:", marginX, y, contentW, 38) + 14;
    drawFields([
      ["Nama Lengkap", fill(d.proxyName, "........................................")],
      ["NIK", fill(d.proxyNik, "........................................")],
      ["Hubungan", fill(d.proxyRelation, "Anggota keluarga")],
    ]);
    y += 16;
    ctx.font = `400 24px ${serif}`;
    y = wrapText(
      ctx,
      `Untuk mewakili saya dalam pengurusan dan pengambilan berkas administrasi kependudukan untuk keperluan: ${purpose}.`,
      marginX,
      y,
      contentW,
      38,
    );
    y += 12;
    y = wrapText(
      ctx,
      "Demikian surat kuasa ini saya buat dengan sebenarnya agar dapat digunakan sebagaimana mestinya.",
      marginX,
      y,
      contentW,
      38,
    );
  }

  // Signature area
  const sigY = Math.max(y + 68, 1260);
  const dateLine = `${fill(d.city, "................")}, ${formatTodayId()}`;

  if (d.kind === "pengantar_rtrw") {
    ctx.textAlign = "center";
    ctx.font = `400 23px ${serif}`;
    ctx.fillText("Mengetahui,", marginX + 220, sigY);
    ctx.fillText(`Ketua RW ${rwStr}`, marginX + 220, sigY + 34);
    ctx.fillText("( ........................................ )", marginX + 220, sigY + 195);

    ctx.fillText(dateLine, W - marginX - 220, sigY - 34);
    ctx.fillText("Hormat kami,", W - marginX - 220, sigY);
    ctx.fillText(`Ketua RT ${rtStr}`, W - marginX - 220, sigY + 34);
    ctx.fillText("( ........................................ )", W - marginX - 220, sigY + 195);
  } else if (d.kind === "surat_kuasa") {
    ctx.textAlign = "center";
    ctx.font = `400 23px ${serif}`;
    ctx.fillText("Penerima Kuasa,", marginX + 220, sigY + 34);
    ctx.fillText(`( ${fill(d.proxyName, "................................")} )`, marginX + 220, sigY + 195);

    ctx.fillText(dateLine, W - marginX - 220, sigY);
    ctx.fillText("Pemberi Kuasa,", W - marginX - 220, sigY + 34);
    // Materai box
    ctx.strokeStyle = "#888888";
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(W - marginX - 295, sigY + 62, 150, 74);
    ctx.setLineDash([]);
    ctx.font = `400 16px ${serif}`;
    ctx.fillStyle = "#666666";
    ctx.fillText("Materai Rp 10.000", W - marginX - 220, sigY + 105);
    ctx.fillStyle = "#111111";
    ctx.font = `700 23px ${serif}`;
    ctx.fillText(`( ${fullName} )`, W - marginX - 220, sigY + 195);
  } else {
    ctx.textAlign = "center";
    ctx.font = `400 23px ${serif}`;
    ctx.fillText(dateLine, W - marginX - 220, sigY);
    ctx.fillText("Yang membuat pernyataan,", W - marginX - 220, sigY + 34);
    ctx.strokeStyle = "#888888";
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(W - marginX - 295, sigY + 62, 150, 74);
    ctx.setLineDash([]);
    ctx.font = `400 16px ${serif}`;
    ctx.fillStyle = "#666666";
    ctx.fillText("Materai Rp 10.000", W - marginX - 220, sigY + 105);
    ctx.fillStyle = "#111111";
    ctx.font = `700 23px ${serif}`;
    ctx.fillText(`( ${fullName} )`, W - marginX - 220, sigY + 195);
  }

  // Subtle bottom watermark
  ctx.textAlign = "left";
  ctx.fillStyle = "#999999";
  ctx.font = "400 16px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Draft dibuat lokal via BerkasBeres — periksa kembali sebelum dicetak & ditandatangani.", marginX, H - 48);

  return canvas;
}
