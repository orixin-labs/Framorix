import type { Metadata } from "next";
import Link from "next/link";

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
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <header className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <Link className="text-xs font-semibold uppercase tracking-wider text-emerald-700 hover:underline dark:text-emerald-400" href="/">
          ← Back to Framorix
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          Last updated: November 27, 2026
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
            1. Zero Image Uploads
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
            locally without any network request.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. Information We Do Not Collect
          </h2>
          <p>
            Framorix requires no account registration or sign-up. We do not
            collect your name, email address, file names, EXIF contents, or
            copies of your original and edited images. Once you close or
            refresh your browser tab, all temporary local memory references
            (Blob URLs) are cleared immediately.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Open-Source Verification &amp; Infrastructure Logs
          </h2>
          <p>
            Framorix is 100% open-source under the MIT License, allowing anyone
            to inspect the source code on GitHub and verify that no image data
            leaves the browser. The static web application is hosted on Vercel
            and routed through Cloudflare DNS. Framorix uses cookie-free Vercel
            Web Analytics and Speed Insights to measure aggregate page views and
            Core Web Vitals performance without tracking personal identities or
            accessing any image files. Like all standard web infrastructure,
            these providers may temporarily process anonymized connection
            metadata (such as HTTP request headers and aggregate bandwidth
            metrics) strictly to serve the website securely.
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
              className="font-medium text-emerald-700 underline dark:text-emerald-400"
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