import * as ort from "onnxruntime-web";

ort.env.wasm.wasmPaths =
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@latest/dist/";

const MODEL_BASE =
  "https://huggingface.co/facefusion/models-3.0.0/resolve/main/";
const ESRGAN_URL = `${MODEL_BASE}real_esrgan_x4.onnx`;
const GFPGAN_URL = `${MODEL_BASE}gfpgan_1.4.onnx`;

const CACHE_NAME = "framorix-ai-models-v1";

const TILE_SIZE = 256;
const TILE_OVERLAP = 16;
const TILE_STEP = TILE_SIZE - TILE_OVERLAP * 2; // 224
const ESRGAN_SCALE = 4;

const FACE_INPUT_SIZE = 512;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let esrganSession: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let gfpganSession: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let esrganLoading: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let gfpganLoading: Promise<any> | null = null;

function hasWebGPU(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { gpu?: unknown };
  return !!nav.gpu;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function isTouchDevice(): boolean {
  return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
}

function abortError(): Error {
  return new DOMException("Neural upscale cancelled", "AbortError");
}

export async function fetchModelWithCache(
  url: string,
  onDownloadProgress: (pct: number) => void,
  signal?: AbortSignal
): Promise<ArrayBuffer> {
  let cache: Cache | null = null;
  try {
    if (typeof caches !== "undefined") {
      cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        onDownloadProgress(100);
        return await cached.arrayBuffer();
      }
    }
  } catch {
    cache = null;
  }

  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) {
    throw new Error(
      `Failed to download neural model (${response.status}) from ${url}`
    );
  }

  const total = Number(response.headers.get("content-length")) || 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      if (total > 0) {
        onDownloadProgress(Math.min(99, Math.round((received / total) * 100)));
      }
    }
  }

  const merged = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  if (cache) {
    try {
      await cache.put(url, new Response(merged));
    } catch {
      // cache quota exceeded, ignore, model still usable this session
    }
  }

  onDownloadProgress(100);
  return merged.buffer as ArrayBuffer;
}

async function loadSession(
  url: string,
  onDownloadProgress: (pct: number) => void,
  signal?: AbortSignal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  const buffer = await fetchModelWithCache(url, onDownloadProgress, signal);
  const options: ort.InferenceSession.SessionOptions = {
    executionProviders: hasWebGPU() ? ["webgpu", "wasm"] : ["wasm"],
  };
  return await ort.InferenceSession.create(buffer, options);
}

async function getEsrganSession(
  onDownloadProgress: (pct: number) => void,
  signal?: AbortSignal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  if (esrganSession) return esrganSession;
  if (!esrganLoading) {
    esrganLoading = loadSession(ESRGAN_URL, onDownloadProgress, signal).then(
      (session) => {
        esrganSession = session;
        return session;
      }
    );
  }
  return esrganLoading;
}

async function getGfpganSession(
  onDownloadProgress: (pct: number) => void,
  signal?: AbortSignal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  if (gfpganSession) return gfpganSession;
  if (!gfpganLoading) {
    gfpganLoading = loadSession(GFPGAN_URL, onDownloadProgress, signal).then(
      (session) => {
        gfpganSession = session;
        return session;
      }
    );
  }
  return gfpganLoading;
}

function buildTileTensor(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  originX: number,
  originY: number
): Float32Array {
  const plane = TILE_SIZE * TILE_SIZE;
  const tensor = new Float32Array(3 * plane);
  for (let y = 0; y < TILE_SIZE; y++) {
    const sy = Math.min(srcH - 1, Math.max(0, originY + y));
    for (let x = 0; x < TILE_SIZE; x++) {
      const sx = Math.min(srcW - 1, Math.max(0, originX + x));
      const si = (sy * srcW + sx) * 4;
      const di = y * TILE_SIZE + x;
      tensor[di] = src[si] / 255;
      tensor[plane + di] = src[si + 1] / 255;
      tensor[2 * plane + di] = src[si + 2] / 255;
    }
  }
  return tensor;
}

/**
 * Runs tiled Real-ESRGAN 4x neural super-resolution on the source canvas.
 * Returns a new canvas at exactly 4x the source dimensions.
 */
