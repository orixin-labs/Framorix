import type {
  DetectedMetadataInfo,
  MetadataCategory,
  MetadataFieldEntry,
} from "@/types/studio";

const SCAN_BYTE_LIMIT = 262144; // First 256 KB covers EXIF, XMP, JUMBF/C2PA, and PNG chunks

const AI_SIGNATURE_PATTERNS = [
  "c2pa",
  "jumbf",
  "trainedalgorithmicmedia",
  "digitalSourceType",
  "stablediffusion",
  "midjourney",
  "dall-e",
  "firefly",
  "imagen",
  "comfyui",
  "automatic1111",
  "ai generated",
];

const TYPE_SIZE: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

interface RawEntry {
  tag: number;
  type: number;
  count: number;
  numbers: number[];
  ascii?: string;
}

function asciiAt(view: DataView, start: number, len: number): string {
  let s = "";
  for (let i = 0; i < len && start + i < view.byteLength; i++) {
    s += String.fromCharCode(view.getUint8(start + i));
  }
  return s;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function readEntries(
  view: DataView,
  tiffStart: number,
  ifdRel: number,
  little: boolean
): RawEntry[] {
  const base = tiffStart + ifdRel;
  if (base + 2 > view.byteLength) return [];
  const count = view.getUint16(base, little);
  const entries: RawEntry[] = [];
  let p = base + 2;

  for (let i = 0; i < count; i++) {
    if (p + 12 > view.byteLength) break;
    const tag = view.getUint16(p, little);
    const type = view.getUint16(p + 2, little);
    const countVal = view.getUint32(p + 4, little);
    const size = TYPE_SIZE[type] ?? 1;
    const total = size * countVal;

    let valueStart = p + 8;
    if (total > 4) {
      const rel = view.getUint32(p + 8, little);
      valueStart = tiffStart + rel;
    }

    const numbers: number[] = [];
    let ascii: string | undefined;

    if (type === 2) {
      ascii = asciiAt(view, valueStart, countVal)
        .replace(/\u0000+$/g, "")
        .trim();
    } else {
      for (let j = 0; j < countVal; j++) {
        const q = valueStart + j * size;
        if (q + size > view.byteLength) break;
        switch (type) {
          case 1:
            numbers.push(view.getUint8(q));
            break;
          case 3:
            numbers.push(view.getUint16(q, little));
            break;
          case 4:
            numbers.push(view.getUint32(q, little));
            break;
          case 9:
            numbers.push(view.getInt32(q, little));
            break;
          case 5: {
            const n = view.getUint32(q, little);
            const d = view.getUint32(q + 4, little);
            numbers.push(d ? n / d : 0);
            break;
          }
          case 10: {
            const n = view.getInt32(q, little);
            const d = view.getInt32(q + 4, little);
            numbers.push(d ? n / d : 0);
            break;
          }
          default:
            numbers.push(0);
        }
      }
    }

    entries.push({ tag, type, count: countVal, numbers, ascii });
    p += 12;
  }

  return entries;
}

function findEntry(entries: RawEntry[], tag: number): RawEntry | undefined {
  return entries.find((e) => e.tag === tag);
}

function formatExposure(value: number): string {
  if (!value || value <= 0) return "Unknown";
  if (value < 1) return `1/${Math.round(1 / value)}s`;
  return `${value.toFixed(1)}s`;
}

function formatGpsDecimal(
  ref: string,
  parts: number[]
): string {
  if (parts.length < 3 || parts.some((p) => !Number.isFinite(p))) return "";
  const deg = parts[0];
  const min = parts[1];
  const sec = parts[2];
  let decimal = deg + min / 60 + sec / 3600;
  if (ref.toUpperCase() === "S" || ref.toUpperCase() === "W") {
    decimal = -decimal;
  }
  return `${decimal.toFixed(6)}° (${ref})`;
}

function parseDimensions(
  view: DataView,
  mime: string
): { width: number; height: number } {
  try {
    if (mime === "image/png") {
      return {
        width: view.getUint32(16, false),
        height: view.getUint32(20, false),
      };
    }
    if (mime === "image/jpeg") {
      let o = 2;
      while (o + 9 < view.byteLength) {
        if (view.getUint8(o) !== 0xff) {
          o++;
          continue;
        }
        const marker = view.getUint8(o + 1);
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return {
            height: view.getUint16(o + 5, false),
            width: view.getUint16(o + 7, false),
          };
        }
        if (marker === 0xda || marker === 0xd9) break;
        const len = view.getUint16(o + 2, false);
        o += 2 + len;
      }
    }
  } catch {
    // ignore
  }
  return { width: 0, height: 0 };
}

