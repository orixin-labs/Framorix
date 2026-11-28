"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  RefreshCw,
  AlertCircle,
  Eye,
  Sparkles,
  ArrowRight,
  Maximize2,
  X,
  Share2,
  Copy,
  Check,
} from "lucide-react";
import type {
  ProcessedOutput,
  SourceImageAsset,
  StudioEditConfig,
  StudioTab,
} from "@/types/studio";
import { inspectImageMetadata } from "@/lib/metadata-cleaner";
import {
  computeTargetDimensions,
  formatFileSize,
  getCroppedDimensions,
  getTransformedDimensions,
  isFullCrop,
  isNeutralTransform,
  processStudioImage,
} from "@/lib/image-engine";
import { recordProcessedStats, type StatAction } from "@/lib/track-stat";
import { FileDrop } from "motion-brew/file-drop";
import { ActivePills } from "./active-pills";
import { CropCanvas } from "./crop-canvas";
import { InspectorPanel } from "./inspector-panel";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { useOverlayBackGuard } from "@/hooks/use-overlay-back-guard";

type Nullable<T> = T | null;

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
];

const DEFAULT_CONFIG: StudioEditConfig = {
  stripMetadata: true,
  outputFormat: "original",
  quality: 0.85,
  aspectPreset: "free",
  crop: { x: 0, y: 0, width: 1, height: 1 },
  transform: {
    rotation: 0,
    flipHorizontal: false,
    flipVertical: false,
  },
  scalePreset: "1",
  resizeScalePercent: 100,
  resamplingMethod: "lanczos3",
  customWidth: 1080,
  customHeight: 1080,
  lockAspect: true,
  crispSharpen: true,
  aiDetailEnhance: false,
  faceEnhance: false,
  ppi: 72,
  maxFileSizeKb: null,
  upscaleFactor: 1,
  upscalePower: 65,
  upscaleNonce: 0,
};

function safeRevoke(url: string | null | undefined): void {
  if (url && !url.startsWith("data:")) {
    URL.revokeObjectURL(url);
  }
}