export async function runRealEsrgan4x(
  sourceCanvas: HTMLCanvasElement,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<HTMLCanvasElement> {
  const session = await getEsrganSession(
    (pct) => onProgress?.(Math.round(pct * 0.15)),
    signal
  );

  // Cap the neural input longest side to keep the tile count low (big mobile win).
  const cap = isTouchDevice() ? 768 : 1024;
  const maxSide = Math.max(sourceCanvas.width, sourceCanvas.height);
  let inputCanvas = sourceCanvas;
  if (maxSide > cap) {
    const s = cap / maxSide;
    inputCanvas = bicubicResize(
      sourceCanvas,
      Math.max(1, Math.round(sourceCanvas.width * s)),
      Math.max(1, Math.round(sourceCanvas.height * s))
    );
  }

  const srcW = inputCanvas.width;
  const srcH = inputCanvas.height;
  const srcCtx = inputCanvas.getContext("2d");
  if (!srcCtx) throw new Error("Unable to read source canvas for ESRGAN.");
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = srcW * ESRGAN_SCALE;
  outCanvas.height = srcH * ESRGAN_SCALE;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) throw new Error("Unable to create ESRGAN output canvas.");
  outCtx.imageSmoothingEnabled = false;

  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];

  const tilesX = Math.ceil(srcW / TILE_STEP);
  const tilesY = Math.ceil(srcH / TILE_STEP);
  const totalTiles = tilesX * tilesY;
  let processed = 0;

  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = TILE_SIZE * ESRGAN_SCALE;
  tileCanvas.height = TILE_SIZE * ESRGAN_SCALE;
  const tileCtx = tileCanvas.getContext("2d");
  if (!tileCtx) throw new Error("Unable to create ESRGAN tile canvas.");

  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      if (signal?.aborted) throw abortError();

      const originX = tx * TILE_STEP;
      const originY = ty * TILE_STEP;

      const inputTensor = new ort.Tensor(
        "float32",
        buildTileTensor(srcData, srcW, srcH, originX, originY),
        [1, 3, TILE_SIZE, TILE_SIZE]
      );

      let output: ort.Tensor | undefined;
      try {
        const results = await session.run({ [inputName]: inputTensor });
        output = results[outputName] as ort.Tensor;
        const outData = output.data as Float32Array;

        const outPlane = TILE_SIZE * ESRGAN_SCALE * TILE_SIZE * ESRGAN_SCALE;
        const tileImage = tileCtx.createImageData(
          TILE_SIZE * ESRGAN_SCALE,
          TILE_SIZE * ESRGAN_SCALE
        );
        const dest = tileImage.data;
        for (let i = 0; i < outPlane; i++) {
          const r = Math.max(0, Math.min(1, outData[i])) * 255;
          const g = Math.max(0, Math.min(1, outData[outPlane + i])) * 255;
          const b = Math.max(0, Math.min(1, outData[2 * outPlane + i])) * 255;
          const di = i * 4;
          dest[di] = r;
          dest[di + 1] = g;
          dest[di + 2] = b;
                    dest[di + 3] = 255;
        }
        tileCtx.putImageData(tileImage, 0, 0);
      } finally {
        inputTensor.dispose?.();
        output?.dispose?.();
      }

      outCtx.drawImage(
        tileCanvas,
        originX * ESRGAN_SCALE,
        originY * ESRGAN_SCALE
      );

      processed++;
      onProgress?.(15 + Math.round((processed / totalTiles) * 85));
      await nextFrame();
    }
  }

  onProgress?.(100);
  return outCanvas;
}

interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function detectFaces(canvas: HTMLCanvasElement): Promise<FaceBox[]> {
  const w = canvas.width;
  const h = canvas.height;

  const Detector = (
    window as Window & {
      FaceDetector?: new (opts?: { fastMode?: boolean }) => {
        detect: (source: CanvasImageSource) => Promise<
          { boundingBox: { x: number; y: number; width: number; height: number } }[]
        >;
      };
    }
  ).FaceDetector;

  if (Detector) {
    try {
      const detector = new Detector({ fastMode: true });
      const faces = await detector.detect(canvas);
      if (faces.length > 0) {
        return faces.map((f) => ({
          x: f.boundingBox.x,
          y: f.boundingBox.y,
          width: f.boundingBox.width,
          height: f.boundingBox.height,
        }));
      }
    } catch {
      // fall through to center-portrait fallback
    }
  }

  // Center-portrait fallback for close-up portraits without a detector.
  const side = Math.round(Math.min(w, h) * 0.6);
  return [
    {
      x: Math.round((w - side) / 2),
      y: Math.round((h - side) / 2),
      width: side,
      height: side,
    },
  ];
}

/**
 * Runs GFPGAN v1.4 portrait face enhancement over each detected face region,
 * blending results back with a soft feathered elliptical mask.
 */
export async function runGfpganFaceEnhance(
  sourceCanvas: HTMLCanvasElement,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<HTMLCanvasElement> {
  const session = await getGfpganSession(
    (pct) => onProgress?.(Math.round(pct * 0.2)),
    signal
  );

  const canvas = document.createElement("canvas");
  canvas.width = sourceCanvas.width;
  canvas.height = sourceCanvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create face-enhance canvas.");
  ctx.drawImage(sourceCanvas, 0, 0);

  const faces = await detectFaces(sourceCanvas);
  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = FACE_INPUT_SIZE;
  faceCanvas.height = FACE_INPUT_SIZE;
  const faceCtx = faceCanvas.getContext("2d");
  if (!faceCtx) throw new Error("Unable to create face canvas.");

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = FACE_INPUT_SIZE;
  maskCanvas.height = FACE_INPUT_SIZE;
  const maskCtx = maskCanvas.getContext("2d");
  if (maskCtx) {
    const gradient = maskCtx.createRadialGradient(
      FACE_INPUT_SIZE / 2,
      FACE_INPUT_SIZE / 2,
      FACE_INPUT_SIZE * 0.18,
      FACE_INPUT_SIZE / 2,
      FACE_INPUT_SIZE / 2,
      FACE_INPUT_SIZE * 0.5
    );
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.75, "rgba(0,0,0,0.85)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    maskCtx.fillStyle = gradient;
    maskCtx.fillRect(0, 0, FACE_INPUT_SIZE, FACE_INPUT_SIZE);
  }

  for (let i = 0; i < faces.length; i++) {
    const face = faces[i];
    if (signal?.aborted) throw abortError();
    const cx = face.x + face.width / 2;
    const cy = face.y + face.height / 2;
    const square = Math.max(face.width, face.height) * 1.35;
    const sx = Math.max(0, cx - square / 2);
    const sy = Math.max(0, cy - square / 2);

    faceCtx.clearRect(0, 0, FACE_INPUT_SIZE, FACE_INPUT_SIZE);
    faceCtx.drawImage(
      sourceCanvas,
      sx,
      sy,
      square,
      square,
      0,
      0,
      FACE_INPUT_SIZE,
      FACE_INPUT_SIZE
    );

    const faceData = faceCtx.getImageData(0, 0, FACE_INPUT_SIZE, FACE_INPUT_SIZE)
      .data;
    const plane = FACE_INPUT_SIZE * FACE_INPUT_SIZE;
    const tensor = new Float32Array(3 * plane);
    for (let p = 0; p < plane; p++) {
      const si = p * 4;
      tensor[p] = (faceData[si] / 255 - 0.5) / 0.5;
      tensor[plane + p] = (faceData[si + 1] / 255 - 0.5) / 0.5;
      tensor[2 * plane + p] = (faceData[si + 2] / 255 - 0.5) / 0.5;
    }

    const inputTensor = new ort.Tensor("float32", tensor, [
      1,
      3,
      FACE_INPUT_SIZE,
      FACE_INPUT_SIZE,
    ]);
    let output: ort.Tensor | undefined;
    try {
      const results = await session.run({ [inputName]: inputTensor });
      output = results[outputName] as ort.Tensor;
      const outData = output.data as Float32Array;

      const outImage = faceCtx.createImageData(FACE_INPUT_SIZE, FACE_INPUT_SIZE);
      const od = outImage.data;
      for (let p = 0; p < plane; p++) {
        const si = p * 4;
        od[si] = Math.max(0, Math.min(255, (outData[p] * 0.5 + 0.5) * 255));
        od[si + 1] = Math.max(
          0,
          Math.min(255, (outData[plane + p] * 0.5 + 0.5) * 255)
        );
        od[si + 2] = Math.max(
          0,
          Math.min(255, (outData[2 * plane + p] * 0.5 + 0.5) * 255)
        );
        od[si + 3] = 255;
      }
      faceCtx.putImageData(outImage, 0, 0);
    } finally {
      inputTensor.dispose?.();
      output?.dispose?.();
    }

    if (maskCtx) {
      faceCtx.globalCompositeOperation = "destination-in";
      faceCtx.drawImage(maskCanvas, 0, 0);
      faceCtx.globalCompositeOperation = "source-over";
    }

    ctx.drawImage(faceCanvas, sx, sy, square, square);

    onProgress?.(20 + Math.round(((i + 1) / faces.length) * 80));
    await nextFrame();
  }

  onProgress?.(100);
  return canvas;
}
function bicubicResize(
  source: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  let current = source;
  let cw = source.width;
  let ch = source.height;

  const drawTo = (src: HTMLCanvasElement, w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Unable to create resize canvas.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };

  while (cw / 2 >= targetWidth && ch / 2 >= targetHeight) {
    const nw = Math.max(1, Math.round(cw / 2));
    const nh = Math.max(1, Math.round(ch / 2));
    current = drawTo(current, nw, nh);
    cw = nw;
    ch = nh;
  }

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

function blendOver(
  base: HTMLCanvasElement,
  top: HTMLCanvasElement,
  alpha: number
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = base.width;
  out.height = base.height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Unable to create blend canvas.");
  ctx.drawImage(base, 0, 0);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(top, 0, 0, out.width, out.height);
  ctx.globalAlpha = 1;
  return out;
}

function applyMicroDetail(canvas: HTMLCanvasElement, amount: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src.length);
  const center = 1 + 4 * amount;
  const neighbor = -amount;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[idx] = src[idx];
        out[idx + 1] = src[idx + 1];
        out[idx + 2] = src[idx + 2];
        out[idx + 3] = src[idx + 3];
        continue;
      }
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * center +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) *
            neighbor;
        out[idx + c] = Math.max(0, Math.min(255, val));
      }
      out[idx + 3] = src[idx + 3];
    }
  }

  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Full neural upscale pipeline with a configurable power level to avoid the
 * over-smoothed "plastic" look: a crisp bicubic base is blended with the
 * Real-ESRGAN (+ optional GFPGAN) reconstruction, then a subtle micro-detail
 * pass restores authentic skin/hair/fabric grain.
 */