function parsePpi(view: DataView, mime: string): number | undefined {
  try {
    if (mime === "image/png") {
      let o = 8;
      while (o + 8 < view.byteLength) {
        const len = view.getUint32(o, false);
        const type = asciiAt(view, o + 4, 4);
        if (type === "pHYs") {
          const ppuX = view.getUint32(o + 8, false);
          const unit = view.getUint8(o + 16);
          if (unit === 1 && ppuX > 0) return Math.round(ppuX * 0.0254);
          return undefined;
        }
        o += 12 + len;
      }
    }
    if (mime === "image/jpeg") {
      let o = 2;
      while (o + 4 < view.byteLength) {
        if (view.getUint8(o) !== 0xff) break;
        const marker = view.getUint8(o + 1);
        if (marker === 0xda || marker === 0xd9) break;
        const len = view.getUint16(o + 2, false);
        if (
          marker === 0xe0 &&
          asciiAt(view, o + 4, 4) === "JFIF"
        ) {
          const units = view.getUint8(o + 11);
          const density = view.getUint16(o + 12, false);
          if (units === 1 && density > 0) return density;
          if (units === 2 && density > 0) return Math.round(density * 2.54);
          return undefined;
        }
        o += 2 + len;
      }
    }
  } catch {
    // ignore
  }
  return undefined;
}

function hasIccProfile(rawHeader: string, mime: string): boolean {
  if (mime === "image/png") return rawHeader.includes("iCCP");
  if (mime === "image/jpeg") return rawHeader.includes("ICC_PROFILE");
  return false;
}

/**
 * Inspects image binary headers locally to identify EXIF, XMP, GPS, and C2PA AI tags
 * before stripping them via canvas re-encoding. Populates a full field list for the
 * metadata inspector UI in addition to the summary booleans.
 */
