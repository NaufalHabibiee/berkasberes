"use client";

// Zero-dependency client-side PDF 1.4 generator.
// Wraps one or more high-resolution Canvas pages (encoded as JPEG) into a real
// downloadable .pdf Blob completely offline inside the browser.

export type PdfPageSpec = {
  canvas: HTMLCanvasElement;
  /** Page width in PDF points (1 pt = 1/72 inch). Defaults to A4 portrait (595.28). */
  widthPt?: number;
  /** Page height in PDF points. Defaults to A4 portrait (841.89). */
  heightPt?: number;
  quality?: number;
};

export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const PHOTO_4R_WIDTH_PT = 288; // 4 inches = 10.16 cm
export const PHOTO_4R_HEIGHT_PT = 432; // 6 inches = 15.24 cm

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] ?? "";
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function encodeAscii(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

export function buildPdfFromCanvases(pages: PdfPageSpec[]): Blob {
  if (!pages.length) throw new Error("At least one page is required");

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..n-1):
  //   pageObj = 3 + i * 3
  //   imgObj  = 4 + i * 3
  //   contObj = 5 + i * 3
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // 1-indexed after header
  let bytePos = 0;

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };
  const pushText = (s: string) => pushBytes(encodeAscii(s));

  pushText("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const startObj = (id: number) => {
    offsets[id] = bytePos;
    pushText(`${id} 0 obj\n`);
  };
  const endObj = () => pushText("\nendobj\n");

  const pageIds = pages.map((_, i) => 3 + i * 3);

  // 1: Catalog
  startObj(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  // 2: Pages
  startObj(2);
  pushText(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  endObj();

  pages.forEach((p, i) => {
    const pageObj = 3 + i * 3;
    const imgObj = 4 + i * 3;
    const contObj = 5 + i * 3;
    const wPt = +(p.widthPt ?? A4_WIDTH_PT).toFixed(2);
    const hPt = +(p.heightPt ?? A4_HEIGHT_PT).toFixed(2);
    const jpegUrl = p.canvas.toDataURL("image/jpeg", p.quality ?? 0.9);
    const jpegBytes = dataUrlToBytes(jpegUrl);

    // Page object
    startObj(pageObj);
    pushText(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 ${imgObj} 0 R >> >> /Contents ${contObj} 0 R >>`,
    );
    endObj();

    // Image XObject
    startObj(imgObj);
    pushText(
      `<< /Type /XObject /Subtype /Image /Width ${p.canvas.width} /Height ${p.canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(jpegBytes);
    pushText("\nendstream");
    endObj();

    // Content stream drawing image full-bleed across the page
    const contentStr = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
    startObj(contObj);
    pushText(`<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream`);
    endObj();
  });

  const totalObjs = 2 + pages.length * 3;
  const xrefPos = bytePos;
  pushText(`xref\n0 ${totalObjs + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let id = 1; id <= totalObjs; id++) {
    const off = String(offsets[id] ?? 0).padStart(10, "0");
    pushText(`${off} 00000 n \n`);
  }
  pushText(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const merged = new Uint8Array(bytePos);
  let cursor = 0;
  for (const c of chunks) {
    merged.set(c, cursor);
    cursor += c.length;
  }
  return new Blob([merged], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadCanvasAsPdf(pages: PdfPageSpec[], filename: string) {
  const blob = buildPdfFromCanvases(pages);
  downloadBlob(blob, filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

export function downloadCanvasAsJpg(canvas: HTMLCanvasElement, filename: string, quality = 0.92) {
  canvas.toBlob(
    (blob) => {
      if (blob) downloadBlob(blob, filename.endsWith(".jpg") ? filename : `${filename}.jpg`);
    },
    "image/jpeg",
    quality,
  );
}
