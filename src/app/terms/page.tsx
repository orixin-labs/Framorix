import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms of Use and technical scope for Framorix, an open-source browser image utility by Orixin Labs.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsOfUsePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-16">
      <header className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Terms of Use
        </h1>
        <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          Last updated: November 28, 2026
        </p>
      </header>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Agreement to Terms
          </h2>
          <p>
            Welcome to Framorix (
            <span className="font-mono text-xs">framorix.orixinlabs.com</span>),
            a free, open-source utility operated by Orixin Labs. By accessing
            or using this website, you agree to these Terms of Use.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Permitted Use &amp; Ownership
          </h2>
          <p>
            Framorix is provided free of charge for personal and commercial
            image cleanup, metadata removal, cropping, rotation, and upscaling.
            It also exports Base64 code (Data URI, HTML, and CSS) and generates
            complete Favicon and Web App Manifest ZIP packages, and it can be
            installed as an offline PWA. Orixin Labs claims no ownership over the
            files you process, and you retain full copyright and intellectual
            property rights to your images. The underlying software source code
            is licensed under the MIT License.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. User Responsibility
          </h2>
          <p>
            You are solely responsible for the images you process and how you
            publish or distribute them. Stripping metadata or resizing an image
            does not grant copyright ownership over third-party work, nor does
            it exempt you from complying with the terms of service and content
            disclosure policies of social media platforms or publishers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Technical Scope and Limitations
          </h2>
          <p>
            Framorix removes header-based file metadata (including EXIF, GPS,
            XMP, and C2PA Content Credentials) and performs client-side pixel
            transformations. It can also write print density headers (JFIF APP0
            for JPG and pHYs for PNG), export Base64 code, generate Favicon and
            Web App Manifest ZIP packages, cache ONNX neural weights in browser
            CacheStorage, and cache the offline app shell through a Service
            Worker for offline PWA use. Because all processing relies on your
            device hardware and browser memory, output dimensions are capped at
            8192 pixels to prevent browser instability. Framorix does not remove
            imperceptible pixel-embedded steganographic watermarks such as Google
            SynthID. Public aggregate usage counters displayed on the site are
            provided purely for informational transparency and may reflect
            caching delays or exclude offline sessions. The service is available
            at https://framorix.orixinlabs.com.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Disclaimer of Warranties
          </h2>
          <p>
            Framorix is provided on an &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; basis without warranties of any kind, either
            express or implied. Orixin Labs does not warrant that the utility
            will meet every specific platform requirement or run without
            interruption across outdated browsers or hardware-constrained
            devices.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            5. Limitation of Liability
          </h2>
          <p>
            To the fullest extent permitted by law, Orixin Labs shall not be
            liable for any direct, indirect, incidental, or consequential
            damages arising from your use of Framorix, including local browser
            memory limits or content moderation decisions by third-party
            platforms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            6. Updates to These Terms
          </h2>
          <p>
            We may update these Terms of Use as new client-side features are
            added to Framorix. Continued use of the website after updates are
            posted constitutes acceptance of the revised terms.
          </p>
        </section>
      </div>
    </article>
  );
}