export async function inspectImageMetadata(
  file: File
): Promise<DetectedMetadataInfo> {
  try {
    const slice = file.slice(0, Math.min(file.size, SCAN_BYTE_LIMIT));
    const buffer = await slice.arrayBuffer();
    const view = new DataView(buffer);
    const decoder = new TextDecoder("latin1");
    const rawHeader = decoder.decode(buffer);
    const lowerHeader = rawHeader.toLowerCase();
    const mime = file.type || "application/octet-stream";

    const fields: MetadataFieldEntry[] = [];
    const tags = new Set<string>();
    let aiMarkersFound = false;

    const pushField = (
      category: MetadataCategory,
      label: string,
      value: string,
      strippedOnExport: boolean
    ) => {
      fields.push({
        id: `${category}-${fields.length}`,
        category,
        label,
        value,
        strippedOnExport,
      });
    };

    // ---- File & Color fields (never stripped) ----
    const { width, height } = parseDimensions(view, mime);
    pushField("file", "File Name", file.name, false);
    pushField("file", "MIME Type", mime, false);
    pushField("file", "File Size", formatBytes(file.size), false);
    pushField(
      "file",
      "Pixel Dimensions",
      width && height ? `${width} × ${height} px` : "Unknown",
      false
    );
    if (width && height) {
      pushField(
        "file",
        "Megapixels",
        `${((width * height) / 1_000_000).toFixed(2)} MP`,
        false
      );
      const divisor = gcd(width, height);
      pushField(
        "file",
        "Aspect Ratio",
        `${width / divisor}:${height / divisor}`,
        false
      );
    }
    const ppi = parsePpi(view, mime);
    if (ppi) {
      pushField("color", "Detected PPI / DPI", `${ppi} PPI`, false);
    }
    const icc = hasIccProfile(rawHeader, mime);
    pushField(
      "color",
      "Color Space",
      icc ? "Embedded ICC Profile" : "Standard sRGB",
      false
    );

    // ---- EXIF (TIFF/IFD) fields ----
    try {
      let tiffStart = -1;
      if (mime === "image/jpeg") {
        let o = 2;
        while (o + 4 < view.byteLength) {
          if (view.getUint8(o) !== 0xff) break;
          const marker = view.getUint8(o + 1);
          if (marker === 0xda || marker === 0xd9) break;
          const len = view.getUint16(o + 2, false);
          if (marker === 0xe1 && asciiAt(view, o + 4, 4) === "Exif") {
            tiffStart = o + 10; // skip "Exif\0\0"
            break;
          }
          o += 2 + len;
        }
      } else if (mime === "image/png") {
        let o = 8;
        while (o + 8 < view.byteLength) {
          const len = view.getUint32(o, false);
          const type = asciiAt(view, o + 4, 4);
          if (type === "eXIf") {
            tiffStart = o + 8;
            break;
          }
          o += 12 + len;
        }
      }

      if (tiffStart >= 0 && tiffStart + 8 < view.byteLength) {
        const byteOrder = asciiAt(view, tiffStart, 2);
        const little = byteOrder === "II";
        const magic = view.getUint16(tiffStart + 2, little);
        if (magic === 42) {
          const ifd0Rel = view.getUint32(tiffStart + 4, little);
          const ifd0 = readEntries(view, tiffStart, ifd0Rel, little);

          const make = findEntry(ifd0, 0x010f);
          if (make?.ascii) pushField("exif", "Make", make.ascii, true);
          const model = findEntry(ifd0, 0x0110);
          if (model?.ascii) pushField("exif", "Model", model.ascii, true);
          const software = findEntry(ifd0, 0x0131);
          if (software?.ascii)
            pushField("exif", "Software", software.ascii, true);
          const artist = findEntry(ifd0, 0x013b);
          if (artist?.ascii) pushField("exif", "Artist", artist.ascii, true);
          const copyright = findEntry(ifd0, 0x8298);
          if (copyright?.ascii)
            pushField("exif", "Copyright", copyright.ascii, true);
          const desc = findEntry(ifd0, 0x010e);
          if (desc?.ascii)
            pushField("exif", "ImageDescription", desc.ascii, true);
          const orientation = findEntry(ifd0, 0x0112);
          if (orientation && orientation.numbers[0] !== undefined) {
            pushField(
              "exif",
              "Orientation",
              String(orientation.numbers[0]),
              true
            );
          }
          const dateTime = findEntry(ifd0, 0x0132);
          if (dateTime?.ascii)
            pushField("exif", "DateTime", dateTime.ascii, true);

          const exifPointer = findEntry(ifd0, 0x8769);
          if (exifPointer && exifPointer.numbers[0] !== undefined) {
            const exif = readEntries(
              view,
              tiffStart,
              exifPointer.numbers[0],
              little
            );
            const exposure = findEntry(exif, 0x829a);
            if (exposure && exposure.numbers[0] !== undefined) {
              pushField(
                "exif",
                "ExposureTime",
                formatExposure(exposure.numbers[0]),
                true
              );
            }
            const fnumber = findEntry(exif, 0x829d);
            if (fnumber && fnumber.numbers[0] !== undefined) {
              pushField(
                "exif",
                "FNumber",
                `f/${fnumber.numbers[0].toFixed(1)}`,
                true
              );
            }
            const iso = findEntry(exif, 0x8827);
            if (iso && iso.numbers[0] !== undefined) {
              pushField("exif", "ISO", String(iso.numbers[0]), true);
            }
            const focal = findEntry(exif, 0x920a);
            if (focal && focal.numbers[0] !== undefined) {
              pushField(
                "exif",
                "FocalLength",
                `${focal.numbers[0].toFixed(0)}mm`,
                true
              );
            }
            const flash = findEntry(exif, 0x9209);
            if (flash && flash.numbers[0] !== undefined) {
              pushField("exif", "Flash", String(flash.numbers[0]), true);
            }
            const wb = findEntry(exif, 0xa403);
            if (wb && wb.numbers[0] !== undefined) {
              pushField("exif", "WhiteBalance", String(wb.numbers[0]), true);
            }
            const lens = findEntry(exif, 0xa434);
            if (lens?.ascii)
              pushField("exif", "LensModel", lens.ascii, true);
            const dateTimeOriginal = findEntry(exif, 0x9003);
            if (dateTimeOriginal?.ascii) {
              pushField(
                "exif",
                "DateTimeOriginal",
                dateTimeOriginal.ascii,
                true
              );
            }
            const userComment = findEntry(exif, 0x9286);
            if (userComment) {
              const comment = userComment.ascii?.trim() ?? "";
              if (comment) {
                pushField("exif", "UserComment", comment, true);
              }
            }
          }

          const gpsPointer = findEntry(ifd0, 0x8825);
          if (gpsPointer && gpsPointer.numbers[0] !== undefined) {
            const gps = readEntries(
              view,
              tiffStart,
              gpsPointer.numbers[0],
              little
            );
            const latRef = findEntry(gps, 0x0001);
            const lat = findEntry(gps, 0x0002);
            if (lat && lat.numbers.length >= 3) {
              const value = formatGpsDecimal(
                latRef?.ascii ?? "N",
                lat.numbers
              );
              if (value) {
                pushField("gps", "GPS Latitude", value, true);
                tags.add("GPS Location");
              }
            }
            const lonRef = findEntry(gps, 0x0003);
            const lon = findEntry(gps, 0x0004);
            if (lon && lon.numbers.length >= 3) {
              const value = formatGpsDecimal(
                lonRef?.ascii ?? "E",
                lon.numbers
              );
              if (value) {
                pushField("gps", "GPS Longitude", value, true);
                tags.add("GPS Location");
              }
            }
            const altitude = findEntry(gps, 0x0006);
            if (altitude && altitude.numbers[0] !== undefined) {
              pushField(
                "gps",
                "GPS Altitude",
                `${altitude.numbers[0].toFixed(1)} m`,
                true
              );
              tags.add("GPS Location");
            }
          }

          if (ifd0.length > 0) tags.add("EXIF");
        }
      }
    } catch {
      // ignore malformed EXIF
    }

    // ---- AI / C2PA fields ----
    if (
      lowerHeader.includes("c2pa") ||
      lowerHeader.includes("jumbf") ||
      lowerHeader.includes("contentcredentials") ||
      rawHeader.includes("APP11")
    ) {
      aiMarkersFound = true;
      tags.add("C2PA Credentials");
      pushField("ai", "C2PA / JUMBF", "Content Credentials present", true);
    }

    const sourceTypeMatch = rawHeader.match(
      /iptcExt:DigitalSourceType[^>]*>([^<]+)</i
    );
    if (sourceTypeMatch) {
      aiMarkersFound = true;
      tags.add("XMP");
      pushField(
        "ai",
        "DigitalSourceType",
        sourceTypeMatch[1].trim(),
        true
      );
    }

    const creatorToolMatch = rawHeader.match(
      /(?:xmp:CreatorTool|CreatorTool)[^>]*>([^<]+)</i
    );
    if (creatorToolMatch) {
      pushField("ai", "Creator Tool", creatorToolMatch[1].trim(), true);
    }

    const generatorLabels: { pattern: string; label: string }[] = [
      { pattern: "midjourney", label: "Midjourney" },
      { pattern: "dall-e", label: "DALL-E" },
      { pattern: "firefly", label: "Adobe Firefly" },
      { pattern: "stablediffusion", label: "Stable Diffusion" },
      { pattern: "comfyui", label: "ComfyUI" },
      { pattern: "imagen", label: "Imagen" },
      { pattern: "flux", label: "FLUX" },
    ];
    for (const gen of generatorLabels) {
      if (lowerHeader.includes(gen.pattern)) {
        aiMarkersFound = true;
        tags.add("AI Generation Tag");
        pushField("ai", "AI Generator", gen.label, true);
      }
    }

    if (mime === "image/png") {
      const textMatch = rawHeader.match(/tEXt([\x20-\x7e]{1,40})\u0000/);
      if (textMatch || rawHeader.includes("iTXt") || rawHeader.includes("zTXt")) {
        tags.add("PNG Text Chunks");
        pushField(
          "ai",
          "PNG Text Chunk",
          textMatch ? textMatch[1].trim() : "Embedded text metadata",
          true
        );
      }
    }

    if (mime === "image/svg+xml" && lowerHeader.includes("<metadata")) {
      tags.add("SVG Metadata");
      pushField("ai", "SVG Metadata", "<metadata> block present", true);
    }

    const strippedCount = fields.filter((f) => f.strippedOnExport).length;
    const hasMetadata = strippedCount > 0 || tags.size > 0;

    return {
      hasMetadata,
      tags: Array.from(tags),
      aiMarkersFound,
      fields,
    };
  } catch {
    return {
      hasMetadata: false,
      tags: [],
      aiMarkersFound: false,
      fields: [],
    };
  }
}

/**
 * Strips <metadata>, XML comments, and generator attributes from raw SVG markup
 * when exporting an unrasterized SVG file.
 */
export function sanitizeSvgMarkup(svgContent: string): string {
  return svgContent
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+(data-ai|inkscape:[a-z-]+|sodipodi:[a-z-]+)="[^"]*"/gi, "")
    .trim();
}