import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how Framorix protects your privacy with 100% local browser image processing and zero server uploads.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-16">
      <header className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          Last updated: November 28, 2026
        </p>
      </header>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Overview
          </h2>
          <p>
            Orixin Labs built Framorix (
            <span className="font-mono text-xs">framorix.orixinlabs.com</span>)
            on a straightforward principle: you should never have to hand over
            your personal photos to a remote server just to strip metadata,
            crop, rotate, or upscale them.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. No Uploads to Any Server
          </h2>
          <p>
            Framorix operates entirely inside your web browser using
            client-side JavaScript, the HTML5 Canvas API, and local WebGPU or
            WASM execution for optional AI super-resolution. When you select,
            drop, or paste an image into Framorix, your own device processes the
            file locally. Your photos are never transmitted to, stored on, or
            viewed by Orixin Labs servers. The ONNX neural model weights are
            cached in your browser CacheStorage so they download only once, and
            print density headers (JFIF APP0 for JPG, pHYs for PNG) are written
            locally on your device.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. No Cookies &amp; No Personal Data Collection
          </h2>
          <p>
            Framorix sets no HTTP cookies and uses no advertising trackers or
            browser fingerprinting. We do not collect your name, email address,
            IP address, file names, file sizes, EXIF contents, or copies of your
            original and edited images. The only data stored locally on your own
            device is your Light or Dark theme preference in localStorage, plus
            offline app shell files and ONNX AI model weights in CacheStorage.
            Once you close or refresh your browser tab, all temporary local
            memory references (Blob URLs) are cleared immediately. When you are
            online and export a file, Framorix sends a minimal, cookie-free
            signal that only increments anonymous aggregate feature counters
            (such as total images processed) with zero personal identifiers or
            image data. When used offline, no network request is sent at all.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Open-Source Verification &amp; Infrastructure
          </h2>
          <p>
            Framorix is 100% open-source under the MIT License, allowing anyone
            to inspect the source code on GitHub and verify that no image data
            leaves the browser. The application is hosted on Vercel with
            Cloudflare DNS, uses cookie-free Vercel Web Analytics and Speed
            Insights to measure aggregate page views and Core Web Vitals, and
            stores only anonymous aggregate feature counters in Upstash Redis
            without logging IP addresses or user identities.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Contact Us
          </h2>
          <p>
            If you have questions about how Framorix works or how your privacy
            is protected, contact Orixin Labs at{" "}
            <a
              href="mailto:hello@orixinlabs.com"
              className="font-medium text-sky-700 underline dark:text-sky-400"
            >
              hello@orixinlabs.com
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}