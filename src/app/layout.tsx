import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const SITE_URL = "https://framorix.orixinlabs.com";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0F19" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "Framorix: Remove AI Labels & EXIF Metadata, AI Upscale, Crop, Resize & Favicon Generator Free",
    template: "%s | Framorix by Orixin Labs",
  },
  description:
    "Remove AI content labels and EXIF metadata from photos, upscale images with AI and Portrait Face Enhance, crop and resize to any dimension or KB size, export Base64 code, or generate a complete favicon and web manifest ZIP package. 100% free forever with no sign-up or watermarks.",
  keywords: [
    "remove AI label from photo",
    "remove AI content tag",
    "strip EXIF metadata online free",
    "AI image upscaler free",
    "portrait face enhance online",
    "crop and resize image free",
    "compress image to KB",
    "image to Base64 converter",
    "favicon generator ZIP",
    "convert image to favicon.ico and site.webmanifest",
    "Framorix",
    "Orixin Labs",
  ],
  authors: [{ name: "Orixin Labs", url: "https://orixinlabs.com" }],
  creator: "Orixin Labs",
  publisher: "Orixin Labs",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Framorix",
    title:
      "Framorix: Remove AI Labels & EXIF Metadata, AI Upscale, Crop, Resize & Favicon Generator Free",
    description:
      "Remove AI content labels and EXIF metadata, upscale with AI and Portrait Face Enhance, crop and resize to any KB size, export Base64 code, or build a favicon and web manifest ZIP. 100% free forever, no sign-up or watermarks.",
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Framorix: Remove AI Labels & EXIF Metadata, AI Upscale, Crop, Resize & Favicon Generator Free",
    description:
      "Remove AI content labels and EXIF metadata, upscale with AI and Portrait Face Enhance, crop and resize to any KB size, export Base64 code, or build a favicon and web manifest ZIP. 100% free forever, no sign-up or watermarks.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('framorix-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 antialiased selection:bg-emerald-200 selection:text-emerald-950 dark:bg-[#0B0F19] dark:text-slate-100 dark:selection:bg-emerald-500/30 dark:selection:text-emerald-200">
        <Navbar/>
        <main className="flex-1">{children}</main>
        <Footer/>
        <Analytics/>
        <SpeedInsights/>
      </body>
    </html>
  );
}