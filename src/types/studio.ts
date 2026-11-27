export type AspectRatioPreset =
  | "free"
  | "original"
  | "1:1"
  | "4:5"
  | "9:16"
  | "16:9"
  | "3:2"
  | "2:3"
  | "4:3"
  | "3:4";

export interface CropRect {
  /** Normalized 0..1 coordinates relative to the transformed image */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransformState {
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
}

export type ScalePreset =
  | "0.25"
  | "0.5"
  | "0.75"
  | "1"
  | "2"
  | "4"
  | "custom";

export type OutputFormat =
  | "original"
  | "jpeg"
  | "png"
  | "webp"
  | "avif"
  | "svg"
  | "base64"
  | "favicon";

export type StudioTab = "clean" | "crop" | "resize" | "upscale";

export type ResamplingMethod =
  | "nearest"
  | "bilinear"
  | "bicubic"
  | "mitchell"
  | "lanczos3";

export type MetadataCategory = "file" | "ai" | "exif" | "gps" | "color";

export interface MetadataFieldEntry {
  id: string;
  category: MetadataCategory;
  label: string;
  value: string;
  strippedOnExport: boolean;
}

export interface DetectedMetadataInfo {
  hasMetadata: boolean;
  tags: string[];
  aiMarkersFound: boolean;
  fields: MetadataFieldEntry[];
}

export interface SourceImageAsset {
  file: File;
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  detectedMetadata: DetectedMetadataInfo;
}

export interface StudioEditConfig {
  stripMetadata: boolean;
  outputFormat: OutputFormat;
  quality: number; // 0.5 to 1.0
  aspectPreset: AspectRatioPreset;
  crop: CropRect;
  transform: TransformState;
  scalePreset: ScalePreset;
  resizeScalePercent: number;
  resamplingMethod: ResamplingMethod;
  customWidth: number;
  customHeight: number;
  lockAspect: boolean;
  crispSharpen: boolean;
  aiDetailEnhance: boolean;
  faceEnhance: boolean;
  ppi: number;
  maxFileSizeKb: number | null;
  upscaleFactor: 1 | 2 | 4;
  upscalePower: number;
  upscaleNonce: number;
}

export interface ProcessedOutput {
  url: string;
  fileName: string;
  mimeType: string;
  originalSizeBytes: number;
  outputSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  usedAiEnhance: boolean;
  base64DataUri?: string;
  faviconHtmlSnippet?: string;
  downloadUrl?: string;
}