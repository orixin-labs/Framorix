# Framorix

**Remove AI Labels & EXIF Metadata. Crop, Resize & Upscale for Free.**

Framorix is a free, open source, browser based image utility built by **Orixin Labs**. All image processing runs locally inside your browser. Your photos are never uploaded to any server.

**Live app:** https://framorix.orixinlabs.com
**Repository:** https://github.com/orixin-labs/framorix
**Orixin Labs:** https://orixinlabs.com

## Overview

Framorix strips hidden metadata and AI provenance labels, crops and rotates images losslessly, resizes with professional resampling kernels, patches print density headers, and upscales with client side neural networks. It is a single page app with no accounts, no sign up, and no watermarks.

## Features

### Metadata Inspector and Cleaner
- Detects and strips EXIF, GPS, XMP, and C2PA Content Credentials.
- Full binary metadata inspector with category filters, search, and copyable JSON.
- Detects AI generator signatures such as Midjourney, DALL-E, Firefly, Stable Diffusion, ComfyUI, Imagen, and FLUX.

### Crop and Orientation Transform
- 10 aspect presets: Free, Original, 1:1, 4:5, 9:16, 16:9, 3:2, 2:3, 4:3, and 3:4.
- Custom crop to exact pixel dimensions.
- Lossless 90 degree rotation and horizontal or vertical flipping.

### Precision Resize
- Scale from 10% to 400% with a live slider or exact pixel dimensions and aspect lock.
- Five selectable resampling kernels ordered from fastest to best quality:
  - Nearest Neighbor (fastest)
  - Bilinear (fast)
  - Bicubic (balanced)
  - Mitchell-Netravali (smooth)
  - Lanczos-3 (best, default)
- Smart target file size limiter that tunes quality and scales down until the file fits your KB target.

### Print PPI Header Patching
- Writes physical print density into JFIF APP0 for JPG and the pHYs chunk for PNG.
- Live print size readout in inches and millimeters for 72 to 1200 PPI.

### AI Upscaling
- Real-ESRGAN 4x neural super resolution running on WebGPU with WASM fallback.
- Adjustable Power Level blends neural detail with natural grain to avoid a waxy or plastic look.
- Optional GFPGAN v1.4 portrait face enhancement for crisp eyes, eyebrows, and hair.

### Export Modes
- Original, JPG, PNG, WebP, AVIF, SVG, Base64, and Favicon.
- AVIF falls back to WebP when the browser cannot encode it.
- Base64 produces copyable Data URI, HTML img, and CSS url() snippets.
- Favicon produces a ZIP package with a multi size favicon.ico (16, 32, 48), 16x16 and 32x32 PNGs, a 180x180 Apple Touch Icon, 192x192 and 512x512 Android and PWA icons, and a site.webmanifest, plus copy ready HTML head tags.

## Privacy and Security Architecture

- Zero server uploads. Every operation runs in browser memory.
- ONNX neural weights are cached in CacheStorage so they download once and work offline afterward.
- Temporary Blob URLs are cleared when you close or refresh the tab.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4 and CSS Modules
- ONNX Runtime Web (WebGPU and WASM)
- Motion Brew and GSAP for animation
- HTML5 Canvas API for pixel processing

## Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js in your browser.

## Production Build

```bash
npm run typecheck
npm run build
npm run start
```

## License

MIT License. Copyright (c) 2026 Orixin Labs. See LICENSE for details.