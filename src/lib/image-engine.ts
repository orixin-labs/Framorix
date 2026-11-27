import type {
  CropRect,
  OutputFormat,
  ProcessedOutput,
  ResamplingMethod,
  SourceImageAsset,
  StudioEditConfig,
  TransformState,
} from "@/types/studio";
import { sanitizeSvgMarkup } from "./metadata-cleaner";
import { runNeuralUpscalePipeline } from "./neural-upscaler";
import { buildFaviconZipPackage } from "./favicon-packager";

const neuralCanvasCache = new Map<string, HTMLCanvasElement>();
const NEURAL_CACHE_LIMIT = 4;

export const MAX_OUTPUT_DIMENSION = 8192;

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function isFullCrop(crop: CropRect): boolean {
  return (
    Math.abs(crop.x) < 0.001 &&
    Math.abs(crop.y) < 0.001 &&
    Math.abs(crop.width - 1) < 0.001 &&
    Math.abs(crop.height - 1) < 0.001
  );
}

export function isNeutralTransform(transform: TransformState): boolean {
  return (
    transform.rotation === 0 &&
    !transform.flipHorizontal &&
    !transform.flipVertical
  );
}

export function getTransformedDimensions(
  width: number,
  height: number,
  transform: TransformState
): { width: number; height: number } {
  const isRotated90Or270 =
    transform.rotation === 90 || transform.rotation === 270;
  return {
    width: isRotated90Or270 ? height : width,
    height: isRotated90Or270 ? width : height,
  };
}

export function getCroppedDimensions(
  transformedWidth: number,
  transformedHeight: number,
  crop: CropRect
): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(transformedWidth * crop.width)),
    height: Math.max(1, Math.round(transformedHeight * crop.height)),
  };
}

export function computeTargetDimensions(
  croppedWidth: number,
  croppedHeight: number,
  config: Pick<
    StudioEditConfig,
    "scalePreset" | "resizeScalePercent" | "customWidth" | "customHeight"
  >
): { width: number; height: number } {
  let rawWidth: number;
  let rawHeight: number;

  if (config.scalePreset === "custom") {
    rawWidth = Math.max(1, Math.round(config.customWidth || croppedWidth));
    rawHeight = Math.max(1, Math.round(config.customHeight || croppedHeight));
  } else {
    const factor = (config.resizeScalePercent || 100) / 100;
    rawWidth = Math.max(1, Math.round(croppedWidth * factor));
    rawHeight = Math.max(1, Math.round(croppedHeight * factor));
  }

  const maxSide = Math.max(rawWidth, rawHeight);
  if (maxSide > MAX_OUTPUT_DIMENSION) {
    const clampScale = MAX_OUTPUT_DIMENSION / maxSide;
    return {
      width: Math.max(1, Math.round(rawWidth * clampScale)),
      height: Math.max(1, Math.round(rawHeight * clampScale)),
    };
  }

  return { width: rawWidth, height: rawHeight };
}

