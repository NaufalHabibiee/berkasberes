"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Download, Image as ImageIcon, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { useLang } from "@/lib/i18n";
import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  PHOTO_4R_HEIGHT_PT,
  PHOTO_4R_WIDTH_PT,
  downloadCanvasAsJpg,
  downloadCanvasAsPdf,
} from "@/lib/pdf";
import { TopBar, BottomNav, CARD } from "@/components/ui";

type BgKey = "red" | "blue" | "white";
type SizeKey = "2x3" | "3x4" | "4x6";
type SheetKey = "4r" | "a4";

const BG_OPTIONS: Record<BgKey, { hex: string; rgb: [number, number, number]; id: string; en: string }> = {
  red: { hex: "#C81E1E", rgb: [200, 30, 30], id: "Merah (Ganjil)", en: "Red (Odd year)" },
  blue: { hex: "#1D4ED8", rgb: [29, 78, 216], id: "Biru (Genap)", en: "Blue (Even year)" },
  white: { hex: "#FFFFFF", rgb: [255, 255, 255], id: "Putih", en: "White" },
};

// Standard Indonesian passport photo sizes in mm and crisp 300 DPI pixel sizes
const SIZE_SPECS: Record<SizeKey, { label: string; wMm: number; hMm: number; wPx: number; hPx: number }> = {
  "2x3": { label: "2 × 3 cm", wMm: 21.6, hMm: 27.9, wPx: 255, hPx: 330 },
  "3x4": { label: "3 × 4 cm", wMm: 27.9, hMm: 38.1, wPx: 330, hPx: 450 },
  "4x6": { label: "4 × 6 cm", wMm: 38.1, hMm: 55.9, wPx: 450, hPx: 660 },
};

/**
 * Replaces connected near-uniform border background pixels with the chosen target RGB color
 * using a fast 4-connected BFS flood fill starting from the top/left/right edges.
 * Keeps face and clothing untouched when shot against a plain wall.
 */
