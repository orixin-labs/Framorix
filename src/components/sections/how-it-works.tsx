import { UploadCloud, Sliders, Download } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Load Into Local Memory",
    description:
      "Drop or paste any JPG, PNG, WebP, AVIF, or SVG file up to 50 MB. Your browser reads the file directly inside your device memory and never uploads it to a server.",
    icon: <UploadCloud className="h-5 w-5 text-emerald-700 dark:text-emerald-400"/>,
  },
  {
    step: "02",
    title: "Clean, Crop, Resize, and Upscale",
    description:
      "Strip EXIF, GPS, XMP, and C2PA AI labels, crop to a preset ratio or exact pixels, rotate or flip losslessly, resize with five resampling options up to Lanczos-3, and upscale with AI Detail Enhance and Portrait Face Enhance.",
    icon: <Sliders className="h-5 w-5 text-emerald-700 dark:text-emerald-400"/>,
  },
  {
    step: "03",
    title: "Export and Clear Session",
    description:
      "Export as Original, JPG, PNG, WebP, AVIF, SVG, or copyable Base64 code, or turn any image into a complete multi-size favicon and web manifest ZIP package. Close or refresh the tab and every temporary file reference disappears immediately from memory.",
    icon: <Download className="h-5 w-5 text-emerald-700 dark:text-emerald-400"/>,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2
          id="how-it-works-heading"
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          Built for speed, precision, and zero server uploads
        </h2>
        <p className="mt-3 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          Use one tool or combine metadata cleaning, cropping, resizing, and AI
          upscaling in a single pass.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {STEPS.map((item) => (
          <div
            key={item.step}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111622]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
                {item.icon}
              </div>
              <span className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500">
                STEP {item.step}
              </span>
            </div>
            <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">
              {item.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}