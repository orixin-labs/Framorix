"use client";

import { X } from "lucide-react";
import type { StudioEditConfig } from "@/types/studio";
import { isFullCrop, isNeutralTransform } from "@/lib/image-engine";

interface ActivePillsProps {
  config: StudioEditConfig;
  outputWidth: number;
  outputHeight: number;
  onResetMetadata: () => void;
  onResetCrop: () => void;
  onResetTransform: () => void;
  onResetScale: () => void;
  onResetFormat: () => void;
  onResetPpi: () => void;
  onResetMaxFileSize: () => void;
  onResetUpscale: () => void;
}

interface PillItem {
  id: string;
  label: string;
  onRemove: () => void;
}

export function ActivePills({
  config,
  outputWidth,
  outputHeight,
  onResetMetadata,
  onResetCrop,
  onResetTransform,
  onResetScale,
  onResetFormat,
  onResetPpi,
  onResetMaxFileSize,
  onResetUpscale,
}: ActivePillsProps) {
  const pills: PillItem[] = [];

  if (config.stripMetadata) {
    pills.push({
      id: "metadata",
      label: "Metadata & AI Tags Stripped",
      onRemove: onResetMetadata,
    });
  }

  if (!isFullCrop(config.crop)) {
    const ratioLabel =
      config.aspectPreset === "free"
        ? "Custom Ratio"
        : config.aspectPreset === "original"
        ? "Original Ratio"
        : config.aspectPreset;
    pills.push({
      id: "crop",
      label: `Cropped (${ratioLabel})`,
      onRemove: onResetCrop,
    });
  }

  if (!isNeutralTransform(config.transform)) {
    const parts: string[] = [];
    if (config.transform.rotation !== 0) {
      parts.push(`${config.transform.rotation}°`);
    }
    if (config.transform.flipHorizontal) {
      parts.push("Flip H");
    }
    if (config.transform.flipVertical) {
      parts.push("Flip V");
    }
    pills.push({
      id: "transform",
      label: `Transformed (${parts.join(", ")})`,
      onRemove: onResetTransform,
    });
  }

  if (config.scalePreset !== "1") {
    const scaleText =
      config.scalePreset === "custom"
        ? `${outputWidth}×${outputHeight}px`
        : `${Math.round(parseFloat(config.scalePreset) * 100)}%`;
    pills.push({
      id: "scale",
      label: `Resized ${scaleText}`,
      onRemove: onResetScale,
    });
  }

  if (config.maxFileSizeKb) {
    pills.push({
      id: "maxsize",
      label: `Max ${config.maxFileSizeKb} KB`,
      onRemove: onResetMaxFileSize,
    });
  }

  if (config.ppi !== 72) {
    pills.push({
      id: "ppi",
      label: `${config.ppi} PPI`,
      onRemove: onResetPpi,
    });
  }

  if (config.upscaleFactor > 1) {
    pills.push({
      id: "upscale",
      label: `AI Upscaled ${config.upscaleFactor}x (${config.upscalePower}%)`,
      onRemove: onResetUpscale,
    });
  }

  if (config.outputFormat !== "original") {
    const fmtLabel = config.outputFormat.replace("image/", "").toUpperCase();
    pills.push({
      id: "format",
      label: `Format: ${fmtLabel}`,
      onRemove: onResetFormat,
    });
  }

  if (pills.length === 0) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        No edits active, original file will be exported unchanged.
      </p>
    );
  }

  return (
    <div
      aria-label="Active image modifications"
      className="flex flex-wrap items-center gap-1.5"
    >
      {pills.map((pill) => (
        <span
          key={pill.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
        >
          <span>{pill.label}</span>
          <button
            type="button"
            onClick={pill.onRemove}
            aria-label={`Remove ${pill.label}`}
            title={`Reset ${pill.label}`}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-emerald-700 transition-colors hover:bg-emerald-200/80 hover:text-emerald-950 dark:text-emerald-400 dark:hover:bg-emerald-500/25 dark:hover:text-white"
          >
            <X className="h-3 w-3"/>
          </button>
        </span>
      ))}
    </div>
  );
}