export function ImageStudio() {
  const [asset, setAsset] = useState<Nullable<SourceImageAsset>>(null);
  const [transformedPreviewUrl, setTransformedPreviewUrl] =
    useState<Nullable<string>>(null);
  const [config, setConfig] = useState<StudioEditConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<StudioTab>("clean");
  const [output, setOutput] = useState<Nullable<ProcessedOutput>>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [aiProgress, setAiProgress] = useState<Nullable<number>>(null);
  const [error, setError] = useState<Nullable<string>>(null);
  const [showOriginalHold, setShowOriginalHold] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [isUpscaling, setIsUpscaling] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);

  useEffect(() => {
    setCanShareFiles(
      typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        typeof navigator.share === "function"
    );
  }, []);

  useEffect(() => {
    if (!copiedImage) return;
    const t = setTimeout(() => setCopiedImage(false), 2000);
    return () => clearTimeout(t);
  }, [copiedImage]);

  const outputUrlRef = useRef<Nullable<string>>(null);
  const downloadUrlRef = useRef<Nullable<string>>(null);
  const transformedUrlRef = useRef<Nullable<string>>(null);
  const assetUrlRef = useRef<Nullable<string>>(null);
  const dropWrapperRef = useRef<HTMLDivElement | null>(null);
  const lastUploadAtRef = useRef(0);

  useEffect(() => {
    const wrapper = dropWrapperRef.current;
    if (!wrapper) return;
    const enforce = () => {
      const input = wrapper.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement | null;
      if (input) {
        input.multiple = false;
        input.removeAttribute("multiple");
      }
    };
    enforce();
    const observer = new MutationObserver(enforce);
    observer.observe(wrapper, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [asset]);

  useEffect(() => {
    setIsComparing(false);
  }, [config.outputFormat]);

  useOverlayBackGuard(isLightboxOpen, () => setIsLightboxOpen(false));

  const loadIncomingFile = useCallback(async (file: File) => {
    setError(null);

    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 50 MB maximum limit.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    try {
      const [dimensions, metadataInfo] = await Promise.all([
        new Promise<{ width: number; height: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () =>
            resolve({
              width: img.naturalWidth || 800,
              height: img.naturalHeight || 800,
            });
          img.onerror = () =>
            reject(
              new Error("Could not decode image. Please try another file.")
            );
          img.src = objectUrl;
        }),
        inspectImageMetadata(file),
      ]);

      if (assetUrlRef.current) safeRevoke(assetUrlRef.current);
      assetUrlRef.current = objectUrl;

      setAsset({
        file,
        objectUrl,
        naturalWidth: dimensions.width,
        naturalHeight: dimensions.height,
        detectedMetadata: metadataInfo,
      });

      setConfig({
        ...DEFAULT_CONFIG,
        customWidth: dimensions.width,
        customHeight: dimensions.height,
      });
      setActiveTab("clean");
    } catch (err) {
      safeRevoke(objectUrl);
      setError(
        err instanceof Error ? err.message : "Unable to load selected image."
      );
    }
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      for (const item of Array.from(clipboardItems)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void loadIncomingFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [loadIncomingFile]);

  useEffect(() => {
    if (!asset) return;

    let cancelled = false;
    const { rotation, flipHorizontal, flipVertical } = config.transform;

    if (rotation === 0 && !flipHorizontal && !flipVertical) {
      if (transformedUrlRef.current) {
        safeRevoke(transformedUrlRef.current);
        transformedUrlRef.current = null;
      }
      setTransformedPreviewUrl(asset.objectUrl);
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const { width, height } = getTransformedDimensions(
        img.naturalWidth,
        img.naturalHeight,
        config.transform
      );
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1);
      ctx.drawImage(
        img,
        -img.naturalWidth / 2,
        -img.naturalHeight / 2,
        img.naturalWidth,
        img.naturalHeight
      );
      ctx.restore();

      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        const url = URL.createObjectURL(blob);
        if (transformedUrlRef.current) {
          safeRevoke(transformedUrlRef.current);
        }
        transformedUrlRef.current = url;
        setTransformedPreviewUrl(url);
      }, "image/png");
    };
    img.src = asset.objectUrl;

    return () => {
      cancelled = true;
    };
  }, [asset, config.transform]);

  useEffect(() => {
    if (!asset) return;

    let cancelled = false;
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timer = setTimeout(async () => {
      setIsProcessing(true);
      setError(null);
      if (config.upscaleFactor > 1) {
        setAiProgress(5);
        setIsUpscaling(true);
      } else {
        setAiProgress(null);
        setIsUpscaling(false);
      }

      try {
        const result = await processStudioImage(
          asset,
          config,
          (pct) => {
            if (!cancelled) setAiProgress(pct);
          },
          controller.signal
        );

        if (cancelled) {
          safeRevoke(result.url);
          return;
        }

        if (outputUrlRef.current) {
          safeRevoke(outputUrlRef.current);
        }
        outputUrlRef.current = result.url;
        if (result.downloadUrl) {
          if (downloadUrlRef.current) safeRevoke(downloadUrlRef.current);
          downloadUrlRef.current = result.downloadUrl;
        } else {
          if (downloadUrlRef.current) safeRevoke(downloadUrlRef.current);
          downloadUrlRef.current = null;
        }
        setOutput(result);
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === "AbortError")) {
          setError(
            err instanceof Error
              ? err.message
              : "An error occurred while processing the image."
          );
        }
      } finally {
        if (!cancelled) {
          setIsProcessing(false);
          setIsUpscaling(false);
          setAiProgress(null);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [asset, config]);

  useEffect(() => {
    return () => {
      if (assetUrlRef.current) safeRevoke(assetUrlRef.current);
      if (transformedUrlRef.current)
        safeRevoke(transformedUrlRef.current);
      if (outputUrlRef.current) safeRevoke(outputUrlRef.current);
      if (downloadUrlRef.current) safeRevoke(downloadUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      html.style.overscrollBehavior = "";
      body.style.overscrollBehavior = "";
    };
  }, [isLightboxOpen]);

  const buildActiveActions = (): StatAction[] => {
    const actions: StatAction[] = [];
    if (config.stripMetadata) {
      actions.push("ai_label_removed");
      actions.push("exif_cleaned");
    }
    if (config.upscaleFactor > 1) actions.push("ai_upscaled");
    if (!isFullCrop(config.crop) || !isNeutralTransform(config.transform)) {
      actions.push("cropped");
    }
    if (config.scalePreset !== "1" || config.maxFileSizeKb != null) {
      actions.push("resized");
    }
    if (["base64", "favicon", "svg"].includes(config.outputFormat)) {
      actions.push("dev_exported");
    }
    return actions;
  };

  const handleExport = () => {
    if (!output || isProcessing || config.outputFormat === "base64") return;
    const link = document.createElement("a");
    link.href = output.downloadUrl ?? output.url;
    link.download = output.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    recordProcessedStats(buildActiveActions());
  };

  const copyImageToClipboard = async () => {
    if (!output) return;
    try {
      const blob = await (await fetch(output.url)).blob();
      let png = blob;
      if (blob.type !== "image/png") {
        const bmp = await createImageBitmap(blob);
        const c = document.createElement("canvas");
        c.width = bmp.width;
        c.height = bmp.height;
        const ctx = c.getContext("2d");
        if (ctx) ctx.drawImage(bmp, 0, 0);
        png = await new Promise<Blob>((resolve) =>
          c.toBlob((b) => resolve(b ?? blob), "image/png")
        );
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": png }),
      ]);
      setCopiedImage(true);
      recordProcessedStats(buildActiveActions());
    } catch {
      setCopiedImage(false);
    }
  };

  const handleShare = async () => {
    if (!output) return;
    try {
      const blob = await (await fetch(output.url)).blob();
      const file = new File([blob], output.fileName, { type: output.mimeType });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: output.fileName });
        return;
      }
    } catch {
      // fall through to copy
    }
    await copyImageToClipboard();
  };

  const handleResetAll = () => {
    if (assetUrlRef.current) {
      safeRevoke(assetUrlRef.current);
      assetUrlRef.current = null;
    }
    if (transformedUrlRef.current) {
      safeRevoke(transformedUrlRef.current);
      transformedUrlRef.current = null;
    }
    if (outputUrlRef.current) {
      safeRevoke(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    if (downloadUrlRef.current) {
      safeRevoke(downloadUrlRef.current);
      downloadUrlRef.current = null;
    }
    setAsset(null);
    setTransformedPreviewUrl(null);
    setOutput(null);
    setError(null);
    setConfig(DEFAULT_CONFIG);
  };

  if (!asset) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        {error && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0"/>
            <span>{error}</span>
          </div>
        )}

        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center">
          <div ref={dropWrapperRef} className="framorix-drop-wrapper mx-auto w-full max-w-lg">
            <FileDrop
              className="mx-auto w-full max-w-lg"
              accept={ACCEPTED_TYPES}
              maxSize={MAX_FILE_BYTES}
              upload={async (file, progress) => {
                const now = Date.now();
                if (now - lastUploadAtRef.current < 500) {
                  setError("Please select one image at a time.");
                  return;
                }
                lastUploadAtRef.current = now;
                const start = performance.now();
                const duration = 300;
                await new Promise<void>((resolve) => {
                  const step = (now: number) => {
                    const t = Math.min(1, (now - start) / duration);
                    progress(t);
                    if (t < 1) {
                      requestAnimationFrame(step);
                    } else {
                      resolve();
                    }
                  };
                  requestAnimationFrame(step);
                });
                await loadIncomingFile(file);
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  const transformedDims = getTransformedDimensions(
    asset.naturalWidth,
    asset.naturalHeight,
    config.transform
  );
  const croppedDims = getCroppedDimensions(
    transformedDims.width,
    transformedDims.height,
    config.crop
  );
  const targetDims = computeTargetDimensions(
    croppedDims.width,
    croppedDims.height,
    config
  );

  const cropCanvasProps = {
    previewUrl: transformedPreviewUrl || asset.objectUrl,
    imageWidth: transformedDims.width,
    imageHeight: transformedDims.height,
    crop: config.crop,
    aspectPreset: config.aspectPreset,
    onChangeCrop: (nextCrop: StudioEditConfig["crop"]) =>
      setConfig((prev) => ({
        ...prev,
        crop: nextCrop,
        customWidth: Math.max(
          1,
          Math.round(transformedDims.width * nextCrop.width)
        ),
        customHeight: Math.max(
          1,
          Math.round(transformedDims.height * nextCrop.height)
        ),
      })),
  };

  const inspectorProps = {
    asset,
    config,
    activeTab,
    transformedWidth: transformedDims.width,
    transformedHeight: transformedDims.height,
    croppedWidth: croppedDims.width,
    croppedHeight: croppedDims.height,
    processed: output,
    isProcessing,
    isUpscaling,
    onCancelUpscale: () => abortControllerRef.current?.abort(),
    onChangeTab: setActiveTab,
    onUpdateConfig: (updater: (prev: StudioEditConfig) => StudioEditConfig) =>
      setConfig(updater),
  };

  const activePillsProps = {
    config,
    outputWidth: targetDims.width,
    outputHeight: targetDims.height,
    onResetMetadata: () =>
      setConfig((prev) => ({ ...prev, stripMetadata: false })),
    onResetCrop: () =>
      setConfig((prev) => ({
        ...prev,
        aspectPreset: "free",
        crop: { x: 0, y: 0, width: 1, height: 1 },
        customWidth: transformedDims.width,
        customHeight: transformedDims.height,
      })),
    onResetTransform: () =>
      setConfig((prev) => ({
        ...prev,
        transform: {
          rotation: 0,
          flipHorizontal: false,
          flipVertical: false,
        },
        crop: { x: 0, y: 0, width: 1, height: 1 },
        aspectPreset: "free",
        customWidth: asset.naturalWidth,
        customHeight: asset.naturalHeight,
      })),
    onResetScale: () =>
      setConfig((prev) => ({
        ...prev,
        scalePreset: "1",
        resizeScalePercent: 100,
        aiDetailEnhance: false,
      })),
    onResetFormat: () =>
      setConfig((prev) => ({ ...prev, outputFormat: "original" })),
    onResetPpi: () => setConfig((prev) => ({ ...prev, ppi: 72 })),
    onResetMaxFileSize: () =>
      setConfig((prev) => ({ ...prev, maxFileSizeKb: null })),
    onResetUpscale: () =>
      setConfig((prev) => ({
        ...prev,
        upscaleFactor: 1,
        upscalePower: 65,
        faceEnhance: false,
        upscaleNonce: prev.upscaleNonce + 1,
      })),
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      {error && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0"/>
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111622]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-[#0B0F19]/60">
          <div className="min-w-0">
            <p
              className="truncate text-sm font-semibold text-slate-900 dark:text-white"
              title={asset.file.name}
            >
              {asset.file.name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span>
                {asset.naturalWidth}×{asset.naturalHeight} (
                {formatFileSize(asset.file.size)})
              </span>
              <ArrowRight className="h-3 w-3 text-slate-400"/>
              <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                {output ? output.outputWidth : targetDims.width}×
                {output ? output.outputHeight : targetDims.height} (
                {output ? formatFileSize(output.outputSizeBytes) : "..."})
              </span>
            </div>
          </div>

          {activeTab !== "crop" && output && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onPointerDown={() => setShowOriginalHold(true)}
                onPointerUp={() => setShowOriginalHold(false)}
                onPointerLeave={() => setShowOriginalHold(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 select-none dark:border-slate-700 dark:bg-[#111622] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]"/>
                <span>
                  {showOriginalHold ? "Showing Original" : "Hold to Compare"}
                </span>
              </button>
              <InfoTooltip text="Press and hold to compare your original uploaded photo against the processed output."/>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative flex h-[320px] w-full items-center justify-center overflow-hidden bg-slate-100/80 p-3 sm:h-[400px] sm:p-5 lg:col-span-7 lg:h-[520px] dark:bg-[#080B12]">
            {!isProcessing && (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label="Expand image preview"
                title="Expand full-screen preview"
                className="absolute top-3 right-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition hover:bg-white hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-900 dark:hover:text-white"
              >
                <Maximize2 className="h-4 w-4"/>
              </button>
            )}

            {isProcessing && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-white/80 backdrop-blur-xs dark:bg-[#0B0F19]/80">
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs dark:border-slate-700 dark:bg-[#111622] dark:text-slate-100">
                  {aiProgress !== null ? (
                    <>
                      <Sparkles className="h-4 w-4 animate-pulse text-[#0284C7] dark:text-[#38BDF8]"/>
                      <span>Neural Super-Resolution... {aiProgress}%</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]"/>
                      <span>Rendering pixels...</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {activeTab === "crop" && transformedPreviewUrl ? (
              <CropCanvas {...cropCanvasProps}/>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                {(showOriginalHold ? asset.objectUrl : output?.url) && (
                  <img
                    src={showOriginalHold ? asset.objectUrl : output?.url}
                    alt={
                      showOriginalHold
                        ? "Original uploaded image"
                        : "Processed clean image"
                    }
                    className="max-h-full max-w-full h-auto w-auto rounded-xl object-contain shadow-md select-none transition-opacity duration-150"
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-5 border-t border-slate-200 px-3.5 py-4 sm:p-5 lg:col-span-5 lg:border-t-0 lg:border-l dark:border-slate-800">
            <InspectorPanel {...inspectorProps}/>

            <div className="space-y-4">
              <ActivePills {...activePillsProps}/>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={isProcessing || isUpscaling || config.outputFormat === "base64"}
                  title={
                    config.outputFormat === "base64"
                      ? "Use Copy Code in the Clean panel for Base64 output"
                      : undefined
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0369A1] dark:bg-[#14A2EA] dark:hover:bg-[#0EA5E9] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[#0284C7] dark:disabled:hover:bg-[#14A2EA]"
                >
                  <Download className="h-4 w-4"/>
                  <span>Export</span>
                </button>

                {output &&
                  ["original", "jpeg", "png", "webp", "avif"].includes(
                    config.outputFormat
                  ) &&
                  (canShareFiles ? (
                    <button
                      type="button"
                      onClick={handleShare}
                      disabled={isProcessing || isUpscaling}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Share2 className="h-4 w-4"/>
                      <span>Share</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={copyImageToClipboard}
                      disabled={isProcessing || isUpscaling}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {copiedImage ? (
                        <Check className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]"/>
                      ) : (
                        <Copy className="h-4 w-4"/>
                      )}
                      <span>{copiedImage ? "Copied!" : "Copy Image"}</span>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-4 w-4"/>
                  <span>New Image</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/92 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen image preview"
        >
          <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="min-w-0">
              <p
                className="truncate text-sm font-semibold text-white"
                title={asset.file.name}
              >
                {asset.file.name}
              </p>
              <p className="font-mono text-xs text-slate-400">
                {output
                  ? `${output.outputWidth}×${output.outputHeight}`
                  : `${targetDims.width}×${targetDims.height}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => setIsComparing(true)}
                onPointerUp={() => setIsComparing(false)}
                onPointerLeave={() => setIsComparing(false)}
                onTouchStart={() => setIsComparing(true)}
                onTouchEnd={() => setIsComparing(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 select-none"
              >
                <Eye className="h-3.5 w-3.5 text-sky-400"/>
                <span>{isComparing ? "Showing Original" : "Hold to Compare"}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Close preview"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-200 transition-colors hover:bg-slate-800"
              >
                <X className="h-4 w-4"/>
              </button>
            </div>
          </div>
          <div
            className="flex flex-1 items-center justify-center overflow-hidden p-3"
            onClick={() => setIsLightboxOpen(false)}
          >
            <img
              src={isComparing ? asset.objectUrl : output?.url || asset.objectUrl}
              alt={isComparing ? "Original uploaded image" : "Processed image"}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-[94vw] h-auto w-auto rounded-xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}