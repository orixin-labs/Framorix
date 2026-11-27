import { ImageStudio } from "@/components/studio/image-studio";
import { HowItWorks } from "@/components/sections/how-it-works";
import { TransparencyNote } from "@/components/sections/transparency-note";
import { FaqSection, FAQ_ITEMS } from "@/components/sections/faq-section";

const JSON_LD_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Framorix",
      url: "https://framorix.orixinlabs.com",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (Web Browser)",
      browserRequirements: "Requires JavaScript and HTML5 Canvas",
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      description:
        "Free browser tool to remove AI content labels and EXIF metadata from photos, upscale images with AI and Portrait Face Enhance, crop and resize to any dimension or KB size, export Base64 code, and generate a complete favicon and web manifest ZIP package. 100% free forever with no sign-up or watermarks.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      creator: {
        "@type": "Organization",
        name: "Orixin Labs",
        url: "https://orixinlabs.com",
      },
      featureList: [
        "Remove AI content labels, EXIF, GPS, XMP, and C2PA metadata from photos",
        "AI image upscaling with adjustable power and Portrait Face Enhance",
        "Crop to any ratio or exact pixels and resize with a target KB file size limit and print PPI",
        "Export images as Base64 code (Data URI, HTML, and CSS)",
        "Convert any image or logo into a complete favicon and web app manifest ZIP package",
        "100% free forever, no sign-up, no watermarks, and 100% local browser processing",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_SCHEMA) }}
      />

      {/* Hero & Interactive Studio */}
      <section
        id="tool"
        className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16"
      >
        <div className="mx-auto mb-10 max-w-5xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.15] dark:text-white">
            Remove AI Labels &amp; EXIF Metadata.
            <span className="mt-1.5 block text-emerald-700 dark:text-emerald-400">
              AI Upscale, Crop, Resize &amp; More.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
            Remove AI content labels and EXIF metadata, upscale photos with AI
            and Portrait Face Enhance, crop and resize to any dimension or KB
            size, export Base64 code, or generate a complete favicon and web
            manifest ZIP.
          </p>
          <div className="mt-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-500/[0.06] px-3.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/[0.08] dark:text-emerald-300">
              100% free forever, no sign-up or watermarks.
            </span>
          </div>
        </div>

        <ImageStudio/>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
          Your photos stay in your browser memory and are never uploaded to any
          server.
        </p>
      </section>

      <HowItWorks/>
      <TransparencyNote/>
      <FaqSection/>
    </>
  );
}