function applyTransformToCanvas(
  img: HTMLImageElement,
  transform: TransformState
): HTMLCanvasElement {
  const { width, height } = getTransformedDimensions(
    img.naturalWidth,
    img.naturalHeight,
    transform
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize transform canvas.");

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((transform.rotation * Math.PI) / 180);
  ctx.scale(
    transform.flipHorizontal ? -1 : 1,
    transform.flipVertical ? -1 : 1
  );
  ctx.drawImage(
    img,
    -img.naturalWidth / 2,
    -img.naturalHeight / 2,
    img.naturalWidth,
    img.naturalHeight
  );
  ctx.restore();

  return canvas;
}

function applyCropToCanvas(
  sourceCanvas: HTMLCanvasElement,
  crop: CropRect
): HTMLCanvasElement {
  if (isFullCrop(crop)) return sourceCanvas;

  const sx = Math.max(0, Math.round(sourceCanvas.width * crop.x));
  const sy = Math.max(0, Math.round(sourceCanvas.height * crop.y));
  const sw = Math.max(
    1,
    Math.min(sourceCanvas.width - sx, Math.round(sourceCanvas.width * crop.width))
  );
  const sh = Math.max(
    1,
    Math.min(
      sourceCanvas.height - sy,
      Math.round(sourceCanvas.height * crop.height)
    )
  );

  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = sw;
  croppedCanvas.height = sh;

  const ctx = croppedCanvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize crop canvas.");

  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return croppedCanvas;
}

export function renderProgressiveScaledCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  let current = sourceCanvas;
  let currW = sourceCanvas.width;
  let currH = sourceCanvas.height;

  // Step up by 2x increments for smooth bicubic interpolation
  while (currW * 2 < targetWidth && currH * 2 < targetHeight) {
    const nextW = currW * 2;
    const nextH = currH * 2;
    const stepCanvas = document.createElement("canvas");
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;

    const ctx = stepCanvas.getContext("2d");
    if (!ctx) throw new Error("Unable to initialize scaling step canvas.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, nextW, nextH);

    current = stepCanvas;
    currW = nextW;
    currH = nextH;
  }

  if (currW !== targetWidth || currH !== targetHeight) {
    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = targetWidth;
    finalCanvas.height = targetHeight;

    const ctx = finalCanvas.getContext("2d");
    if (!ctx) throw new Error("Unable to initialize target canvas.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, targetWidth, targetHeight);
    current = finalCanvas;
  }

  return current;
}

export function renderProgressiveResizedCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  let current = sourceCanvas;
  let cw = sourceCanvas.width;
  let ch = sourceCanvas.height;

  const drawTo = (src: HTMLCanvasElement, w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Unable to initialize resize canvas.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };

  // Progressive 0.5x downsampling keeps downscaled images sharp (no aliasing).
  while (cw / 2 >= targetWidth && ch / 2 >= targetHeight) {
    const nw = Math.max(1, Math.round(cw / 2));
    const nh = Math.max(1, Math.round(ch / 2));
    current = drawTo(current, nw, nh);
    cw = nw;
    ch = nh;
  }

  // Progressive 2x upsampling for smooth enlargement.
  while (cw * 2 < targetWidth && ch * 2 < targetHeight) {
    const nw = Math.max(1, Math.round(cw * 2));
    const nh = Math.max(1, Math.round(ch * 2));
    current = drawTo(current, nw, nh);
    cw = nw;
    ch = nh;
  }

  if (cw !== targetWidth || ch !== targetHeight) {
    current = drawTo(current, targetWidth, targetHeight);
  }

  return current;
}

function clampIndex(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function mitchellKernel(x: number, B = 1 / 3, C = 1 / 3): number {
  const ax = Math.abs(x);
  const x2 = ax * ax;
  const x3 = x2 * ax;
  if (ax < 1) {
    return (
      ((12 - 9 * B - 6 * C) * x3 +
        (-18 + 12 * B + 6 * C) * x2 +
        (6 - 2 * B)) /
      6
    );
  }
  if (ax < 2) {
    return (
      ((-B - 6 * C) * x3 +
        (6 * B + 30 * C) * x2 +
        (-12 * B - 48 * C) * ax +
        (8 * B + 24 * C)) /
      6
    );
  }
  return 0;
}

function lanczos3Kernel(x: number, a = 3): number {
  if (x === 0) return 1;
  const ax = Math.abs(x);
  if (ax >= a) return 0;
  const pix = Math.PI * x;
  return (a * Math.sin(pix) * Math.sin(pix / a)) / (pix * pix);
}

interface Tap {
  idx: number;
  w: number;
}

function buildTaps(
  srcSize: number,
  dstSize: number,
  a: number,
  filter: (x: number) => number
): Tap[][] {
  const scale = dstSize / srcSize;
  const support = scale < 1 ? a / scale : a;
  const taps: Tap[][] = [];
  for (let i = 0; i < dstSize; i++) {
    const center = (i + 0.5) / scale - 0.5;
    const left = Math.floor(center - support);
    const right = Math.ceil(center + support);
    const list: Tap[] = [];
    let sum = 0;
    for (let j = left; j <= right; j++) {
      const w = filter(center - j);
      if (w !== 0) {
        list.push({ idx: j, w });
        sum += w;
      }
    }
    if (sum !== 0) {
      for (const t of list) t.w /= sum;
    }
    taps.push(list);
  }
  return taps;
}

function resampleConvolution(
  source: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  filter: (x: number) => number,
  a: number
): HTMLCanvasElement {
  const srcW = source.width;
  const srcH = source.height;
  const srcCtx = source.getContext("2d");
  if (!srcCtx) throw new Error("Unable to read source canvas for resampling.");
  const src = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const tapsX = buildTaps(srcW, targetWidth, a, filter);
  const tapsY = buildTaps(srcH, targetHeight, a, filter);

  // Horizontal pass: (srcW x srcH) -> (targetWidth x srcH)
  const temp = new Uint8ClampedArray(targetWidth * srcH * 4);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < targetWidth; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let al = 0;
      const list = tapsX[x];
      for (let k = 0; k < list.length; k++) {
        const t = list[k];
        const sx = clampIndex(t.idx, 0, srcW - 1);
        const si = (y * srcW + sx) * 4;
        r += src[si] * t.w;
        g += src[si + 1] * t.w;
        b += src[si + 2] * t.w;
        al += src[si + 3] * t.w;
      }
      const di = (y * targetWidth + x) * 4;
      temp[di] = r;
      temp[di + 1] = g;
      temp[di + 2] = b;
      temp[di + 3] = al;
    }
  }

  // Vertical pass: (targetWidth x srcH) -> (targetWidth x targetHeight)
  const out = new Uint8ClampedArray(targetWidth * targetHeight * 4);
  for (let y = 0; y < targetHeight; y++) {
    const list = tapsY[y];
    for (let x = 0; x < targetWidth; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let al = 0;
      for (let k = 0; k < list.length; k++) {
        const t = list[k];
        const sy = clampIndex(t.idx, 0, srcH - 1);
        const si = (sy * targetWidth + x) * 4;
        r += temp[si] * t.w;
        g += temp[si + 1] * t.w;
        b += temp[si + 2] * t.w;
        al += temp[si + 3] * t.w;
      }
      const di = (y * targetWidth + x) * 4;
      out[di] = r;
      out[di + 1] = g;
      out[di + 2] = b;
      out[di + 3] = al;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create resampled canvas.");
  ctx.putImageData(new ImageData(out, targetWidth, targetHeight), 0, 0);
  return canvas;
}

function drawNative(
  source: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  smooth: boolean,
  quality: ImageSmoothingQuality
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, targetWidth);
  canvas.height = Math.max(1, targetHeight);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create scaled canvas.");
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = quality;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * High-speed resampling with 5 selectable kernels (fastest to best quality).
 * Mitchell and Lanczos-3 use separable 2-pass convolution with precomputed
 * normalized taps and proportional support scaling when downscaling.
 */
export function resampleCanvas(
  source: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  method: ResamplingMethod
): HTMLCanvasElement {
  switch (method) {
    case "nearest":
      return drawNative(source, targetWidth, targetHeight, false, "low");
    case "bilinear":
      return drawNative(source, targetWidth, targetHeight, true, "low");
    case "bicubic": {
      const c = renderProgressiveResizedCanvas(source, targetWidth, targetHeight);
      applyCrispSharpen(c, 0.12);
      return c;
    }
    case "mitchell":
      return resampleConvolution(source, targetWidth, targetHeight, mitchellKernel, 2);
    case "lanczos3":
    default:
      return resampleConvolution(source, targetWidth, targetHeight, lanczos3Kernel, 3);
  }
}

function applyCrispSharpen(
  canvas: HTMLCanvasElement,
  amount = 0.24
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const output = new Uint8ClampedArray(src.length);

  const centerWeight = 1 + 4 * amount;
  const neighborWeight = -amount;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        output[idx] = src[idx];
        output[idx + 1] = src[idx + 1];
        output[idx + 2] = src[idx + 2];
        output[idx + 3] = src[idx + 3];
        continue;
      }

      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * centerWeight +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) *
            neighborWeight;
        output[idx + c] = Math.min(255, Math.max(0, val));
      }
      output[idx + 3] = src[idx + 3];
    }
  }

  imgData.data.set(output);
  ctx.putImageData(imgData, 0, 0);
}

