import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ACTIONS = [
  "ai_label_removed",
  "exif_cleaned",
  "ai_upscaled",
  "cropped",
  "resized",
  "dev_exported",
] as const;

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
};

export async function GET() {
  try {
    const data = redis ? await redis.hgetall("framorix:stats") : null;
    return NextResponse.json(
      {
        totalProcessed: Number(data?.total_processed ?? 0),
        breakdown: {
          aiLabelRemoved: Number(data?.ai_label_removed ?? 0),
          exifCleaned: Number(data?.exif_cleaned ?? 0),
          aiUpscaled: Number(data?.ai_upscaled ?? 0),
          cropped: Number(data?.cropped ?? 0),
          resized: Number(data?.resized ?? 0),
          devExported: Number(data?.dev_exported ?? 0),
        },
      },
      { headers: CACHE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        totalProcessed: 0,
        breakdown: {
          aiLabelRemoved: 0,
          exifCleaned: 0,
          aiUpscaled: 0,
          cropped: 0,
          resized: 0,
          devExported: 0,
        },
      },
      { headers: CACHE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      actions?: unknown;
    };
    const actions = Array.isArray(body.actions) ? body.actions : [];
    const valid = Array.from(
      new Set(
        actions.filter((a): a is (typeof ALLOWED_ACTIONS)[number] =>
          (ALLOWED_ACTIONS as readonly string[]).includes(String(a))
        )
      )
    );

    if (redis && valid.length > 0) {
      const pipeline = redis.pipeline();
      pipeline.hincrby("framorix:stats", "total_processed", 1);
      for (const action of valid) {
        pipeline.hincrby("framorix:stats", action, 1);
      }
      await pipeline.exec().catch(() => {});
    }
  } catch {
    // never disrupt client UX
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}