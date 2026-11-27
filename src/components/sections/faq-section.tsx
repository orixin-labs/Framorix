export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does Framorix remove AI labels and EXIF metadata?",
    answer:
      "When you load a photo, your browser decodes the visual pixels onto a clean HTML5 canvas and exports a brand new image file. All non visual file headers, including EXIF camera details, GPS location tags, XMP blocks, and C2PA AI generation credentials, are discarded. A full binary metadata inspector lists every detected field so you can verify exactly what was found and what will be stripped on export.",
  },
  {
    question: "Are my photos ever uploaded to a server?",
    answer:
      "No. Every action, including metadata stripping, cropping, resizing, rotation, flipping, and AI super resolution, runs locally inside your browser memory. Your files never leave your device, and Framorix is 100% open source on GitHub so anyone can verify the code.",
  },
  {
    question:
      "What is the difference between Lanczos-3, Bicubic, and the other Resize algorithms?",
    answer:
      "Framorix offers five resampling kernels ordered from fastest to highest quality. Nearest Neighbor is pixel exact and fastest. Bilinear is fast and smooth. Bicubic is balanced. Mitchell-Netravali is smooth and avoids halo or ringing artifacts. Lanczos-3 is the default and produces maximum edge crispness and micro detail fidelity for both downscaling and upscaling. When downscaling, the filter support radius scales proportionally so images stay free of moire and jagged lines.",
  },
  {
    question:
      "How do AI Detail Enhance (Real-ESRGAN) and Portrait Face Enhance (GFPGAN) work without looking plastic?",
    answer:
      "AI Detail Enhance runs a Real-ESRGAN 4x neural super resolution pass through WebGPU or WASM. An adjustable Power Level blends the neural reconstruction with a crisp bicubic base that preserves natural grain, so skin pores and fabric texture are not over smoothed. Portrait Face Enhance adds a dedicated GFPGAN v1.4 facial restoration pass, blended at a capped strength so eyes, eyebrows, and hair stay natural rather than airbrushed. The model weights download once and are cached in browser storage for instant reuse.",
  },
  {
    question:
      "How does the Max File Size (KB) limiter keep my image under a specific size?",
    answer:
      "Set a target in KB with the slider or the numeric input. Framorix first encodes at your chosen quality, then runs a binary search on quality for JPG, WebP, and AVIF to find the highest quality that fits. If the file is still too large, or the format is lossless PNG, it progressively scales the image down in 0.85x steps until the target is met, with a 32px safety floor.",
  },
  {
    question: "Does changing Print Resolution (PPI) affect image quality or file size?",
    answer:
      "No. Print Resolution writes physical density headers only, using JFIF APP0 for JPG and the pHYs chunk for PNG. It tells printers the exact inch and millimeter dimensions without changing the pixel count, so quality and file size stay the same. The live print size readout updates instantly as you change PPI from 72 to 1200.",
  },
  {
    question:
      "Which export formats are supported, and how does Base64 code export work?",
    answer:
      "Framorix exports Original, JPG, PNG, WebP, AVIF, SVG, and Base64. AVIF falls back to WebP if your browser cannot encode it. SVG wraps the clean image in a scalable vector container. Base64 generates a high quality Data URI and a downloadable text file, and the Clean panel lets you copy the code as a Data URI, an HTML img tag, or a CSS url() value.",
  },
  {
    question:
      "Can Framorix remove invisible pixel watermarks like Google SynthID?",
    answer:
      "No. Framorix removes header based metadata such as EXIF, GPS, XMP, and C2PA Content Credentials. Imperceptible pixel embedded watermarks like Google SynthID are encoded directly into the visual pixel values, not the file headers, so they survive metadata removal and re-encoding.",
  },
  {
    question:
      "How do I generate a complete favicon and web app manifest package?",
    answer:
      "Choose Favicon in the Output Format grid and click Export. Framorix builds a ZIP containing a multi resolution favicon.ico with 16x16, 32x32, and 48x48 images, a 16x16 PNG, a 32x32 PNG, a 180x180 Apple Touch Icon, 192x192 and 512x512 Android and PWA icons, and a site.webmanifest. The Clean panel also shows copy ready HTML head tags for the manifest and icons.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="text-center">
        <h2
          id="faq-heading"
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          Frequently Asked Questions
        </h2>
        <p className="mt-2.5 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          Everything you need to know about metadata removal, resampling, AI
          upscaling, and local browser processing.
        </p>
      </div>

      <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111622]">
        {FAQ_ITEMS.map((item) => (
          <details key={item.question} className="group p-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-semibold text-slate-900 dark:text-white">
              <span>{item.question}</span>
              <span className="font-mono text-lg text-slate-400 transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}