export async function runNeuralUpscalePipeline(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  powerLevel: number,
  faceEnhance: boolean,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<HTMLCanvasElement> {
  if (signal?.aborted) throw abortError();
  const power = Math.min(1, Math.max(0.2, powerLevel));

  const baseCanvas = bicubicResize(sourceCanvas, targetWidth, targetHeight);

  let neural = await runRealEsrgan4x(
    sourceCanvas,
    (p) => onProgress?.(Math.round(p * 0.7)),
    signal
  );

  if (faceEnhance) {
    const enhanced = await runGfpganFaceEnhance(
      neural,
      (p) => onProgress?.(Math.round(70 + p * 0.2)),
      signal
    );
    const faceBlend = Math.min(0.72, power * 0.85);
    neural = blendOver(neural, enhanced, faceBlend);
  }

  const neuralAtTarget = bicubicResize(neural, targetWidth, targetHeight);

  const out = document.createElement("canvas");
  out.width = targetWidth;
  out.height = targetHeight;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Unable to create neural composite canvas.");
  ctx.drawImage(baseCanvas, 0, 0);
  ctx.globalAlpha = power;
  ctx.drawImage(neuralAtTarget, 0, 0);
  ctx.globalAlpha = 1;

  applyMicroDetail(out, 0.1 + power * 0.12);

  onProgress?.(100);
  return out;
}
