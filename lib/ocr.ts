// Reads text from a document photo on the phone itself. The photo, the pixels
// and the recognised text stay in this tab's memory: nothing is uploaded.
// Engine: Tesseract (WebAssembly) with the Indonesian "fast" model, all files
// served from /ocr on our own origin, so no third party sees the photo either.

import type { Worker } from "tesseract.js";
import { interpret, verdictFor, type ReadResult, type Verdict, type VerdictReason } from "@/lib/docread";
import type { Requirement } from "@/lib/services";
import type { ImageSource } from "@/lib/quality";

let pending: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  pending ??= import("tesseract.js")
    .then(({ createWorker }) => {
      const base = `${location.origin}/ocr`;
      return createWorker("ind", 1, { workerPath: `${base}/worker.min.js`, corePath: base, langPath: base, gzip: false, workerBlobURL: false });
    })
    .catch((err) => {
      pending = null; // allow a retry on the next photo
      throw err;
    });
  return pending;
}

// Start downloading the engine early (first time only, ~5 MB, then cached).
export function warmReader() {
  getWorker().catch(() => {});
}

const OCR_MIN = 1500;
const OCR_MAX = 2000;

// Scale to a size the model reads well, grayscale, stretch contrast.
function prepare(img: ImageSource): HTMLCanvasElement {
  const sw = img instanceof HTMLVideoElement ? img.videoWidth : img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const sh = img instanceof HTMLVideoElement ? img.videoHeight : img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const long = Math.max(sw, sh);
  const scale = Math.min(OCR_MAX, Math.max(OCR_MIN, long)) / long;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = px.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    d[i] = d[i + 1] = d[i + 2] = g;
    hist[g | 0]++;
  }
  const total = d.length / 4;
  let lo = 0, hi = 255, acc = 0;
  while (lo < 255 && (acc += hist[lo]) < total * 0.02) lo++;
  acc = 0;
  while (hi > 0 && (acc += hist[hi]) < total * 0.02) hi--;
  const span = Math.max(40, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / span));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(px, 0, 0);
  return canvas;
}

export type DocumentReading = {
  verdict: Verdict;
  reason: VerdictReason;
  detected: ReadResult["detected"];
  issued: string | null;
  validUntil: string | null;
  confidence: number;
  ms: number;
};

const wibToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

export async function readDocument(img: ImageSource, req: Requirement): Promise<DocumentReading> {
  const t0 = performance.now();
  const today = wibToday();
  const worker = await getWorker();
  const { data } = await worker.recognize(prepare(img));
  const read = interpret(data.text, today);
  const { verdict, reason } = verdictFor(req, read, today);
  return {
    verdict,
    reason,
    detected: read.detected,
    issued: read.issued,
    validUntil: read.validUntil,
    confidence: Math.round(read.confidence * 100) / 100,
    ms: Math.round(performance.now() - t0),
  };
}
