"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Download,
  Image as ImageIcon,
  Import,
  RotateCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useChecks } from "@/lib/check-store";
import { getService } from "@/lib/services";
import { downloadCanvasAsJpg, downloadCanvasAsPdf } from "@/lib/pdf";
import { TopBar, BottomNav, CARD } from "@/components/ui";

type LayoutMode = "ktp_2" | "ktp_4" | "two_up" | "full_a4";
type FilterMode = "bw" | "color" | "original";

type DocImage = {
  id: string;
  label: string;
  img: HTMLImageElement;
  rot: 0 | 90 | 180 | 270;
};

/**
 * Enhances a document photo canvas in-place so shadows/dark table backgrounds turn crisp white
 * and text becomes razor-sharp for photocopying.
 */
function applyDocumentFilter(canvas: HTMLCanvasElement, filter: FilterMode) {
  if (filter === "original") return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  // Compute approximate 88th percentile luminance for adaptive white point
  const hist = new Uint32Array(256);
  const total = width * height;
  for (let i = 0; i < d.length; i += 16) {
    const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    hist[lum]++;
  }
  const sampled = Math.ceil(total / 4);
  let acc = 0;
  let whitePoint = 225;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= sampled * 0.85) {
      whitePoint = Math.max(150, v);
      break;
    }
  }
  const blackPoint = Math.min(60, Math.round(whitePoint * 0.25));
  const span = Math.max(40, whitePoint - blackPoint);

  if (filter === "bw") {
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      let norm = (lum - blackPoint) / span;
      norm = Math.max(0, Math.min(1, norm));
      // Gentle S-curve contrast boost while preserving gray photo faces on KTP
      const curved = norm < 0.5 ? 2 * norm * norm : 1 - Math.pow(-2 * norm + 2, 2) / 2;
      const out = Math.round(curved * 255);
      d[i] = out;
      d[i + 1] = out;
      d[i + 2] = out;
    }
  } else if (filter === "color") {
    const scale = 248 / whitePoint;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = (d[i + c] - 10) * scale;
        d[i + c] = Math.max(0, Math.min(255, Math.round(v)));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function drawRotatedFit(
  ctx: CanvasRenderingContext2D,
  doc: DocImage,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  filter: FilterMode,
) {
  const sideways = doc.rot === 90 || doc.rot === 270;
  const srcW = sideways ? doc.img.naturalHeight : doc.img.naturalWidth;
  const srcH = sideways ? doc.img.naturalWidth : doc.img.naturalHeight;
  const scale = Math.min(boxW / srcW, boxH / srcH);
  const drawW = Math.max(1, Math.round(srcW * scale));
  const drawH = Math.max(1, Math.round(srcH * scale));

  // Render onto temp canvas to apply filter cleanly only to the document area
  const tmp = document.createElement("canvas");
  tmp.width = drawW;
  tmp.height = drawH;
  const tctx = tmp.getContext("2d")!;
  tctx.fillStyle = "#ffffff";
  tctx.fillRect(0, 0, drawW, drawH);
  tctx.translate(drawW / 2, drawH / 2);
  tctx.rotate((doc.rot * Math.PI) / 180);
  const innerW = sideways ? drawH : drawW;
  const innerH = sideways ? drawW : drawH;
  tctx.drawImage(doc.img, -innerW / 2, -innerH / 2, innerW, innerH);

  applyDocumentFilter(tmp, filter);

  const dx = Math.round(boxX + (boxW - drawW) / 2);
  const dy = Math.round(boxY + (boxH - drawH) / 2);
  ctx.drawImage(tmp, dx, dy);

  // Subtle light border around card/document
  ctx.strokeStyle = "#d4d4d8";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(dx, dy, drawW, drawH);
}

/** Builds one or more 150 DPI A4 canvases (1240 × 1754 px) according to the chosen layout. */
function buildA4Pages(docs: DocImage[], layout: LayoutMode, filter: FilterMode): HTMLCanvasElement[] {
  if (!docs.length || typeof document === "undefined") return [];
  const W = 1240;
  const H = 1754;
  const makePage = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    return { c, ctx };
  };

  const pages: HTMLCanvasElement[] = [];

  if (layout === "ktp_2") {
    // 115% real KTP card size (~580 × 366 px at 150 DPI), 2 copies stacked cleanly per page
    const cardW = 600;
    const cardH = 380;
    const x = Math.round((W - cardW) / 2);
    for (const doc of docs) {
      const { c, ctx } = makePage();
      drawRotatedFit(ctx, doc, x, 240, cardW, cardH, filter);
      drawRotatedFit(ctx, doc, x, 720, cardW, cardH, filter);
      pages.push(c);
    }
  } else if (layout === "ktp_4") {
    // 4 copies (2×2 grid) per page at crisp ~102% KTP size
    const cardW = 510;
    const cardH = 322;
    const gapX = 56;
    const gapY = 64;
    const startX = Math.round((W - (cardW * 2 + gapX)) / 2);
    const startY = 230;
    for (const doc of docs) {
      const { c, ctx } = makePage();
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 2; col++) {
          drawRotatedFit(ctx, doc, startX + col * (cardW + gapX), startY + r * (cardH + gapY), cardW, cardH, filter);
        }
      }
      pages.push(c);
    }
  } else if (layout === "two_up") {
    // 2 distinct documents per A4 sheet (top & bottom)
    const marginX = 92;
    const boxW = W - marginX * 2;
    const boxH = 740;
    for (let i = 0; i < docs.length; i += 2) {
      const { c, ctx } = makePage();
      drawRotatedFit(ctx, docs[i], marginX, 96, boxW, boxH, filter);
      if (docs[i + 1]) {
        drawRotatedFit(ctx, docs[i + 1], marginX, 910, boxW, boxH, filter);
      }
      pages.push(c);
    }
  } else {
    // full_a4: 1 document per full page with safe 76px (~13mm) margins so KK barcode isn't clipped
    const margin = 76;
    for (const doc of docs) {
      const { c, ctx } = makePage();
      drawRotatedFit(ctx, doc, margin, margin, W - margin * 2, H - margin * 2, filter);
      pages.push(c);
    }
  }

  return pages;
}

function loadImgFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export default function FotokopiToolPage() {
  const { lang, pick } = useLang();
  const isId = lang === "id";
  const { items } = useChecks();

  const [docs, setDocs] = useState<DocImage[]>([]);
  const [layout, setLayout] = useState<LayoutMode>("ktp_2");
  const [filter, setFilter] = useState<FilterMode>("bw");
  const [pageIdx, setPageIdx] = useState(0);
  const [importedOnce, setImportedOnce] = useState(false);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  // Collect any photos currently alive in CheckContext memory
  const sessionPhotos = useMemo(() => {
    const list: { key: string; serviceId: string; label: string; photo: string }[] = [];
    for (const [key, state] of Object.entries(items)) {
      if (!state?.photo) continue;
      const [serviceId, reqId] = key.split("/");
      const svc = getService(serviceId);
      const req = svc?.requirements.find((r) => r.id === reqId);
      list.push({
        key,
        serviceId,
        label: req ? pick(req.name) : key,
        photo: state.photo,
      });
    }
    return list;
  }, [items, pick]);

  const importSessionPhotos = useCallback(
    async (filterServiceId?: string) => {
      const candidates = filterServiceId
        ? sessionPhotos.filter((p) => p.serviceId === filterServiceId)
        : sessionPhotos;
      if (!candidates.length) return;
      const loaded: DocImage[] = [];
      for (const c of candidates) {
        try {
          const img = await loadImgFromUrl(c.photo);
          loaded.push({ id: `${c.key}-${Date.now()}`, label: c.label, img, rot: 0 });
        } catch {
          // ignore broken object URL
        }
      }
      if (loaded.length) {
        setDocs((prev) => [...prev, ...loaded]);
        if (loaded.length >= 2) setLayout("two_up");
      }
    },
    [sessionPhotos],
  );

  // Auto-import once when arriving from /check/[service] with ?service=<id>
  useEffect(() => {
    if (importedOnce) return;
    const svcParam = new URLSearchParams(window.location.search).get("service");
    if (!svcParam) return;
    const hasMatches = sessionPhotos.some((p) => p.serviceId === svcParam);
    if (!hasMatches) return;
    const id = setTimeout(() => {
      setImportedOnce(true);
      void importSessionPhotos(svcParam);
    }, 0);
    return () => clearTimeout(id);
  }, [importedOnce, importSessionPhotos, sessionPhotos]);

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return;
    const added: DocImage[] = [];
    for (const file of Array.from(fileList)) {
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImgFromUrl(url);
        added.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          label: file.name.replace(/\.[^.]+$/, ""),
          img,
          rot: 0,
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (added.length) {
      setDocs((prev) => [...prev, ...added]);
    }
  };

  const rotateDoc = (id: string) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, rot: (((d.rot + 90) % 360) as 0 | 90 | 180 | 270) } : d)),
    );
  };

  const removeDoc = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const pages = useMemo(() => buildA4Pages(docs, layout, filter), [docs, layout, filter]);
  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));

  useEffect(() => {
    const out = previewRef.current;
    const page = pages[safePageIdx];
    if (!out || !page) return;
    out.width = page.width;
    out.height = page.height;
    const ctx = out.getContext("2d");
    if (ctx) ctx.drawImage(page, 0, 0);
  }, [pages, safePageIdx]);

  const onDownloadPdf = () => {
    downloadCanvasAsPdf(
      pages.map((canvas) => ({ canvas, quality: 0.9 })),
      `berkasberes-siap-fotokopi-${layout}.pdf`,
    );
  };

  const onDownloadJpg = () => {
    const page = pages[safePageIdx];
    if (page) downloadCanvasAsJpg(page, `berkasberes-fotokopi-hal-${safePageIdx + 1}.jpg`, 0.93);
  };

  const layouts: { id: LayoutMode; label: string; sub: string }[] = [
    { id: "ktp_2", label: isId ? "KTP 2 Rangkap" : "2× ID Card", sub: isId ? "2 salinan di 1 A4" : "2 copies on 1 A4" },
    { id: "ktp_4", label: isId ? "KTP 4 Rangkap" : "4× ID Card", sub: isId ? "Hemat 2×2 per A4" : "2×2 grid on 1 A4" },
    { id: "two_up", label: isId ? "2 Dok / Halaman" : "2 Docs / Page", sub: isId ? "Atas–bawah rapi" : "Top & bottom stack" },
    { id: "full_a4", label: isId ? "1 Halaman Penuh" : "Full Page A4", sub: isId ? "KK, Akta & Surat" : "KK, Certs & Letters" },
  ];

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <TopBar back="/berkas" title={isId ? "Siap Fotokopi" : "Photocopy A4"} />

      <main className="flex flex-1 flex-col px-4 pb-8 pt-2">
        <div className="px-1 pb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf5f0] px-2.5 py-1 text-[0.72rem] font-bold text-[#1f5c3e] ring-1 ring-[#1f5c3e]/12">
            <ShieldCheck size={13} aria-hidden />
            {isId ? "PDF dibuat lokal · Foto KTP/KK tetap di HP" : "Local PDF · Photos never leave phone"}
          </span>
          <p className="mt-2 text-[0.84rem] leading-relaxed text-ink-soft">
            {isId
              ? "Rapikan foto KTP, KK, atau surat jadi hitam-putih tajam dalam kertas A4 siap cetak."
              : "Turn KTP, KK, or letter photos into crisp B&W layouts on print-ready A4 PDF."}
          </p>
        </div>

        {/* Optional import from live CheckFlow session */}
        {sessionPhotos.length > 0 && docs.length === 0 && (
          <button
            type="button"
            onClick={() => void importSessionPhotos()}
            className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl bg-[#fff1ea] px-4 py-3.5 text-left ring-1 ring-brand/25 transition-colors hover:bg-[#ffe5d7]"
          >
            <span className="inline-flex items-center gap-2.5">
              <Import size={18} className="shrink-0 text-brand-deep" aria-hidden />
              <span>
                <span className="block text-[0.86rem] font-extrabold text-brand-deep">
                  {isId
                    ? `Impor ${sessionPhotos.length} foto dari cek berkas`
                    : `Import ${sessionPhotos.length} photos from checklist`}
                </span>
                <span className="block text-[0.74rem] text-ink-soft">
                  {isId ? "Langsung susun tanpa perlu foto ulang" : "Arrange right away without retaking"}
                </span>
              </span>
            </span>
          </button>
        )}

        {/* Step 1: Add & Manage Photos */}
        <section className={`${CARD} mt-4 p-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[0.94rem] font-bold text-ink">
              {isId ? "1. Pilih foto dokumen" : "1. Add document photos"}
            </h2>
            <span className="rounded-full bg-[#f5f4f1] px-2.5 py-0.5 text-[0.74rem] font-bold text-ink tabular">
              {docs.length} {isId ? "foto" : "photos"}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => camRef.current?.click()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[13px] bg-[#fdf2ed] px-3 text-[0.82rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc]"
            >
              <Camera size={16} aria-hidden />
              {isId ? "Foto berkas" : "Take photo"}
            </button>
            <button
              type="button"
              onClick={() => galRef.current?.click()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[13px] bg-[#eef2f7] px-3 text-[0.82rem] font-bold text-[#2c4366] ring-1 ring-[#2c4366]/14 transition-colors hover:bg-[#e3eaf3]"
            >
              <ImageIcon size={16} aria-hidden />
              {isId ? "Pilih galeri" : "Pick gallery"}
            </button>
          </div>

          {docs.length > 0 && (
            <ul className="mt-3.5 divide-y divide-line">
              {docs.map((d, idx) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <span className="min-w-0 flex-1 truncate text-[0.84rem] font-semibold text-ink">
                    <span className="mr-1.5 text-ink-soft tabular">{idx + 1}.</span>
                    {d.label}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => rotateDoc(d.id)}
                      aria-label={isId ? "Putar 90 derajat" : "Rotate 90 degrees"}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#f5f4f1] px-2.5 text-[0.74rem] font-bold text-ink hover:bg-line"
                    >
                      <RotateCw size={13} aria-hidden />
                      {d.rot}°
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDoc(d.id)}
                      aria-label={isId ? "Hapus foto" : "Remove photo"}
                      className="grid size-8 place-items-center rounded-lg bg-[#f5f4f1] text-ink-soft hover:bg-bad-soft hover:text-bad"
                    >
                      <Trash2 size={14} aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Step 2: Layout & Filter */}
        <section className={`${CARD} mt-4 p-4`}>
          <h2 className="text-[0.94rem] font-bold text-ink">
            {isId ? "2. Pilih susunan & hasil scan" : "2. Layout & scan style"}
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {layouts.map((l) => {
              const active = layout === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setLayout(l.id);
                    setPageIdx(0);
                  }}
                  className={`rounded-2xl p-3 text-left transition-all ${
                    active
                      ? "bg-ink text-white shadow-sm"
                      : "bg-[#f7f6f4] text-ink ring-1 ring-ink/[0.06] hover:bg-line/60"
                  }`}
                >
                  <span className="block text-[0.82rem] font-bold">{l.label}</span>
                  <span className={`mt-0.5 block text-[0.72rem] ${active ? "text-white/75" : "text-ink-soft"}`}>
                    {l.sub}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "bw", label: isId ? "Fotokopi B&W" : "Crisp B&W" },
                { id: "color", label: isId ? "Warna Cerah" : "Clear Color" },
                { id: "original", label: isId ? "Asli" : "Original" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[38px] rounded-xl px-2 text-[0.76rem] font-bold transition-colors ${
                  filter === f.id ? "bg-brand text-white" : "bg-[#f5f4f1] text-ink hover:bg-line"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        {/* Step 3: Live A4 Preview & Export */}
        <section className={`${CARD} mt-4 p-4`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[0.94rem] font-bold text-ink">
              {isId ? "3. Pratinjau lembar A4" : "3. A4 sheet preview"}
            </h2>
            {pages.length > 1 && (
              <div className="flex items-center gap-1.5">
                {pages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPageIdx(i)}
                    className={`grid size-7 place-items-center rounded-full text-[0.74rem] font-bold tabular ${
                      safePageIdx === i ? "bg-ink text-white" : "bg-[#f5f4f1] text-ink-soft"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
            {docs.length > 0 ? (
              <canvas ref={previewRef} className="block h-auto w-full" />
            ) : (
              <div className="flex aspect-[210/297] flex-col items-center justify-center p-6 text-center text-ink-soft">
                <ImageIcon size={32} className="opacity-35" aria-hidden />
                <p className="mt-2.5 text-[0.84rem] font-semibold">
                  {isId ? "Tambahkan foto KTP, KK, atau surat untuk melihat pratinjau A4." : "Add KTP, KK, or letter photos to preview the A4 sheet."}
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-line pt-4">
            <button
              type="button"
              disabled={!docs.length}
              onClick={onDownloadPdf}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-ink px-4 text-[0.9rem] font-bold text-white shadow-[0_8px_18px_-10px_rgba(28,31,38,0.55)] transition-all hover:bg-[#2a2f3a] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#e4e6ed] disabled:text-[#555b6d] disabled:shadow-none"
            >
              <Download size={17} className="text-[#ffd5bf]" aria-hidden />
              {isId
                ? `Unduh PDF A4 (${pages.length} halaman)`
                : `Download A4 PDF (${pages.length} page${pages.length > 1 ? "s" : ""})`}
            </button>
            <button
              type="button"
              disabled={!docs.length}
              onClick={onDownloadJpg}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[13px] bg-[#fdf2ed] px-3 text-[0.82rem] font-bold text-[#b43c12] ring-1 ring-[#b43c12]/16 transition-colors hover:bg-[#fae6dc] disabled:opacity-40"
            >
              <Download size={15} aria-hidden />
              {isId ? "Simpan Halaman Ini (JPG)" : "Save Current Page (JPG)"}
            </button>
          </div>
        </section>

        <input
          ref={camRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={galRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </main>

      <BottomNav />
    </div>
  );
}
