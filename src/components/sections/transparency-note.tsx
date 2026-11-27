import { Info } from "lucide-react";

export function TransparencyNote() {
  return (
    <section
      aria-labelledby="transparency-heading"
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#111622]">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Info className="h-5 w-5"/>
          </div>
          <div className="space-y-2">
            <h2
              id="transparency-heading"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              What gets removed, and what stays
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Framorix removes file-level metadata headers, including camera EXIF
              records, GPS coordinates, XMP tags, and C2PA Content Credentials
              that trigger automated AI labels on social platforms. A full binary
              inspector shows every detected field before you export. Pixel level
              watermarks such as Google SynthID are woven directly into visual
              pixel values rather than file headers, so they remain intact after
              metadata removal. Resizing supports five selectable resampling
              methods up to Lanczos-3, and upscaling runs AI Detail Enhance and
              Portrait Face Enhance locally inside your browser.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}