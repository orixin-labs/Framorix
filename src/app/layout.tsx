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
      "Framorix — Remove AI Labels & EXIF, AI Upscale, Crop, Resize & Favicons",
    template: "%s | Framorix by Orixin Labs",
  },
  description:
    "Free, private image utility by Orixin Labs. Remove AI labels (C2PA) and EXIF/GPS metadata, AI upscale 4x, crop, resize to exact KB, convert to Base64, and generate favicon packages locally in your browser with no server uploads.",
  keywords: [
    "remove AI labels from image",
    "remove C2PA metadata",
    "strip EXIF metadata online",
    "remove GPS from photo",
    "EXIF viewer and cleaner",
    "free AI image upscaler",
    "upscale image 4x online",
    "crop and resize image online",
    "resize image to KB size",
    "change image PPI DPI",
    "image to Base64 converter",
    "favicon generator",
    "web manifest generator",
    "offline image editor PWA",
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
      <body className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 antialiased selection:bg-sky-200 selection:text-sky-950 dark:bg-[#0B0F19] dark:text-slate-100 dark:selection:bg-sky-500/30 dark:selection:text-sky-200">
        <Navbar/>
        <main className="flex-1">{children}</main>
        <Footer/>
        <Analytics/>
        <SpeedInsights/>
      </body>
    </html>
  );
}