function resolveOutputMimeType(
  inputMime: string,
  requested: OutputFormat
): string {
  switch (requested) {
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "avif":
      return "image/avif";
    case "original":
      if (
        inputMime === "image/jpeg" ||
        inputMime === "image/png" ||
        inputMime === "image/webp" ||
        inputMime === "image/avif"
      ) {
        return inputMime;
      }
      return "image/png";
    default:
      return "image/png";
  }
}

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    case "image/svg+xml":
      return "svg";
    default:
      return "png";
  }
}

function buildOutputFileName(
  originalName: string,
  mimeType: string,
  config: StudioEditConfig,
  targetWidth: number,
  targetHeight: number
): string {
  const dotIdx = originalName.lastIndexOf(".");
  const baseName =
    dotIdx !== -1 ? originalName.substring(0, dotIdx) : originalName;
  const ext = extensionForMime(mimeType);

  const tags: string[] = [];
  if (config.stripMetadata) tags.push("clean");
  if (!isFullCrop(config.crop)) tags.push("cropped");
  if (config.scalePreset === "custom") {
    tags.push(`${targetWidth}x${targetHeight}`);
  } else if (config.scalePreset !== "1") {
    tags.push(`${config.scalePreset}x`);
  }

  const suffix = tags.length > 0 ? `-${tags.join("-")}` : "-edited";
  return `${baseName}${suffix}--Framorix-by-OrixinLabs.${ext}`;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildPngPpiChunk(ppi: number): Uint8Array {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9, false); // length
  chunk[4] = 0x70; // p
  chunk[5] = 0x48; // H
  chunk[6] = 0x59; // Y
  chunk[7] = 0x73; // s
  const ppu = Math.round(ppi / 0.0254);
  view.setUint32(8, ppu, false);
  view.setUint32(12, ppu, false);
  chunk[16] = 1; // unit = meter
  const crc = crc32(chunk.subarray(4, 17));
  view.setUint32(17, crc, false);
  return chunk;
}

