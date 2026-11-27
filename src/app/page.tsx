import { ImageStudio } from "@/components/studio/image-studio";
import { HowItWorks } from "@/components/sections/how-it-works";
import { TransparencyNote } from "@/components/sections/transparency-note";
import { FaqSection, FAQ_ITEMS } from "@/components/sections/faq-section";
import { PwaInstallBanner } from "@/components/pwa/pwa-install-banner";
import {
  ShieldCheck,
  EyeOff,
  Sparkles,
  Crop,
  Scaling,
  Code2,
} from "lucide-react";

const FEATURE_CARDS = [
  { label: "AI Label Removal", icon: ShieldCheck, tone: "indigo" },
  { label: "EXIF Scrubbing", icon: EyeOff, tone: "cyan" },
  { label: "AI Upscaling", icon: Sparkles, tone: "indigo" },
  { label: "Precision Crop", icon: Crop, tone: "cyan" },
  { label: "Smart Resize", icon: Scaling, tone: "indigo" },
  { label: "Base64 & Favicons", icon: Code2, tone: "cyan" },
];

const JSON_LD_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Framorix",
      url: "https://framorix.orixinlabs.com",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web, Windows, macOS, Android, iOS",
      browserRequirements: "Requires JavaScript and HTML5 Canvas",
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      description:
        "Free, private image utility by Orixin Labs to remove AI content labels and EXIF/GPS metadata, AI upscale 4x, crop, resize to exact KB, convert to Base64, and generate favicon packages locally in your browser with no server uploads.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: {
        "@type": "Organization",
        name: "Orixin Labs",
        url: "https://orixinlabs.com",
      },
      featureList: [
        "Remove AI content labels and C2PA provenance metadata",
        "Inspect and strip EXIF, GPS, and XMP metadata",
        "Client-side 2x and 4x AI image upscaling with Real-ESRGAN and GFPGAN face enhancement",
        "Precision image cropping, lossless rotation, and flipping",
        "Smart image resizing with Lanczos-3 resampling, target KB size limiter, and PPI print headers",
        "Base64 Data URI, HTML, and CSS code export",
        "Complete multi-size Favicon and Web App Manifest ZIP package generator",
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
        className="mx-auto max-w-6xl px-4 pt-6 pb-6 sm:px-6 sm:pt-9 sm:pb-8"
      >
        <div className="mx-auto mb-5 max-w-5xl text-center sm:mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.15] dark:text-white">
            Remove AI Labels
            <span className="mt-1.5 block text-[#0284C7] dark:text-[#38BDF8]">
              AI Upscale, Crop, Resize
            </span>
          </h1>
          <div className="mt-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14A2EA]/25 bg-[#14A2EA]/[0.07] px-3.5 py-1 text-xs font-medium text-[#0369A1] dark:border-[#38BDF8]/25 dark:bg-[#14A2EA]/[0.12] dark:text-[#38BDF8]">
              100% free forever, no sign-up or watermarks.
            </span>
          </div>
        </div>

        <ImageStudio/>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
          Your photos stay in your browser memory and are never uploaded to any
          server.
        </p>

        <div className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {FEATURE_CARDS.map((card) => (
            <div
              key={card.label}
              className="flex flex-col items-center justify-center text-center rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-3.5 shadow-2xs dark:border-slate-800/80 dark:bg-[#111622]/90"
            >
              <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#14A2EA]/12 text-[#0284C7] dark:bg-[#14A2EA]/20 dark:text-[#38BDF8]">
                <card.icon className="h-4 w-4"/>
              </span>
              <span className="text-xs font-semibold whitespace-nowrap text-slate-800 dark:text-slate-200">
                {card.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <HowItWorks/>
      <TransparencyNote/>
      <PwaInstallBanner/>
      <FaqSection/>
    </>
  );
}