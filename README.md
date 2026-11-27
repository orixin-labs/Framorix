# Framorix

**Remove AI Labels & EXIF Metadata. AI Upscale, Crop, Resize & Generate Favicons Offline.**

Framorix is a free, open-source utility by **Orixin Labs**. Every operation runs locally inside your device memory using client-side JavaScript, HTML5 Canvas, and WebGPU/WASM neural networks. Your photos are never uploaded to any server.

- **Live App:** [https://framorix.orixinlabs.com](https://framorix.orixinlabs.com)
- **Repository:** [https://github.com/orixin-labs/framorix](https://github.com/orixin-labs/framorix)
- **Orixin Labs:** [https://orixinlabs.com](https://orixinlabs.com)

## Overview

Framorix combines six essential image workflows into a single fast, installable Progressive Web App (PWA) with no accounts, no sign-ups, no cookies, and no watermarks:

1. **AI Label Removal:** Strips C2PA Content Credentials and generative AI provenance tags (Midjourney, DALL-E, Adobe Firefly, Stable Diffusion, ComfyUI, Google Imagen, FLUX).
2. **EXIF Scrubbing:** Removes hidden EXIF camera specs, GPS coordinates, timestamps, and XMP headers while inspecting all embedded metadata fields.
3. **AI Upscaling:** Upscales images 2x or 4x locally using tiled Real-ESRGAN 4x neural models with adjustable Power Level and optional GFPGAN v1.4 Portrait Face Enhancement.
4. **Precision Crop:** Crops to 10 aspect ratio presets or exact custom pixel dimensions, with lossless 90-degree rotation and horizontal/vertical flipping.
5. **Smart Resize:** Scales from 10% to 400% with 5 resampling kernels (Lanczos-3, Mitchell-Netravali, Bicubic, Bilinear, Nearest Neighbor), automatic target KB file-size compression, and physical print PPI header patching.
6. **Base64 & Favicons:** Exports copy-ready Base64 snippets (Data URI, HTML `<img>`, CSS `url()`) or generates a complete multi-size Favicon and Web App Manifest ZIP package.

## Key Features

### Privacy-First Local Architecture
- **No Server Uploads:** Files stay strictly inside your browser memory (`Blob` URLs) and are cleared when you close or refresh the tab.
- **No Cookies or Tracking:** Zero HTTP cookies, ad trackers, or device fingerprinting.
- **Offline-Ready PWA:** Installable on Android, iOS, Windows, and macOS via Service Worker caching. ONNX neural model weights cache locally in `CacheStorage` after first download so AI upscaling works offline.

### Metadata Inspector & Cleaner
- Parses and displays raw binary EXIF, GPS, XMP, ICC, and C2PA metadata categories with instant search and copyable JSON export.
- One-toggle cleanup strips all identifying and AI provenance headers on export.

### Studio Workflow & Sharing
- **Hold to Compare:** Instant before-and-after canvas preview.
- **Quick Mobile Share & Desktop Copy:** Native Web Share API integration on mobile devices and one-click clipboard image copy on desktop.
- **Mobile Gesture Guard:** Edge back-gestures cleanly dismiss open modals or drawers without accidentally exiting the app.
- **Light & Dark Studio Themes:** Built with Framorix Brand Cyan and AI Indigo-Purple accents.

### Export Formats
- **Raster:** Original, JPG, PNG, WebP, and AVIF (with automatic WebP fallback where browser AVIF encoding is unavailable).
- **Vector:** Embedded SVG wrapper export.
- **Developer Packages:**
  - **Base64:** Data URI, `<img src="..." />`, and CSS `background-image: url(...)` snippets.
  - **Favicon ZIP:** Multi-resolution `favicon.ico` (16x16, 32x32, 48x48), `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` (180x180), `android-chrome-192x192.png`, `android-chrome-512x512.png`, `site.webmanifest`, and copy-ready HTML `<head>` tags.

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 & CSS Modules
- **AI Inference:** ONNX Runtime Web (WebGPU with WASM fallback)
- **Image & Binary Engine:** HTML5 Canvas API, custom EXIF/JFIF/pHYs binary header parser & writer
- **PWA:** Custom Service Worker (`public/sw.js`) & Web App Manifest (`src/app/manifest.ts`)

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Production Build

```bash
npm run typecheck
npm run build
npm run start
```

## License

MIT License. Copyright (c) 2026 Orixin Labs. See LICENSE for details.