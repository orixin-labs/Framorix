const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function resizeHighQuality(
  source: HTMLCanvasElement,
  width: number,
  height: number
): HTMLCanvasElement {
  let current = source;
  let cw = source.width;
  let ch = source.height;

  const drawTo = (src: HTMLCanvasElement, w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Unable to create resize canvas.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };

  while (cw / 2 >= width && ch / 2 >= height) {
    const nw = Math.max(1, Math.round(cw / 2));
    const nh = Math.max(1, Math.round(ch / 2));
    current = drawTo(current, nw, nh);
    cw = nw;
    ch = nh;
  }
  while (cw * 2 < width && ch * 2 < height) {
    const nw = Math.max(1, Math.round(cw * 2));
    const nh = Math.max(1, Math.round(ch * 2));
    current = drawTo(current, nw, nh);
    cw = nw;
    ch = nh;
  }
  if (cw !== width || ch !== height) {
    current = drawTo(current, width, height);
  }
  return current;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error("Failed to encode favicon PNG."));
        return;
      }
      resolve(b);
    }, "image/png");
  });
}

async function buildIco(pngs: Blob[]): Promise<Blob> {
  const count = pngs.length;
  const header = new Uint8Array(6);
  const hv = new DataView(header.buffer);
  hv.setUint16(0, 0, true);
  hv.setUint16(2, 1, true);
  hv.setUint16(4, count, true);

  const entries: Uint8Array[] = [];
  const payloads: Uint8Array[] = [];
  let offset = 6 + count * 16;

  for (let i = 0; i < count; i++) {
    const data = new Uint8Array(await pngs[i].arrayBuffer());
    const entry = new Uint8Array(16);
    const ev = new DataView(entry.buffer);
    ev.setUint8(0, i === 0 ? 16 : i === 1 ? 32 : 48);
    ev.setUint8(1, i === 0 ? 16 : i === 1 ? 32 : 48);
    ev.setUint8(2, 0);
    ev.setUint8(3, 0);
    ev.setUint16(4, 1, true);
    ev.setUint16(6, 32, true);
    ev.setUint32(8, data.length, true);
    ev.setUint32(12, offset, true);
    entries.push(entry);
    payloads.push(data);
    offset += data.length;
  }

  const out = concat([header, ...entries, ...payloads]);
  return new Blob([out.buffer as ArrayBuffer], { type: "image/x-icon" });
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZip(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localChunks.push(local, entry.data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralChunks.push(central);

    offset += local.length + size;
  }

  const centralSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = concat([...localChunks, ...centralChunks, eocd]);
  return new Blob([out.buffer as ArrayBuffer], { type: "application/zip" });
}

export interface FaviconZipPackage {
  zipBlob: Blob;
  htmlSnippet: string;
  fileCount: number;
}

export async function buildFaviconZipPackage(
  sourceCanvas: HTMLCanvasElement,
  siteName?: string
): Promise<FaviconZipPackage> {
  const size = Math.max(sourceCanvas.width, sourceCanvas.height);

  const square = document.createElement("canvas");
  square.width = size;
  square.height = size;
  const sctx = square.getContext("2d");
  if (!sctx) throw new Error("Unable to create square favicon canvas.");
  const dx = (size - sourceCanvas.width) / 2;
  const dy = (size - sourceCanvas.height) / 2;
  sctx.drawImage(sourceCanvas, dx, dy);

  const makePng = async (w: number) =>
    await canvasToPngBlob(resizeHighQuality(square, w, w));

  const png16 = await makePng(16);
  const png32 = await makePng(32);
  const png48 = await makePng(48);
  const png180 = await makePng(180);
  const png192 = await makePng(192);
  const png512 = await makePng(512);

  const ico = await buildIco([png16, png32, png48]);

  const manifest = {
    name: siteName || "Framorix",
    short_name: siteName || "Framorix",
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    theme_color: "#059669",
    background_color: "#ffffff",
    display: "standalone",
  };

  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [
    { name: "favicon.ico", data: new Uint8Array(await ico.arrayBuffer()) },
    { name: "favicon-16x16.png", data: new Uint8Array(await png16.arrayBuffer()) },
    { name: "favicon-32x32.png", data: new Uint8Array(await png32.arrayBuffer()) },
    { name: "apple-touch-icon.png", data: new Uint8Array(await png180.arrayBuffer()) },
    {
      name: "android-chrome-192x192.png",
      data: new Uint8Array(await png192.arrayBuffer()),
    },
    {
      name: "android-chrome-512x512.png",
      data: new Uint8Array(await png512.arrayBuffer()),
    },
    {
      name: "site.webmanifest",
      data: encoder.encode(JSON.stringify(manifest, null, 2)),
    },
  ];

  const zipBlob = buildZip(entries);

  const htmlSnippet = [
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="shortcut icon" href="/favicon.ico">',
    '<link rel="manifest" href="/site.webmanifest">',
  ].join("\n");

  return { zipBlob, htmlSnippet, fileCount: entries.length };
}