async function embedPngPpi(blob: Blob, ppi: number): Promise<Blob> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunk = buildPngPpiChunk(ppi);

  // Remove any existing pHYs chunk, then insert the new one right after IHDR.
  const parts: Uint8Array[] = [];
  let offset = 8; // skip PNG signature
  let inserted = false;

  while (offset + 8 <= bytes.length) {
    const length = new DataView(buffer).getUint32(offset, false);
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    const chunkEnd = offset + 12 + length;

    if (type !== "pHYs") {
      parts.push(bytes.subarray(offset, chunkEnd));
    }

    if (type === "IHDR" && !inserted) {
      parts.push(chunk);
      inserted = true;
    }

    offset = chunkEnd;
  }

  const total = parts.reduce((sum, p) => sum + p.length, 0) + 8;
  const out = new Uint8Array(total);
  out.set(bytes.subarray(0, 8), 0);
  let cursor = 8;
  for (const p of parts) {
    out.set(p, cursor);
    cursor += p.length;
  }

  return new Blob([out], { type: "image/png" });
}

async function embedJpegPpi(blob: Blob, ppi: number): Promise<Blob> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  const density = Math.max(1, Math.min(65535, Math.round(ppi)));

  // Locate an existing JFIF APP0 segment right after SOI.
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) break; // start of scan / EOI
      const segLength = view.getUint16(offset + 2, false);
      const isJfif =
        marker === 0xe0 &&
        bytes[offset + 4] === 0x4a && // J
        bytes[offset + 5] === 0x46 && // F
        bytes[offset + 6] === 0x49 && // I
        bytes[offset + 7] === 0x46; // F

      if (isJfif) {
        const patched = new Uint8Array(bytes);
        const p = patched.buffer;
        const pv = new DataView(p);
        // version 1.01 at segment data offset+8/+9, units at +10, densities +11/+12
        pv.setUint8(offset + 9, 1); // version minor -> 1.01
        pv.setUint8(offset + 10, 1); // units = DPI
        pv.setUint16(offset + 11, density, false);
        pv.setUint16(offset + 13, density, false);
        return new Blob([p], { type: "image/jpeg" });
      }

      offset += 2 + segLength;
    }

    // Insert a standard 18-byte APP0 JFIF segment right after SOI.
    const app0 = new Uint8Array(18);
    const av = new DataView(app0.buffer);
    app0[0] = 0xff;
    app0[1] = 0xe0;
    av.setUint16(2, 16, false); // segment length
    app0[4] = 0x4a; // J
    app0[5] = 0x46; // F
    app0[6] = 0x49; // I
    app0[7] = 0x46; // F
    app0[8] = 0x00;
    app0[9] = 0x01; // version 1.0
    app0[10] = 0x01; // minor 1 -> 1.01
    app0[11] = 0x01; // units = DPI
    av.setUint16(12, density, false);
    av.setUint16(14, density, false);
    app0[16] = 0x00; // thumbnail w
    app0[17] = 0x00; // thumbnail h

    const out = new Uint8Array(bytes.length + app0.length);
    out.set(bytes.subarray(0, 2), 0);
    out.set(app0, 2);
    out.set(bytes.subarray(2), 2 + app0.length);
    return new Blob([out], { type: "image/jpeg" });
  }

  return blob;
}

