export type StatAction =
  | "ai_label_removed"
  | "exif_cleaned"
  | "ai_upscaled"
  | "cropped"
  | "resized"
  | "dev_exported";

export function recordProcessedStats(actions: StatAction[]): void {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  void fetch("/api/stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actions }),
    keepalive: true,
  }).catch(() => {});

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("framorix:stat-incremented"));
  }
}