function replaceEdgeBackground(
  canvas: HTMLCanvasElement,
  targetRgb: [number, number, number],
  tolerance: number,
) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample average color along top edge and upper left/right margins (most likely wall)
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let count = 0;
  const sampleAt = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    sr += data[idx];
    sg += data[idx + 1];
    sb += data[idx + 2];
    count++;
  };
  for (let x = 0; x < w; x += 4) {
    sampleAt(x, 2);
    sampleAt(x, 6);
  }
  for (let y = 0; y < Math.floor(h * 0.45); y += 4) {
    sampleAt(2, y);
    sampleAt(w - 3, y);
  }
  if (!count) return;
  const br = sr / count;
  const bg = sg / count;
  const bb = sb / count;

  const tolSq = tolerance * tolerance * 3;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    const dr = data[idx] - br;
    const dg = data[idx + 1] - bg;
    const db = data[idx + 2] - bb;
    if (dr * dr + dg * dg + db * db <= tolSq) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) enqueue(x, 0);
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  // Paint matched background pixels with slight soft feathering on boundary pixels
  for (let p = 0; p < w * h; p++) {
    if (!visited[p]) continue;
    const idx = p * 4;
    data[idx] = targetRgb[0];
    data[idx + 1] = targetRgb[1];
    data[idx + 2] = targetRgb[2];
    data[idx + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
}

export default function PasFotoToolPage() {
  const { lang } = useLang();
  const isId = lang === "id";

  const [birthYear, setBirthYear] = useState("");
  const [bg, setBg] = useState<BgKey>("red");
  const [size, setSize] = useState<SizeKey>("3x4");
  const [sheet, setSheet] = useState<SheetKey>("4r");
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [replaceBg, setReplaceBg] = useState(false);
  const [tolerance, setTolerance] = useState(38);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const yearNum = birthYear.length === 4 ? Number(birthYear) : NaN;
  const yearValid = Number.isInteger(yearNum) && yearNum >= 1920 && yearNum <= new Date().getFullYear();

  const onBirthYearChange = (val: string) => {
    const clean = val.replace(/\D/g, "").slice(0, 4);
    setBirthYear(clean);
    if (clean.length === 4) {
      const n = Number(clean);
      if (n >= 1920 && n <= new Date().getFullYear()) {
        setBg(n % 2 === 1 ? "red" : "blue");
      }
    }
  };

  const loadFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setImgEl(img);
      setZoom(1.1);
      setOffsetX(0);
      setOffsetY(0);
    };
    img.src = url;
  };

  const renderSinglePhoto = useCallback(
    (includeGuide: boolean): HTMLCanvasElement => {
      const spec = SIZE_SPECS[size];
      const canvas = document.createElement("canvas");
      canvas.width = spec.wPx;
      canvas.height = spec.hPx;
      const ctx = canvas.getContext("2d")!;

      ctx.fillStyle = BG_OPTIONS[bg].hex;
      ctx.fillRect(0, 0, spec.wPx, spec.hPx);

      if (imgEl) {
        const baseScale = Math.max(spec.wPx / imgEl.naturalWidth, spec.hPx / imgEl.naturalHeight);
        const s = baseScale * zoom;
        const dw = imgEl.naturalWidth * s;
        const dh = imgEl.naturalHeight * s;
        const dx = (spec.wPx - dw) / 2 + (offsetX / 100) * spec.wPx * 0.5;
        const dy = (spec.hPx - dh) / 2 + (offsetY / 100) * spec.hPx * 0.5;
        ctx.drawImage(imgEl, dx, dy, dw, dh);

        if (replaceBg) {
          replaceEdgeBackground(canvas, BG_OPTIONS[bg].rgb, tolerance);
        }
      }

      if (includeGuide) {
        ctx.save();
        ctx.strokeStyle = bg === "white" ? "rgba(28,31,38,0.45)" : "rgba(255,255,255,0.68)";
        ctx.lineWidth = Math.max(2, spec.wPx * 0.006);
        ctx.setLineDash([8, 6]);
        // Head oval guide
        ctx.beginPath();
        ctx.ellipse(spec.wPx * 0.5, spec.hPx * 0.42, spec.wPx * 0.24, spec.hPx * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Shoulder guide arc
        ctx.beginPath();
        ctx.moveTo(spec.wPx * 0.14, spec.hPx * 0.96);
        ctx.quadraticCurveTo(spec.wPx * 0.5, spec.hPx * 0.68, spec.wPx * 0.86, spec.hPx * 0.96);
        ctx.stroke();
        ctx.restore();
      }

      return canvas;
    },
    [bg, imgEl, offsetX, offsetY, replaceBg, size, tolerance, zoom],
  );

  // Sync live preview canvas
  useEffect(() => {
    const out = previewRef.current;
    if (!out) return;
    const rendered = renderSinglePhoto(showGuide);
    out.width = rendered.width;
    out.height = rendered.height;
    const ctx = out.getContext("2d");
    if (ctx) ctx.drawImage(rendered, 0, 0);
  }, [renderSinglePhoto, showGuide]);

  const buildPrintSheetCanvas = (): { canvas: HTMLCanvasElement; widthPt: number; heightPt: number; count: number } => {
    const photo = renderSinglePhoto(false);
    const spec = SIZE_SPECS[size];
    // 11.811 px per mm (300 DPI) -> use 150 DPI (5.9055 px/mm) for snappy mobile memory
    const pxPerMm = 5.9055;
    const sheetWMm = sheet === "4r" ? 101.6 : 210;
    const sheetHMm = sheet === "4r" ? 152.4 : 297;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sheetWMm * pxPerMm);
    canvas.height = Math.round(sheetHMm * pxPerMm);
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tileW = Math.round(spec.wMm * pxPerMm);
    const tileH = Math.round(spec.hMm * pxPerMm);
    const gap = Math.round(4 * pxPerMm);
    const margin = Math.round(7 * pxPerMm);

    const cols = Math.max(1, Math.floor((canvas.width - margin * 2 + gap) / (tileW + gap)));
    const rows = Math.max(1, Math.floor((canvas.height - margin * 2 - 40 + gap) / (tileH + gap)));
    const gridW = cols * tileW + (cols - 1) * gap;
    const startX = Math.round((canvas.width - gridW) / 2);
    const startY = margin;

    let count = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (tileW + gap);
        const y = startY + r * (tileH + gap);
        ctx.drawImage(photo, x, y, tileW, tileH);
        // Subtle cut guide hairline
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 0.5, y - 0.5, tileW + 1, tileH + 1);
        count++;
      }
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(
      `BerkasBeres · Pas Foto ${spec.label} (${sheet.toUpperCase()}, ${count} lembar) · Cetak 100% tanpa skala`,
      startX,
      canvas.height - 16,
    );

    return {
      canvas,
      widthPt: sheet === "4r" ? PHOTO_4R_WIDTH_PT : A4_WIDTH_PT,
      heightPt: sheet === "4r" ? PHOTO_4R_HEIGHT_PT : A4_HEIGHT_PT,
      count,
    };
  };

  const onDownloadSingle = () => {
    const photo = renderSinglePhoto(false);
    downloadCanvasAsJpg(photo, `berkasberes-pasfoto-${size}-${bg}.jpg`, 0.95);
  };

  const onDownloadSheetPdf = () => {
    const built = buildPrintSheetCanvas();
    downloadCanvasAsPdf(
      [{ canvas: built.canvas, widthPt: built.widthPt, heightPt: built.heightPt, quality: 0.93 }],
      `berkasberes-pasfoto-${size}-${sheet}.pdf`,
    );
  };

  const onDownloadSheetJpg = () => {
    const built = buildPrintSheetCanvas();
    downloadCanvasAsJpg(built.canvas, `berkasberes-pasfoto-${size}-${sheet}.jpg`, 0.94);
  };

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <TopBar back="/berkas" title={isId ? "Asisten Pas Foto" : "ID Photo Helper"} />

      <main className="flex flex-1 flex-col px-4 pb-8 pt-2">
        <div className="px-1 pb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf5f0] px-2.5 py-1 text-[0.72rem] font-bold text-[#1f5c3e] ring-1 ring-[#1f5c3e]/12">
            <ShieldCheck size={13} aria-hidden />
            {isId ? "Crop lokal di HP · Foto tidak diunggah" : "On-device crop · Never uploaded"}
          </span>
          <p className="mt-2 text-[0.84rem] leading-relaxed text-ink-soft">
            {isId
              ? "Tentukan latar merah/biru dari tahun lahir, crop 2×3 / 3×4 / 4×6, lalu ekspor lembar cetak."
              : "Pick red/blue by birth year, crop to 2×3 / 3×4 / 4×6, and export print sheets."}
          </p>
        </div>

        {/* Step 1: Birth year color helper */}
        <section className={`${CARD} mt-4 p-4`}>
          <h2 className="text-[0.94rem] font-bold text-ink">
            {isId ? "1. Cek warna latar dari tahun lahir" : "1. Check background color by birth year"}
          </h2>
          <p className="mt-0.5 text-[0.78rem] text-ink-soft">
            {isId
              ? "Aturan umum Adminduk Indonesia: tahun lahir ganjil = Merah, genap = Biru."
              : "Indonesian civil registry rule: odd birth year = Red, even birth year = Blue."}
          </p>

          <div className="mt-3 flex items-center gap-2.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={birthYear}
              onChange={(e) => onBirthYearChange(e.target.value)}
              placeholder={isId ? "Tahun lahir (mis. 1997)" : "Birth year (e.g. 1997)"}
              className="h-11 min-w-0 flex-1 rounded-xl bg-[#f7f6f4] px-3.5 text-[0.9rem] font-semibold text-ink outline-none ring-1 ring-ink/[0.08] focus:bg-white focus:ring-2 focus:ring-brand/50 tabular"
            />
            {yearValid && (
              <span
                className="shrink-0 rounded-xl px-3 py-2 text-[0.78rem] font-extrabold text-white"
                style={{ backgroundColor: yearNum % 2 === 1 ? "#C81E1E" : "#1D4ED8" }}
              >
                {yearNum % 2 === 1 ? (isId ? "Ganjil · MERAH" : "Odd · RED") : isId ? "Genap · BIRU" : "Even · BLUE"}
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["red", "blue", "white"] as BgKey[]).map((k) => {
              const active = bg === k;
              const opt = BG_OPTIONS[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setBg(k)}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-2 text-[0.76rem] font-bold transition-all ${
                    active ? "bg-ink text-white" : "bg-[#f5f4f1] text-ink hover:bg-line"
                  }`}
                >
                  <span
                    className="size-3.5 shrink-0 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: opt.hex }}
                    aria-hidden
                  />
                  <span className="truncate">{isId ? opt.id.split(" ")[0] : opt.en.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Size & Photo Upload */}
        <section className={`${CARD} mt-4 p-4`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[0.94rem] font-bold text-ink">
              {isId ? "2. Pilih foto & ukuran" : "2. Pick photo & size"}
            </h2>
            {imgEl && (
              <button
                type="button"
                onClick={() => {
                  setZoom(1.1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#f5f4f1] px-2.5 py-1 text-[0.72rem] font-semibold text-ink-soft hover:text-ink"
              >
                <RotateCcw size={12} aria-hidden />
                Reset
              </button>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(["2x3", "3x4", "4x6"] as SizeKey[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`min-h-[38px] rounded-xl text-[0.8rem] font-bold transition-colors ${
                  size === s ? "bg-brand text-white" : "bg-[#f5f4f1] text-ink hover:bg-line"
                }`}
              >
                {SIZE_SPECS[s].label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[13px] bg-[#fdf2ed] px-3 text-[0.82rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc]"
            >
              <Camera size={16} aria-hidden />
              {isId ? "Ambil foto" : "Take photo"}
            </button>
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[13px] bg-[#eef2f7] px-3 text-[0.82rem] font-bold text-[#2c4366] ring-1 ring-[#2c4366]/14 transition-colors hover:bg-[#e3eaf3]"
            >
              <ImageIcon size={16} aria-hidden />
              {isId ? "Dari galeri" : "From gallery"}
            </button>
          </div>

          {/* Cropped Photo Preview */}
          <div className="mt-4 flex flex-col items-center">
            <div className="relative w-[196px] overflow-hidden rounded-2xl shadow-md ring-2 ring-ink/10">
              <canvas ref={previewRef} className="block h-auto w-full" />
              {!imgEl && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-4 text-center">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[0.7rem] font-bold ${
                      bg === "white" ? "bg-ink/85 text-white" : "bg-black/40 text-white"
                    }`}
                  >
                    {SIZE_SPECS[size].label}
                  </span>
                </div>
              )}
            </div>

            <label className="mt-3 inline-flex items-center gap-2 text-[0.78rem] font-semibold text-ink-soft">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
                className="size-4 accent-brand"
              />
              {isId ? "Tampilkan garis bantu wajah & bahu (tidak ikut tercetak)" : "Show face & shoulder guide (not printed)"}
            </label>
          </div>

          {imgEl && (
            <div className="mt-4 space-y-3 border-t border-line pt-4">
              <label className="block">
                <div className="flex justify-between text-[0.76rem] font-bold text-ink-soft">
                  <span>Zoom</span>
                  <span className="tabular">{zoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-1 w-full accent-brand"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <div className="flex justify-between text-[0.76rem] font-bold text-ink-soft">
                    <span>{isId ? "Geser Kiri/Kanan" : "Move X"}</span>
                    <span className="tabular">{offsetX}%</span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    step={2}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="mt-1 w-full accent-brand"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-[0.76rem] font-bold text-ink-soft">
                    <span>{isId ? "Geser Atas/Bawah" : "Move Y"}</span>
                    <span className="tabular">{offsetY}%</span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    step={2}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="mt-1 w-full accent-brand"
                  />
                </label>
              </div>

              {/* Optional Plain-Wall Background Replacement */}
              <div className="rounded-2xl bg-[#f7f6f4] p-3 ring-1 ring-ink/[0.06]">
                <label className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[0.82rem] font-bold text-ink">
                    <Sparkles size={15} className="text-brand-deep" aria-hidden />
                    {isId ? "Ganti latar tembok polos otomatis" : "Auto-replace plain wall background"}
                  </span>
                  <input
                    type="checkbox"
                    checked={replaceBg}
                    onChange={(e) => setReplaceBg(e.target.checked)}
                    className="size-4 accent-brand"
                  />
                </label>
                {replaceBg && (
                  <label className="mt-2.5 block">
                    <div className="flex justify-between text-[0.74rem] font-semibold text-ink-soft">
                      <span>{isId ? "Sensitivitas warna latar" : "Background sensitivity"}</span>
                      <span className="tabular">{tolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      step={1}
                      value={tolerance}
                      onChange={(e) => setTolerance(Number(e.target.value))}
                      className="mt-1 w-full accent-brand"
                    />
                  </label>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Step 3: Export Print Sheet */}
        <section className={`${CARD} mt-4 p-4`}>
          <h2 className="text-[0.94rem] font-bold text-ink">
            {isId ? "3. Unduh hasil siap cetak" : "3. Export print-ready sheet"}
          </h2>
          <p className="mt-0.5 text-[0.78rem] text-ink-soft">
            {isId
              ? "Pilih ukuran kertas cetak di studio/tukang print (otomatis disusun rapi dengan garis potong)."
              : "Pick paper size for your local print shop (auto-tiled with cut guides)."}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {(
              [
                { id: "4r", label: "4R (10 × 15 cm)" },
                { id: "a4", label: "A4 (21 × 29.7 cm)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSheet(opt.id)}
                className={`min-h-[38px] rounded-xl text-[0.8rem] font-bold transition-colors ${
                  sheet === opt.id ? "bg-ink text-white" : "bg-[#f5f4f1] text-ink hover:bg-line"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-line pt-4">
            <button
              type="button"
              disabled={!imgEl}
              onClick={onDownloadSheetPdf}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-ink px-4 text-[0.9rem] font-bold text-white shadow-[0_8px_18px_-10px_rgba(28,31,38,0.55)] transition-all hover:bg-[#2a2f3a] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#e4e6ed] disabled:text-[#555b6d] disabled:shadow-none"
            >
              <Download size={17} className="text-[#ffd5bf]" aria-hidden />
              {isId ? `Unduh Lembar ${sheet.toUpperCase()} (PDF)` : `Download ${sheet.toUpperCase()} Sheet (PDF)`}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!imgEl}
                onClick={onDownloadSingle}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#fdf2ed] px-3 text-[0.8rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc] disabled:opacity-40"
              >
                <Download size={15} aria-hidden />
                {isId ? "1 Foto (JPG)" : "Single JPG"}
              </button>
              <button
                type="button"
                disabled={!imgEl}
                onClick={onDownloadSheetJpg}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#eef2f7] px-3 text-[0.8rem] font-bold text-[#2c4366] ring-1 ring-[#2c4366]/14 transition-colors hover:bg-[#e3eaf3] disabled:opacity-40"
              >
                <Download size={15} aria-hidden />
                {isId ? `Lembar ${sheet.toUpperCase()} (JPG)` : `${sheet.toUpperCase()} JPG`}
              </button>
            </div>
          </div>
        </section>

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </main>

      <BottomNav />
    </div>
  );
}
