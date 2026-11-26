// Reads what an OCR pass found on a document photo: which document it is, the
// date it was issued and any "valid until" date. Pure functions, no network and
// no browser APIs, so the same code runs in the app and in the accuracy test.
// Nothing here ever sees or stores a name or a NIK: only keywords and dates are
// looked for, and only their results leave this module.

import type { DocType, Requirement } from "@/lib/services";

export type Verdict = "ready" | "manual" | "mismatch" | "expired";
export type VerdictReason = "ok" | "unreadable" | "no_date" | "too_old" | "expired" | "no_text_check";

export type ReadResult = {
  detected: DocType | "other";
  scores: Partial<Record<DocType, number>>;
  confidence: number; // 0..1
  issued: string | null; // ISO date printed as the issue date
  validUntil: string | null; // ISO date after "berlaku"
};

// Keywords per document type. A title phrase is worth 3, a supporting word 1.
// A type counts as recognised at TYPE_MIN or more.
const TYPE_MIN = 3;
const KEYWORDS: Partial<Record<DocType, [string, number][]>> = {
  surat_pengantar_rt_rw: [
    ["SURAT PENGANTAR", 3],
    ["KETUA RT", 1],
    ["KETUA RW", 1],
    ["RUKUN TETANGGA", 1],
    ["RUKUN WARGA", 1],
    ["MENERANGKAN BAHWA", 1],
  ],
  kartu_keluarga: [
    ["KARTU KELUARGA", 3],
    ["KEPALA KELUARGA", 2],
    ["HUBUNGAN DALAM KELUARGA", 2],
    ["NAMA LENGKAP", 1],
  ],
  ktp_el: [
    ["PROVINSI", 1],
    ["TEMPAT TGL LAHIR", 2],
    ["GOL DARAH", 2],
    ["KEWARGANEGARAAN", 2],
    ["BERLAKU HINGGA", 1],
    ["SEUMUR HIDUP", 1],
    ["AGAMA", 1],
  ],
  buku_nikah: [
    ["KUTIPAN AKTA NIKAH", 3],
    ["BUKU NIKAH", 3],
    ["AKTA PERKAWINAN", 3],
    ["KANTOR URUSAN AGAMA", 1],
    ["SUAMI", 1],
    ["ISTRI", 1],
  ],
  akta_kelahiran: [
    ["KUTIPAN AKTA KELAHIRAN", 3],
    ["AKTA KELAHIRAN", 3],
    ["REGISTER", 1],
    ["PENCATATAN SIPIL", 1],
  ],
  surat_keterangan_lahir: [
    ["SURAT KETERANGAN LAHIR", 3],
    ["KETERANGAN KELAHIRAN", 3],
    ["BIDAN", 1],
    ["RUMAH SAKIT", 1],
    ["TELAH LAHIR", 1],
  ],
  surat_keterangan_kematian: [
    ["SURAT KETERANGAN KEMATIAN", 3],
    ["KETERANGAN KEMATIAN", 3],
    ["MENINGGAL DUNIA", 2],
    ["TELAH MENINGGAL", 2],
  ],
  surat_pindah: [
    ["SURAT KETERANGAN PINDAH", 3],
    ["SKPWNI", 3],
    ["DAERAH ASAL", 1],
    ["DAERAH TUJUAN", 1],
    ["ALASAN PINDAH", 1],
  ],
  surat_kehilangan_polisi: [
    ["KEPOLISIAN", 1],
    ["TANDA TERIMA LAPORAN", 3],
    ["SURAT KETERANGAN KEHILANGAN", 3],
    ["KEHILANGAN", 1],
    ["LAPORAN", 1],
  ],
  ijazah: [
    ["IJAZAH", 3],
    ["STTB", 3],
    ["KEPALA SEKOLAH", 1],
    ["DINYATAKAN LULUS", 2],
  ],
};

// Photos have no text to read, so these are always left to the officer.
const NO_TEXT_TYPES: DocType[] = ["pas_foto"];

const MONTHS = [
  "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI",
  "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER",
];

