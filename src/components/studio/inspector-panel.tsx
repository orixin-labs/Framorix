"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Crop,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Maximize2,
  Scaling,
  Sparkles,
  Lock,
  Unlock,
  RotateCcwSquare,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  ScanSearch,
  Copy,
  Check,
  X,
} from "lucide-react";
import type {
  AspectRatioPreset,
  OutputFormat,
  ProcessedOutput,
  ResamplingMethod,
  ScalePreset,
  SourceImageAsset,
  StudioEditConfig,
  StudioTab,
} from "@/types/studio";
import {
  MAX_OUTPUT_DIMENSION,
  computeTargetDimensions,
  isFullCrop,
  isNeutralTransform,
} from "@/lib/image-engine";
import { computeCenteredAspectCrop } from "./crop-canvas";
import { MetadataModal } from "./metadata-modal";
import { InfoTooltip } from "@/components/ui/info-tooltip";

interface InspectorPanelProps {
  asset: SourceImageAsset;
  config: StudioEditConfig;
  activeTab: StudioTab;
  transformedWidth: number;
  transformedHeight: number;
  croppedWidth: number;
  croppedHeight: number;
  processed?: ProcessedOutput | null;
  isProcessing?: boolean;
  isUpscaling?: boolean;
  onCancelUpscale?: () => void;
  onChangeTab: (tab: StudioTab) => void;
  onUpdateConfig: (updater: (prev: StudioEditConfig) => StudioEditConfig) => void;
}

const ASPECT_PRESETS: { value: AspectRatioPreset; label: string }[] = [
  { value: "free", label: "Free" },
  { value: "original", label: "Original" },
  { value: "1:1", label: "1:1" },
  { value: "4:5", label: "4:5" },
  { value: "9:16", label: "9:16" },
  { value: "16:9", label: "16:9" },
  { value: "3:2", label: "3:2" },
  { value: "2:3", label: "2:3" },
  { value: "4:3", label: "4:3" },
  { value: "3:4", label: "3:4" },
];

const RESIZE_ROW1: { value: ScalePreset; pct: number; label: string }[] = [
  { value: "0.25", pct: 25, label: "25%" },
  { value: "0.5", pct: 50, label: "50%" },
  { value: "0.75", pct: 75, label: "75%" },
  { value: "1", pct: 100, label: "100%" },
];

const RESIZE_ROW2: { value: ScalePreset; pct: number; label: string }[] = [
  { value: "2", pct: 200, label: "2x" },
  { value: "4", pct: 400, label: "4x" },
  { value: "custom", pct: 0, label: "Custom" },
];

const OUTPUT_FORMATS: { value: OutputFormat; label: string }[] = [
  { value: "original", label: "Original" },
  { value: "jpeg", label: "JPG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WebP" },
  { value: "avif", label: "AVIF" },
  { value: "svg", label: "SVG" },
  { value: "base64", label: "Base64" },
  { value: "favicon", label: "Favicon" },
];

const PPI_PRESETS: { value: number; label: string }[] = [
  { value: 72, label: "72" },
  { value: 150, label: "150" },
  { value: 300, label: "300" },
  { value: 600, label: "600" },
];

const POWER_PRESETS: { value: number; label: string; desc: string }[] = [
  { value: 45, label: "Natural (45%)", desc: "Preserves natural skin grain & texture" },
  { value: 70, label: "Balanced (70%)", desc: "Crisp detail without waxy smoothing" },
  { value: 95, label: "Maximum (95%)", desc: "Strongest de-blur & edge reconstruction" },
];

type Base64Tab = "data" | "html" | "css";