export async function embedPpiInBlob(
  blob: Blob,
  ppi: number
): Promise<Blob> {
  if (!Number.isFinite(ppi) || ppi <= 0) return blob;
  try {
    if (blob.type === "image/png") {
      return await embedPngPpi(blob, ppi);
    }
    if (blob.type === "image/jpeg") {
      return await embedJpegPpi(blob, ppi);
    }
  } catch {
    return blob;
  }
  return blob;
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) {
          reject(new Error("Canvas failed to encode output image."));
          return;
        }
        resolve(b);
      },
      mimeType,
      mimeType === "image/png" ? undefined : quality
    );
  });
}

/**
 * Encodes the canvas to a Blob that stays within maxKb, embedding PPI density.
 * Uses quality binary search for lossy formats and progressive downscaling for
 * PNG (lossless) or when even the lowest quality still exceeds the target.
 */
export async function enforceMaxFileSize(
  canvas: HTMLCanvasElement,
  mimeType: string,
  initialQuality: number,
  maxKb: number,
  ppi: number,
  method: ResamplingMethod
): Promise<Blob> {
  const targetBytes = Math.max(1, maxKb * 1024);
  const isLossy = mimeType === "image/jpeg" || mimeType === "image/webp";

  const encodeWithPpi = async (c: HTMLCanvasElement, q: number) =>
    await embedPpiInBlob(await encodeCanvas(c, mimeType, q), ppi);

  const searchQuality = async (c: HTMLCanvasElement): Promise<Blob> => {
    if (!isLossy) return await encodeWithPpi(c, initialQuality);
    let lo = 0.05;
    let hi = initialQuality;
    let best: Blob | null = null;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      const b = await encodeWithPpi(c, mid);
      if (b.size <= targetBytes) {
        best = b;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return best ?? (await encodeWithPpi(c, 0.05));
  };

  let working = canvas;
  let blob = await encodeWithPpi(working, initialQuality);
  if (blob.size <= targetBytes) return blob;

  blob = await searchQuality(working);
  if (blob.size <= targetBytes) return blob;

  let guard = 0;
  while (
    working.width > 32 &&
    working.height > 32 &&
    blob.size > targetBytes &&
    guard < 40
  ) {
    guard++;
    const nw = Math.max(32, Math.round(working.width * 0.85));
    const nh = Math.max(32, Math.round(working.height * 0.85));
    working = resampleCanvas(working, nw, nh, method);
    blob = await searchQuality(working);
  }

  return blob;
}

/**
 * Executes the non-destructive pipeline:
 * Transform (Rotate/Flip) -> Crop -> Upscale (AI Super-Resolution or Progressive Crisp) -> Strip Metadata
 */
export async function processStudioImage(
  asset: SourceImageAsset,
  config: StudioEditConfig,
  onAiProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<ProcessedOutput> {
  const noTransform = isNeutralTransform(config.transform);
  const noCrop = isFullCrop(config.crop);
  const noScale = config.scalePreset === "1";
  const noNeural = config.upscaleFactor === 1;

  // 1. Pass-through if metadata stripping is disabled and no edits were made
  if (
    !config.stripMetadata &&
    noTransform &&
    noCrop &&
    noScale &&
    noNeural &&
    config.maxFileSizeKb == null &&
    config.ppi === 72 &&
    config.outputFormat === "original"
  ) {
    const passUrl = URL.createObjectURL(asset.file);
    return {
      url: passUrl,
      fileName: asset.file.name,
      mimeType: asset.file.type,
      originalSizeBytes: asset.file.size,
      outputSizeBytes: asset.file.size,
      originalWidth: asset.naturalWidth,
      originalHeight: asset.naturalHeight,
      outputWidth: asset.naturalWidth,
      outputHeight: asset.naturalHeight,
      usedAiEnhance: false,
    };
  }

  // 2. Pure vector XML metadata strip when input is SVG and no pixel transforms are needed
  if (
    asset.file.type === "image/svg+xml" &&
    noTransform &&
    noCrop &&
    noScale &&
    config.outputFormat === "original"
  ) {
    const rawSvg = await asset.file.text();
    const cleanSvg = sanitizeSvgMarkup(rawSvg);
    const svgBlob = new Blob([cleanSvg], { type: "image/svg+xml" });
    const svgUrl = URL.createObjectURL(svgBlob);

    return {
      url: svgUrl,
      fileName: buildOutputFileName(
        asset.file.name,
        "image/svg+xml",
        config,
        asset.naturalWidth,
        asset.naturalHeight
      ),
      mimeType: "image/svg+xml",
      originalSizeBytes: asset.file.size,
      outputSizeBytes: svgBlob.size,
      originalWidth: asset.naturalWidth,
      originalHeight: asset.naturalHeight,
      outputWidth: asset.naturalWidth,
      outputHeight: asset.naturalHeight,
      usedAiEnhance: false,
    };
  }

  // 3. Load source image into memory
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Failed to decode image file."));
    el.src = asset.objectUrl;
  });

  // Step A: Transform (Rotate / Flip)
  const transformedCanvas = applyTransformToCanvas(img, config.transform);

  // Step B: Crop
  const croppedCanvas = applyCropToCanvas(transformedCanvas, config.crop);

  // Step C: Calculate target dimensions (upscale factor wins over resize scale)
  let targetWidth: number;
  let targetHeight: number;
  if (config.upscaleFactor > 1) {
    targetWidth = Math.min(
      MAX_OUTPUT_DIMENSION,
      Math.max(1, Math.round(croppedCanvas.width * config.upscaleFactor))
    );
    targetHeight = Math.min(
      MAX_OUTPUT_DIMENSION,
      Math.max(1, Math.round(croppedCanvas.height * config.upscaleFactor))
    );
  } else {
    const dims = computeTargetDimensions(
      croppedCanvas.width,
      croppedCanvas.height,
      config
    );
    targetWidth = dims.width;
    targetHeight = dims.height;
  }

  const isUpscaling =
    targetWidth > croppedCanvas.width || targetHeight > croppedCanvas.height;

  // Step D: Neural upscale (cached) or fast progressive resize + crisp sharpen
  let finalCanvas: HTMLCanvasElement;
  let usedAiEnhance = false;

  if (config.upscaleFactor > 1) {
    const cacheKey = [
      asset.objectUrl,
      JSON.stringify(config.crop),
      JSON.stringify(config.transform),
      config.upscaleFactor,
      config.upscalePower,
      config.faceEnhance,
      config.upscaleNonce,
    ].join("|");

    let cached = neuralCanvasCache.get(cacheKey);
    if (!cached) {
      cached = await runNeuralUpscalePipeline(
        croppedCanvas,
        targetWidth,
        targetHeight,
        config.upscalePower / 100,
        config.faceEnhance,
        onAiProgress,
        signal
      );
      if (neuralCanvasCache.size >= NEURAL_CACHE_LIMIT) {
        const oldest = neuralCanvasCache.keys().next().value;
        if (oldest) neuralCanvasCache.delete(oldest);
      }
      neuralCanvasCache.set(cacheKey, cached);
    } else {
      onAiProgress?.(100);
    }
    finalCanvas = cached;
    usedAiEnhance = true;
  } else {
    finalCanvas = resampleCanvas(
      croppedCanvas,
      targetWidth,
      targetHeight,
      config.resamplingMethod
    );
    if (config.crispSharpen && isUpscaling) {
      applyCrispSharpen(finalCanvas, 0.24);
    }
  }

  // Step E: Encode clean canvas to the requested output format
  const requested = config.outputFormat;
  let outputMime: string;
  let finalBlob: Blob;
  let base64DataUri: string | undefined;
  let faviconHtmlSnippet: string | undefined;
  let downloadUrl: string | undefined;
  let previewUrl: string | undefined;

  if (requested === "favicon") {
    const pkg = await buildFaviconZipPackage(finalCanvas, asset.file.name);
    faviconHtmlSnippet = pkg.htmlSnippet;
    finalBlob = pkg.zipBlob;
    outputMime = "application/zip";
    const pngBlob = await encodeCanvas(finalCanvas, "image/png", config.quality);
    previewUrl = URL.createObjectURL(pngBlob);
    downloadUrl = URL.createObjectURL(pkg.zipBlob);
  } else if (requested === "svg") {
    let embedded = finalCanvas.toDataURL("image/webp", config.quality);
    if (!embedded.startsWith("data:image")) {
      embedded = finalCanvas.toDataURL("image/jpeg", config.quality);
    }
    const svgDoc = `<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}"><image href="${embedded}" width="${targetWidth}" height="${targetHeight}" /></svg>`;
    finalBlob = new Blob([svgDoc], { type: "image/svg+xml" });
    outputMime = "image/svg+xml";
    const rasterBlob = await encodeCanvas(finalCanvas, "image/webp", config.quality);
    previewUrl = URL.createObjectURL(rasterBlob);
  } else if (requested === "base64") {
    let uri = finalCanvas.toDataURL("image/webp", config.quality);
    if (!uri.startsWith("data:image")) {
      uri = finalCanvas.toDataURL("image/png");
    }
    base64DataUri = uri;
    finalBlob = new Blob([base64DataUri], {
      type: "text/plain;charset=utf-8",
    });
    outputMime = "text/plain";
  } else {
    outputMime = resolveOutputMimeType(asset.file.type, requested);
    if (config.maxFileSizeKb && config.maxFileSizeKb > 0) {
      finalBlob = await enforceMaxFileSize(
        finalCanvas,
        outputMime,
        config.quality,
        config.maxFileSizeKb,
        config.ppi,
        config.resamplingMethod
      );
    } else {
      const rawBlob = await encodeCanvas(finalCanvas, outputMime, config.quality);
      finalBlob = await embedPpiInBlob(rawBlob, config.ppi);
    }
    // Reflect actual encoder support (e.g. browsers without native AVIF encoding).
    if (outputMime === "image/avif" && finalBlob.type !== "image/avif") {
      outputMime = "image/webp";
    }
  }

  const outputUrl =
    previewUrl ??
    (requested === "base64" && base64DataUri
      ? base64DataUri
      : URL.createObjectURL(finalBlob));
  let fileName = buildOutputFileName(
    asset.file.name,
    outputMime,
    config,
    targetWidth,
    targetHeight
  );
  if (requested === "base64") {
    fileName = fileName.replace(/\.[^.]+$/, ".txt");
  }
  if (requested === "favicon") {
    const dotIdx = asset.file.name.lastIndexOf(".");
    const baseName =
      dotIdx !== -1 ? asset.file.name.substring(0, dotIdx) : asset.file.name;
    fileName = `${baseName}--favicon-package--Framorix-by-OrixinLabs.zip`;
  }

  return {
    url: outputUrl,
    fileName,
    mimeType: outputMime,
    originalSizeBytes: asset.file.size,
    outputSizeBytes: finalBlob.size,
    originalWidth: asset.naturalWidth,
    originalHeight: asset.naturalHeight,
    outputWidth: targetWidth,
    outputHeight: targetHeight,
    usedAiEnhance,
    base64DataUri,
    faviconHtmlSnippet,
    downloadUrl,
  };
}