function lev(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// OCR slips a letter now and then, so longer words may be off by one or two characters.
const tolerance = (w: string) => (w.length >= 9 ? 2 : w.length >= 5 ? 1 : 0);
const sameWord = (token: string, word: string) => lev(token, word) <= tolerance(word);

export function tokens(text: string): string[] {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function hasPhrase(toks: string[], phrase: string): boolean {
  const words = phrase.split(" ");
  for (let i = 0; i + words.length <= toks.length; i++) {
    let ok = true;
    for (let j = 0; j < words.length; j++) {
      if (!sameWord(toks[i + j], words[j])) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function monthIndex(word: string): number {
  const w = word.toUpperCase();
  if (w === "NOPEMBER") return 10;
  let best = -1, bestD = 99;
  MONTHS.forEach((m, i) => {
    const d = lev(w, m);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return bestD <= tolerance(MONTHS[best]) ? best : -1;
}

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const validDate = (y: number, m: number, d: number) => y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31;

// "O" and "I" read as digits are the usual OCR mistake inside a date.
const fixDigits = (s: string) => s.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1");

type Found = { date: string; index: number; afterPlace: boolean };

export function findDates(text: string): Found[] {
  const up = text.toUpperCase();
  const out: Found[] = [];

  // 12 Maret 2026
  const long = /(\b[0-9OIl|]{1,2})\s*([A-Z]{3,10})\s*(2[0O][0-9OIl|]{2})\b/g;
  for (let m = long.exec(up); m; m = long.exec(up)) {
    const mi = monthIndex(m[2]);
    if (mi < 0) continue;
    const d = Number(fixDigits(m[1])), y = Number(fixDigits(m[3]));
    if (!validDate(y, mi + 1, d)) continue;
    const before = up.slice(Math.max(0, m.index - 30), m.index);
    out.push({ date: iso(y, mi + 1, d), index: m.index, afterPlace: /[A-Z]{3,}\s*,\s*$/.test(before) });
  }

  // 12-03-2026, 12/03/2026, 12.03.2026
  const num = /\b([0-3]?[0-9OIl|])\s*[-/.]\s*([01]?[0-9OIl|])\s*[-/.]\s*(2[0O][0-9OIl|]{2})\b/g;
  for (let m = num.exec(up); m; m = num.exec(up)) {
    const d = Number(fixDigits(m[1])), mo = Number(fixDigits(m[2])), y = Number(fixDigits(m[3]));
    if (!validDate(y, mo, d)) continue;
    const before = up.slice(Math.max(0, m.index - 30), m.index);
    out.push({ date: iso(y, mo, d), index: m.index, afterPlace: /[A-Z]{3,}\s*,\s*$/.test(before) });
  }
  return out.sort((a, b) => a.index - b.index);
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Issue date: the "Place, 12 March 2026" line near the signature if there is
// one, otherwise the latest date that is not in the future. Birth dates and
// other older dates on the page are ignored that way.
export function pickIssued(dates: Found[], today: string): string | null {
  const ok = dates.filter((d) => d.date <= addDays(today, 1));
  const place = ok.filter((d) => d.afterPlace);
  const pool = place.length ? place : ok;
  if (!pool.length) return null;
  return pool.map((d) => d.date).sort().at(-1) ?? null;
}

function pickValidUntil(text: string, dates: Found[]): string | null {
  const up = text.toUpperCase();
  const m = /BERLAKU\s*(HINGGA|SAMPAI|S\/D|SD)?/.exec(up);
  if (!m) return null;
  const after = up.slice(m.index, m.index + 60);
  if (/SEUMUR\s*HIDUP/.test(after)) return null;
  return dates.find((d) => d.index >= m.index && d.index <= m.index + 60)?.date ?? null;
}

export function interpret(text: string, today: string): ReadResult {
  const toks = tokens(text);
  const scores: Partial<Record<DocType, number>> = {};
  for (const [type, words] of Object.entries(KEYWORDS) as [DocType, [string, number][]][]) {
    let s = 0;
    for (const [phrase, weight] of words) if (hasPhrase(toks, phrase)) s += weight;
    scores[type] = s;
  }
  const ranked = (Object.entries(scores) as [DocType, number][]).sort((a, b) => b[1] - a[1]);
  const [top, topScore] = ranked[0] ?? ["other", 0];
  const second = ranked[1]?.[1] ?? 0;
  const detected: ReadResult["detected"] = topScore >= TYPE_MIN && topScore > second ? top : "other";
  const dates = findDates(text);
  return {
    detected,
    scores,
    confidence: Math.min(1, topScore / 6),
    issued: pickIssued(dates, today),
    validUntil: pickValidUntil(text, dates),
  };
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

// Turns one reading into the status shown to the resident.
// The reader never approves anything: "ready" only means the page looks like the
// required document and nothing visible argues against it. The officer still
// checks the original, including the stamp and signature, which are not read here.
export function verdictFor(req: Requirement, read: ReadResult, today: string): { verdict: Verdict; reason: VerdictReason } {
  if (NO_TEXT_TYPES.includes(req.type)) return { verdict: "manual", reason: "no_text_check" };

  const own = read.scores[req.type] ?? 0;
  if (own >= TYPE_MIN && read.detected === req.type) {
    if (req.hasExpiry && read.validUntil && read.validUntil < today) return { verdict: "expired", reason: "expired" };
    if (req.maxAgeDays) {
      if (!read.issued) return { verdict: "manual", reason: "no_date" };
      if (daysBetween(read.issued, today) > req.maxAgeDays) return { verdict: "expired", reason: "too_old" };
    }
    return { verdict: "ready", reason: "ok" };
  }
  if (read.detected !== "other" && read.detected !== req.type && own < 2) return { verdict: "mismatch", reason: "ok" };
  return { verdict: "manual", reason: "unreadable" };
}
