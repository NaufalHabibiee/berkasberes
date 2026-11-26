// On-device photo checks. Runs entirely in the browser on an HTML5 canvas.
// Nothing here leaves the phone.

export type Side = "top" | "right" | "bottom" | "left";

export type QualityResult = {
  sharpness: number; // Laplacian variance on a 640px grayscale copy
  sharp: boolean;
  brightness: number; // mean luminance 0-255
  lightOk: boolean;
  cutSides: Side[];
  ok: boolean;
};

export const SHARPNESS_MIN = 90;
const ANALYSIS_SIZE = 640;

export async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // The caller keeps its own object URL for the preview.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export type ImageSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

function sourceSize(src: ImageSource): [number, number] {
  if (src instanceof HTMLVideoElement) return [src.videoWidth, src.videoHeight];
  if (src instanceof HTMLImageElement) return [src.naturalWidth, src.naturalHeight];
  return [src.width, src.height];
}

function drawScaled(img: ImageSource, maxSide: number) {
  const [sw, sh] = sourceSize(img);
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx, w, h };
}

function otsu(gray: Float32Array): number {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i] | 0]++;
  const total = gray.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0, wB = 0, best = 0, threshold = 127;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

export function checkQuality(img: ImageSource): QualityResult {
  const { ctx, w, h } = drawScaled(img, ANALYSIS_SIZE);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gray = new Float32Array(w * h);
  let lum = 0;
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const g = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    gray[i] = g;
    lum += g;
  }
  const brightness = lum / gray.length;

  // Laplacian (4-neighbour) magnitude map and its variance.
  const lap = new Float32Array(w * h);
  let mean = 0, count = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = gray[i - w] + gray[i + w] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      lap[i] = v;
      mean += v;
      count++;
    }
  }
  mean /= count || 1;
  let variance = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const d = lap[y * w + x] - mean;
      variance += d * d;
    }
  }
  variance /= count || 1;

  // Cut-off edges: a side is flagged when the paper colour reaches the
  // border AND printed content (strong edges) runs into that border band.
  // A clean scan with white margins passes; a photo cropped through text fails.
  const paper = otsu(gray);
  const band = Math.max(3, Math.round(Math.min(w, h) * 0.04));
  const absMean = (x0: number, y0: number, x1: number, y1: number) => {
    let s = 0, n = 0;
    for (let y = Math.max(1, y0); y < Math.min(h - 1, y1); y++)
      for (let x = Math.max(1, x0); x < Math.min(w - 1, x1); x++) {
        s += Math.abs(lap[y * w + x]);
        n++;
      }
    return n ? s / n : 0;
  };
  const brightFrac = (side: Side) => {
    let bright = 0, n = 0;
    const line = (x: number, y: number) => {
      n++;
      if (gray[y * w + x] > paper) bright++;
    };
    if (side === "top") for (let x = 0; x < w; x++) line(x, 1);
    if (side === "bottom") for (let x = 0; x < w; x++) line(x, h - 2);
    if (side === "left") for (let y = 0; y < h; y++) line(1, y);
    if (side === "right") for (let y = 0; y < h; y++) line(w - 2, y);
    return bright / (n || 1);
  };
  const centre = absMean(Math.round(w * 0.25), Math.round(h * 0.25), Math.round(w * 0.75), Math.round(h * 0.75));
  const bands: Record<Side, number> = {
    top: absMean(0, 0, w, band),
    bottom: absMean(0, h - band, w, h),
    left: absMean(0, 0, band, h),
    right: absMean(w - band, 0, w, h),
  };
  const cutSides = (Object.keys(bands) as Side[]).filter(
    (s) => brightFrac(s) > 0.6 && centre > 2 && bands[s] > centre * 0.55,
  );

  const sharp = variance >= SHARPNESS_MIN;
  const lightOk = brightness >= 55 && brightness <= 250;
  return {
    sharpness: Math.round(variance),
    sharp,
    brightness: Math.round(brightness),
    lightOk,
    cutSides,
    ok: sharp && lightOk && cutSides.length === 0,
  };
}

// The part of a <video> that is visible inside an object-cover box, copied to a
// canvas (so what the person sees is what gets analysed and captured).
export function grabVisible(video: HTMLVideoElement, box: { width: number; height: number }, maxSide: number): HTMLCanvasElement | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || !box.width || !box.height) return null;
  const scale = Math.max(box.width / vw, box.height / vh);
  const sw = box.width / scale;
  const sh = box.height / scale;
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;
  const out = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * out));
  canvas.height = Math.max(1, Math.round(sh * out));
  canvas.getContext("2d", { willReadFrequently: true })!.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}