export function InspectorPanel({
  asset,
  config,
  activeTab,
  transformedWidth,
  transformedHeight,
  croppedWidth,
  croppedHeight,
  processed,
  isProcessing,
  isUpscaling,
  onCancelUpscale,
  onChangeTab,
  onUpdateConfig,
}: InspectorPanelProps) {
  const tabs: { id: StudioTab; label: string; icon: React.ReactNode }[] = [
    { id: "clean", label: "Clean", icon: <ShieldCheck className="h-3.5 w-3.5"/> },
    { id: "crop", label: "Crop", icon: <Crop className="h-3.5 w-3.5"/> },
    { id: "resize", label: "Resize", icon: <Scaling className="h-3.5 w-3.5"/> },
    { id: "upscale", label: "Upscale", icon: <Maximize2 className="h-3.5 w-3.5"/> },
  ];

  const handleSelectAspect = (preset: AspectRatioPreset) => {
    onUpdateConfig((prev) => {
      const nextCrop = computeCenteredAspectCrop(preset, transformedWidth, transformedHeight);
      const nextCroppedW = Math.max(1, Math.round(transformedWidth * nextCrop.width));
      const nextCroppedH = Math.max(1, Math.round(transformedHeight * nextCrop.height));
      return {
        ...prev,
        aspectPreset: preset,
        crop: nextCrop,
        customWidth: nextCroppedW,
        customHeight: nextCroppedH,
      };
    });
  };

  const applyCustomCropPx = (axis: "width" | "height", val: number) => {
    const maxW = Math.max(16, transformedWidth);
    const maxH = Math.max(16, transformedHeight);
    onUpdateConfig((prev) => {
      const curPxW = Math.max(1, Math.round(prev.crop.width * maxW));
      const curPxH = Math.max(1, Math.round(prev.crop.height * maxH));
      let w = axis === "width" ? val : curPxW;
      let h = axis === "height" ? val : curPxH;
      w = Math.min(maxW, Math.max(16, w || 16));
      h = Math.min(maxH, Math.max(16, h || 16));
      const normW = w / maxW;
      const normH = h / maxH;
      return {
        ...prev,
        aspectPreset: "free",
        crop: {
          x: Math.max(0, (1 - normW) / 2),
          y: Math.max(0, (1 - normH) / 2),
          width: Math.min(1, normW),
          height: Math.min(1, normH),
        },
        customWidth: w,
        customHeight: h,
      };
    });
  };

  const handleRotate = (delta: 90 | -90) => {
    onUpdateConfig((prev) => {
      const nextRot = (((prev.transform.rotation + delta) % 360 + 360) % 360) as
        | 0
        | 90
        | 180
        | 270;
      const nextTransW =
        nextRot === 90 || nextRot === 270 ? asset.naturalHeight : asset.naturalWidth;
      const nextTransH =
        nextRot === 90 || nextRot === 270 ? asset.naturalWidth : asset.naturalHeight;
      return {
        ...prev,
        transform: { ...prev.transform, rotation: nextRot },
        crop: { x: 0, y: 0, width: 1, height: 1 },
        aspectPreset: "free",
        customWidth: nextTransW,
        customHeight: nextTransH,
      };
    });
  };

  const handleCustomWidth = (val: number) => {
    const aspectRatio = croppedWidth > 0 && croppedHeight > 0 ? croppedWidth / croppedHeight : 1;
    onUpdateConfig((prev) => {
      if (!prev.lockAspect) {
        return { ...prev, scalePreset: "custom", customWidth: Math.min(MAX_OUTPUT_DIMENSION, Math.max(1, val || 1)) };
      }
      let w = Math.max(1, val || 1);
      let h: number;
      if (w > MAX_OUTPUT_DIMENSION) {
        w = MAX_OUTPUT_DIMENSION;
        h = Math.max(1, Math.round(MAX_OUTPUT_DIMENSION / aspectRatio));
      } else {
        h = Math.max(1, Math.round(w / aspectRatio));
        if (h > MAX_OUTPUT_DIMENSION) {
          h = MAX_OUTPUT_DIMENSION;
          w = Math.max(1, Math.round(MAX_OUTPUT_DIMENSION * aspectRatio));
        }
      }
      return { ...prev, scalePreset: "custom", customWidth: w, customHeight: h };
    });
  };

  const handleCustomHeight = (val: number) => {
    const aspectRatio = croppedWidth > 0 && croppedHeight > 0 ? croppedWidth / croppedHeight : 1;
    onUpdateConfig((prev) => {
      if (!prev.lockAspect) {
        return { ...prev, scalePreset: "custom", customHeight: Math.min(MAX_OUTPUT_DIMENSION, Math.max(1, val || 1)) };
      }
      let h = Math.max(1, val || 1);
      let w: number;
      if (h > MAX_OUTPUT_DIMENSION) {
        h = MAX_OUTPUT_DIMENSION;
        w = Math.max(1, Math.round(MAX_OUTPUT_DIMENSION * aspectRatio));
      } else {
        w = Math.max(1, Math.round(h * aspectRatio));
        if (w > MAX_OUTPUT_DIMENSION) {
          w = MAX_OUTPUT_DIMENSION;
          h = Math.max(1, Math.round(MAX_OUTPUT_DIMENSION / aspectRatio));
        }
      }
      return { ...prev, scalePreset: "custom", customWidth: w, customHeight: h };
    });
  };

  const isLossy =
    config.outputFormat === "jpeg" ||
    config.outputFormat === "webp" ||
    config.outputFormat === "avif" ||
    config.outputFormat === "svg" ||
    (config.outputFormat === "original" &&
      /image\/(jpeg|webp|avif)/.test(asset.file.type));

  const [metadataOpen, setMetadataOpen] = useState(false);
  const detectedFields = asset.detectedMetadata.fields ?? [];
  const strippedFieldCount = detectedFields.filter((f) => f.strippedOnExport).length;
  const hasExif = detectedFields.some((f) => f.category === "exif");
  const hasGps = detectedFields.some((f) => f.category === "gps");
  const hasAi = detectedFields.some((f) => f.category === "ai");

  const targetDims = computeTargetDimensions(croppedWidth, croppedHeight, config);
  const ppiSafe = config.ppi > 0 ? config.ppi : 72;
  const printWidthIn = targetDims.width / ppiSafe;
  const printHeightIn = targetDims.height / ppiSafe;
  const printWidthMm = Math.round(printWidthIn * 25.4);
  const printHeightMm = Math.round(printHeightIn * 25.4);

  const baseKb = Math.max(20, Math.round(asset.file.size / 1024));
  const sliderPct =
    config.maxFileSizeKb == null
      ? 100
      : Math.min(100, Math.max(20, Math.round((config.maxFileSizeKb / baseKb) * 100)));

  const [base64Tab, setBase64Tab] = useState<Base64Tab>("data");
  const [copied, setCopied] = useState(false);
  const [faviconCopied, setFaviconCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  useEffect(() => {
    if (!faviconCopied) return;
    const t = setTimeout(() => setFaviconCopied(false), 1600);
    return () => clearTimeout(t);
  }, [faviconCopied]);

  const base64Uri = processed?.base64DataUri ?? "";
  const base64Code =
    base64Tab === "html"
      ? `<img src="${base64Uri}" alt="Framorix" />`
      : base64Tab === "css"
      ? `background-image: url("${base64Uri}");`
      : base64Uri;

  const [draftFactor, setDraftFactor] = useState<2 | 4>(config.upscaleFactor === 4 ? 4 : 2);
  const [draftPower, setDraftPower] = useState<number>(config.upscalePower);
  const [draftFace, setDraftFace] = useState<boolean>(config.faceEnhance);

  useEffect(() => {
    setDraftFactor(config.upscaleFactor === 4 ? 4 : 2);
    setDraftPower(config.upscalePower);
    setDraftFace(config.faceEnhance);
  }, [config.upscaleFactor, config.upscalePower, config.faceEnhance]);

  const upscaleDirty =
    draftFactor !== config.upscaleFactor ||
    draftPower !== config.upscalePower ||
    draftFace !== config.faceEnhance;

  const commitUpscale = () => {
    onUpdateConfig((prev) => ({
      ...prev,
      upscaleFactor: draftFactor,
      upscalePower: draftPower,
      faceEnhance: draftFace,
      upscaleNonce: prev.upscaleNonce + 1,
    }));
  };

  const resetUpscale = () => {
    onUpdateConfig((prev) => ({
      ...prev,
      upscaleFactor: 1,
      upscalePower: 65,
      faceEnhance: false,
      upscaleNonce: prev.upscaleNonce + 1,
    }));
  };

  const cropPxW = Math.max(1, Math.round(config.crop.width * transformedWidth));
  const cropPxH = Math.max(1, Math.round(config.crop.height * transformedHeight));

  return (
    <div className="flex flex-col">
      <div
        role="tablist"
        aria-label="Image editing tools"
        className="grid grid-cols-4 border-b border-slate-200 p-1.5 gap-1 dark:border-slate-800"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold transition-all ${
                isActive
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-[#111622] dark:text-white dark:ring-slate-700"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200"
              }`}
            >
              <span className={tab.id === "upscale" && isActive ? "text-[#5235C6] dark:text-indigo-400" : ""}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 space-y-4">
        {activeTab === "clean" && (
          <div className="space-y-4">
            <div
              className={`rounded-xl border p-3 text-xs ${
                asset.detectedMetadata.hasMetadata
                  ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                {asset.detectedMetadata.hasMetadata ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0"/>
                    <span>
                      {asset.detectedMetadata.aiMarkersFound
                        ? "AI & Hidden Metadata Detected"
                        : "Hidden Metadata Detected"}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0"/>
                    <span>No EXIF or AI headers found</span>
                  </>
                )}
              </div>

              <p className="mt-1 text-[11px] opacity-80">
                {detectedFields.length} metadata field
                {detectedFields.length === 1 ? "" : "s"} inspected
                {strippedFieldCount > 0 ? ` • ${strippedFieldCount} stripped on export` : ""}
              </p>

              {(hasExif || hasGps || hasAi) && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {hasExif && (
                    <span className="rounded bg-sky-200/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sky-950 dark:bg-sky-500/20 dark:text-sky-200">EXIF</span>
                  )}
                  {hasGps && (
                    <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">GPS</span>
                  )}
                  {hasAi && (
                    <span className="rounded border border-[#5235C6]/20 bg-[#5235C6]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5235C6] dark:border-indigo-400/25 dark:bg-[#5235C6]/25 dark:text-indigo-300">AI / C2PA</span>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setMetadataOpen(true)}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ScanSearch className="h-3.5 w-3.5"/>
                View Complete Metadata
              </button>
            </div>

            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 py-3 dark:border-slate-800/70">
              <div className="space-y-0.5">
                <span className="flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white">
                  Strip Metadata &amp; AI Info
                  <InfoTooltip text="Removes EXIF camera data, GPS coordinates, XMP tags, and C2PA AI labels. Does not alter invisible pixel watermarks like Google SynthID."/>
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  Removes EXIF, GPS, XMP, and C2PA labels. Turn off if you only want to crop or resize.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.stripMetadata}
                onClick={() => onUpdateConfig((prev) => ({ ...prev, stripMetadata: !prev.stripMetadata }))}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  config.stripMetadata ? "bg-sky-600" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${config.stripMetadata ? "translate-x-5" : "translate-x-0"}`}/>
              </button>
            </div>

            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Output Format
                <InfoTooltip text="JPG/WebP/AVIF compress file size; PNG is lossless; SVG wraps the clean image in a scalable vector container; Base64 generates copyable Data URI, HTML, and CSS code; Favicon exports a ZIP with a multi-size favicon.ico, PNG icons, and a web manifest."/>
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {OUTPUT_FORMATS.map((fmt) => (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => onUpdateConfig((prev) => ({ ...prev, outputFormat: fmt.value }))}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      config.outputFormat === fmt.value
                        ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {isLossy && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                    Compression Quality
                    <InfoTooltip text="Controls lossy compression level for JPG, WebP, and AVIF. Higher values preserve finer detail at a larger file size."/>
                  </span>
                  <span className="font-mono font-semibold text-[#0284C7] dark:text-[#38BDF8]">{Math.round(config.quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={Math.round(config.quality * 100)}
                  onChange={(e) => onUpdateConfig((prev) => ({ ...prev, quality: parseInt(e.target.value, 10) / 100 }))}
                  className="w-full accent-[#0284C7] dark:accent-[#14A2EA] cursor-pointer"
                />
              </div>
            )}

            {config.outputFormat === "base64" && (
              <div className="mt-3.5 border-t border-slate-200/80 pt-3.5 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      Base64 Code
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {(base64Code.length / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(base64Code);
                        setCopied(true);
                      } catch {
                        setCopied(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-[#0284C7] dark:text-[#38BDF8]"/>
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3"/>
                        Copy Code
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
                  {(["data", "html", "css"] as Base64Tab[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setBase64Tab(t)}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        base64Tab === t
                          ? "bg-slate-900 text-white dark:bg-sky-600"
                          : "text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700/70"
                      }`}
                    >
                      {t === "data" ? "Data URI" : t === "html" ? "HTML <img>" : "CSS url()"}
                    </button>
                  ))}
                </div>
                <pre className="mt-2 max-h-24 overflow-y-auto select-all break-all rounded-lg border border-slate-200/90 bg-slate-50 p-2.5 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200">
{base64Uri ? (base64Code.length > 220 ? `${base64Code.slice(0, 220)}...` : base64Code) : isProcessing ? "Generating Base64 code..." : "No code available yet."}
                </pre>
              </div>
            )}

            {config.outputFormat === "favicon" && processed?.faviconHtmlSnippet && (
              <div className="mt-3.5 border-t border-slate-200/80 pt-3.5 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    Favicon &amp; Manifest
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          processed.faviconHtmlSnippet ?? ""
                        );
                        setFaviconCopied(true);
                      } catch {
                        setFaviconCopied(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {faviconCopied ? (
                      <>
                        <Check className="h-3 w-3 text-[#0284C7] dark:text-[#38BDF8]"/>
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3"/>
                        Copy HTML Tags
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    "favicon.ico (16/32/48)",
                    "16×16 PNG",
                    "32×32 PNG",
                    "180×180 Apple",
                    "192×192 Android",
                    "512×512 Android",
                    "site.webmanifest",
                  ].map((badge) => (
                    <span
                      key={badge}
                      className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
                <pre className="mt-2 overflow-x-auto overscroll-x-contain whitespace-pre rounded-lg border border-slate-200/90 bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200">
{processed.faviconHtmlSnippet}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === "crop" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Aspect Ratio
                <InfoTooltip text="Choose a preset ratio or enter exact pixel dimensions, then drag the handles on the canvas to frame your crop."/>
              </span>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{croppedWidth} × {croppedHeight} px</span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {ASPECT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleSelectAspect(preset.value)}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    config.aspectPreset === preset.value
                      ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Custom Crop Size (Px)
                <InfoTooltip text="Choose a preset ratio or enter exact pixel dimensions, then drag the handles on the canvas to frame your crop."/>
              </span>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">Width (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={Math.max(16, transformedWidth)}
                    value={cropPxW}
                    onChange={(e) => applyCustomCropPx("width", parseInt(e.target.value, 10))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                  />
                </div>
                <div className="flex-1">
                  <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">Height (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={Math.max(16, transformedHeight)}
                    value={cropPxH}
                    onChange={(e) => applyCustomCropPx("height", parseInt(e.target.value, 10))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                  />
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag the frame or corner handles on the preview canvas to adjust your crop area.
            </p>

            {!isFullCrop(config.crop) && (
              <button
                type="button"
                onClick={() => onUpdateConfig((prev) => ({
                  ...prev,
                  aspectPreset: "free",
                  crop: { x: 0, y: 0, width: 1, height: 1 },
                  customWidth: transformedWidth,
                  customHeight: transformedHeight,
                }))}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcwSquare className="h-3.5 w-3.5"/>
                Reset Crop
              </button>
            )}

            <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Transform / Orientation
                  <InfoTooltip text="Rotates in exact 90-degree increments or mirrors horizontally/vertically without quality loss."/>
                </span>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  {config.transform.rotation}°
                  {config.transform.flipHorizontal ? " • Flip H" : ""}
                  {config.transform.flipVertical ? " • Flip V" : ""}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => handleRotate(-90)} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-200 dark:hover:border-slate-600">
                  <RotateCcw className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]"/>
                  Rotate Left 90°
                </button>
                <button type="button" onClick={() => handleRotate(90)} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-200 dark:hover:border-slate-600">
                  <RotateCw className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]"/>
                  Rotate Right 90°
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig((prev) => ({ ...prev, transform: { ...prev.transform, flipHorizontal: !prev.transform.flipHorizontal } }))}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                    config.transform.flipHorizontal
                      ? "border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-500/15 dark:text-sky-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-200"
                  }`}
                >
                  <FlipHorizontal className="h-4 w-4"/>
                  Flip Horizontal
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig((prev) => ({ ...prev, transform: { ...prev.transform, flipVertical: !prev.transform.flipVertical } }))}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                    config.transform.flipVertical
                      ? "border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-500/15 dark:text-sky-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-200"
                  }`}
                >
                  <FlipVertical className="h-4 w-4"/>
                  Flip Vertical
                </button>
              </div>

              {!isNeutralTransform(config.transform) && (
                <button
                  type="button"
                  onClick={() => onUpdateConfig((prev) => ({
                    ...prev,
                    transform: { rotation: 0, flipHorizontal: false, flipVertical: false },
                    crop: { x: 0, y: 0, width: 1, height: 1 },
                    aspectPreset: "free",
                    customWidth: asset.naturalWidth,
                    customHeight: asset.naturalHeight,
                  }))}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcwSquare className="h-3.5 w-3.5"/>
                  Reset Orientation
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === "resize" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Resize Scale
                  <InfoTooltip text="Scale from 10% to 400% or set exact pixels. Ordered from fastest (Nearest) to highest photographic sharpness (Lanczos-3)."/>
                </span>
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  {config.resizeScalePercent}% ({(config.resizeScalePercent / 100).toFixed(2)}x)
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={400}
                step={5}
                value={config.resizeScalePercent}
                onChange={(e) => {
                  const pct = parseInt(e.target.value, 10);
                  const presetMatch = (
                    { 25: "0.25", 50: "0.5", 75: "0.75", 100: "1", 200: "2", 400: "4" } as Record<number, ScalePreset>
                  )[pct];
                  const ratio = pct / 100;
                  let w = Math.max(1, Math.round(croppedWidth * ratio));
                  let h = Math.max(1, Math.round(croppedHeight * ratio));
                  const maxSide = Math.max(w, h);
                  if (maxSide > MAX_OUTPUT_DIMENSION) {
                    const s = MAX_OUTPUT_DIMENSION / maxSide;
                    w = Math.max(1, Math.round(w * s));
                    h = Math.max(1, Math.round(h * s));
                  }
                  onUpdateConfig((prev) => ({
                    ...prev,
                    resizeScalePercent: pct,
                    scalePreset: presetMatch ?? "custom",
                    customWidth: w,
                    customHeight: h,
                  }));
                }}
                className="w-full accent-[#0284C7] dark:accent-[#14A2EA] cursor-pointer"
              />

              <div className="grid grid-cols-4 gap-1.5">
                {RESIZE_ROW1.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onUpdateConfig((prev) => ({ ...prev, scalePreset: preset.value, resizeScalePercent: preset.pct }))}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      config.scalePreset === preset.value
                        ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex gap-1.5">
                  {RESIZE_ROW2.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          scalePreset: preset.value,
                          resizeScalePercent: preset.pct || prev.resizeScalePercent,
                        }))
                      }
                      className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                        config.scalePreset === preset.value
                          ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <select
                  value={config.resamplingMethod}
                  onChange={(e) =>
                    onUpdateConfig((prev) => ({
                      ...prev,
                      resamplingMethod: e.target.value as ResamplingMethod,
                    }))
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-700 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                >
                  <option value="nearest">Nearest (Fastest)</option>
                  <option value="bilinear">Bilinear (Fast)</option>
                  <option value="bicubic">Bicubic (Balanced)</option>
                  <option value="mitchell">Mitchell (Smooth)</option>
                  <option value="lanczos3">Lanczos-3 (Best)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1">
                <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">Width (px)</span>
                <input
                  type="number"
                  min={16}
                  max={MAX_OUTPUT_DIMENSION}
                  value={config.customWidth}
                  onChange={(e) => handleCustomWidth(parseInt(e.target.value, 10))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => onUpdateConfig((prev) => ({ ...prev, lockAspect: !prev.lockAspect }))}
                title={config.lockAspect ? "Aspect ratio locked" : "Aspect ratio unlocked"}
                className="mt-5 rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300"
              >
                {config.lockAspect ? (
                  <Lock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]"/>
                ) : (
                  <Unlock className="h-3.5 w-3.5"/>
                )}
              </button>
              <div className="flex-1">
                <span className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">Height (px)</span>
                <input
                  type="number"
                  min={16}
                  max={MAX_OUTPUT_DIMENSION}
                  value={config.customHeight}
                  onChange={(e) => handleCustomHeight(parseInt(e.target.value, 10))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Max File Size (Optional)
                  <InfoTooltip text="Automatically adjusts compression quality (and scales down if needed) so your exported file stays under your target KB limit."/>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {config.maxFileSizeKb == null ? "No limit (100%)" : `≤ ${config.maxFileSizeKb} KB (${sliderPct}%)`}
                  </span>
                  {config.maxFileSizeKb != null && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig((prev) => ({ ...prev, maxFileSizeKb: null }))}
                      className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={1}
                  value={sliderPct}
                  onChange={(e) => {
                    const pct = parseInt(e.target.value, 10);
                    onUpdateConfig((prev) => ({
                      ...prev,
                      maxFileSizeKb: pct >= 100 ? null : Math.max(10, Math.round((baseKb * pct) / 100)),
                    }));
                  }}
                  className="w-full accent-[#0284C7] dark:accent-[#14A2EA] cursor-pointer"
                />
                <input
                  type="number"
                  min={10}
                  max={25000}
                  value={config.maxFileSizeKb ?? ""}
                  placeholder="No limit"
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      onUpdateConfig((prev) => ({ ...prev, maxFileSizeKb: null }));
                      return;
                    }
                    const v = parseInt(raw, 10);
                    onUpdateConfig((prev) => ({
                      ...prev,
                      maxFileSizeKb: Number.isFinite(v) ? Math.min(25000, Math.max(10, v)) : null,
                    }));
                  }}
                  className="w-24 shrink-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                />
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Automatically optimizes compression (and scales down if needed) so your exported file stays under the target KB limit.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]"/>
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Print Resolution (PPI)
                  <InfoTooltip text="Writes physical print density (JFIF APP0 for JPG, pHYs for PNG) so printers know exact inch/mm dimensions without changing pixel count."/>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PPI_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onUpdateConfig((prev) => ({ ...prev, ppi: preset.value }))}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      config.ppi === preset.value
                        ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={72}
                  max={1200}
                  value={config.ppi}
                  onChange={(e) => onUpdateConfig((prev) => ({ ...prev, ppi: Math.min(1200, Math.max(72, parseInt(e.target.value, 10) || 72)) }))}
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111622] dark:text-white"
                />
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">PPI (72–1200)</span>
                <button
                  type="button"
                  onClick={() => onUpdateConfig((prev) => ({ ...prev, ppi: 72 }))}
                  className={`ml-auto rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                    config.ppi !== 72
                      ? "border-[#14A2EA]/30 bg-[#14A2EA]/[0.06] text-[#0369A1] hover:bg-[#14A2EA]/[0.12] dark:border-[#38BDF8]/30 dark:bg-[#14A2EA]/[0.10] dark:text-[#38BDF8]"
                      : "border-slate-200 bg-white text-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-500"
                  }`}
                >
                  Default (72)
                </button>
              </div>
              <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1.5 font-mono text-[11px] font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
                Print size: {printWidthIn.toFixed(2)} × {printHeightIn.toFixed(2)} in ({printWidthMm} × {printHeightMm} mm)
              </div>
            </div>
          </div>
        )}

        {activeTab === "upscale" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Upscale Multiplier</label>
              <div className="grid grid-cols-2 gap-1.5">
                {([2, 4] as const).map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => setDraftFactor(factor)}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      draftFactor === factor
                        ? "bg-slate-900 text-white dark:bg-sky-600 dark:text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300"
                    }`}
                  >
                    {factor === 2 ? "2x HD" : "4x UHD"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                AI Enhancement Power Level
                <InfoTooltip text="Blends natural source grain with Real-ESRGAN neural reconstruction. Lower values prevent waxy or plastic-looking skin."/>
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {POWER_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setDraftPower(preset.value)}
                    className={`rounded-lg border px-1.5 py-2 text-center transition-colors ${
                      draftPower === preset.value
                        ? "border-sky-600 bg-sky-50 dark:border-sky-500 dark:bg-sky-500/15"
                        : "border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622]"
                    }`}
                  >
                    <span className="block text-[11px] font-bold text-slate-900 dark:text-white">{preset.label}</span>
                    <span className="mt-0.5 block text-[10px] leading-tight text-slate-500 dark:text-slate-400">{preset.desc}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={draftPower}
                  onChange={(e) => setDraftPower(parseInt(e.target.value, 10))}
                  className="w-full accent-[#0284C7] dark:accent-[#14A2EA] cursor-pointer"
                />
                <span className="w-10 shrink-0 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white">{draftPower}%</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200/70 py-2.5 dark:border-slate-800/70">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-fuchsia-600 dark:text-fuchsia-400"/>
                <span className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Portrait Face Enhance (GFPGAN)
                  <InfoTooltip text="Runs a dedicated facial restoration pass to reconstruct sharp eyes, eyebrows, and hair on low-resolution portraits."/>
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftFace}
                onClick={() => setDraftFace((v) => !v)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${draftFace ? "bg-[#5235C6] dark:bg-[#6D4EE6]" : "bg-slate-300 dark:bg-slate-700"}`}
              >
                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${draftFace ? "translate-x-4" : "translate-x-0"}`}/>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={isUpscaling ? onCancelUpscale : commitUpscale}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors ${
                  isUpscaling
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-[#5235C6] hover:bg-[#4328A8] dark:bg-[#5E3FD6] dark:hover:bg-[#5235C6]"
                }`}
              >
                {isUpscaling ? (
                  <>
                    <X className="h-4 w-4"/>
                    Cancel
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4"/>
                    Apply AI Upscale
                  </>
                )}
              </button>

              {config.upscaleFactor > 1 && (
                <button
                  type="button"
                  onClick={resetUpscale}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcwSquare className="h-3.5 w-3.5"/>
                  Reset Upscale
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <MetadataModal
        open={metadataOpen}
        onClose={() => setMetadataOpen(false)}
        fileName={asset.file.name}
        fields={detectedFields}
      />
    </div>
  );
}

function codePlaceholder(code: string): string {
  return code;
}