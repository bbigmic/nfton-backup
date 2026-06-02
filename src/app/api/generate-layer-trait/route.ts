import { NextResponse } from "next/server";
import { generateTraitWithGemini } from "@/lib/ai/generateTraitGemini";
import { generateTraitWithOpenAI } from "@/lib/ai/generateTraitOpenAI";
import { getImageAiProvider } from "@/lib/ai/provider";
import type { GenerateTraitRequest, ReferenceImage } from "@/lib/ai/types";

const MAX_BODY_BYTES = 8_000_000;
const MAX_REFERENCE_IMAGES = 4;

function parseReferenceImages(raw: unknown): ReferenceImage[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .slice(0, MAX_REFERENCE_IMAGES)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as { mimeType?: unknown; data?: unknown };
      const mimeType =
        typeof record.mimeType === "string" && record.mimeType.trim()
          ? record.mimeType.trim()
          : "image/png";
      const data =
        typeof record.data === "string" && record.data.trim()
          ? record.data.trim()
          : "";
      if (!data) return null;
      return { mimeType, data };
    })
    .filter((item): item is ReferenceImage => item !== null);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "body_too_large" },
      { status: 400 }
    );
  }

  let body: {
    layerName?: string;
    canvasWidth?: number;
    canvasHeight?: number;
    isBackgroundLayer?: boolean;
    existingNames?: unknown;
    referenceImages?: unknown;
  };

  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const layerName =
    typeof body.layerName === "string" ? body.layerName.trim() : "";
  const canvasWidth = Number(body.canvasWidth);
  const canvasHeight = Number(body.canvasHeight);

  if (!layerName) {
    return NextResponse.json(
      { ok: false, error: "layer_name_required" },
      { status: 400 }
    );
  }

  if (
    !Number.isFinite(canvasWidth) ||
    !Number.isFinite(canvasHeight) ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    return NextResponse.json(
      { ok: false, error: "invalid_canvas_size" },
      { status: 400 }
    );
  }

  const referenceImages = parseReferenceImages(body.referenceImages);
  if (referenceImages.length === 0) {
    return NextResponse.json(
      { ok: false, error: "reference_images_required" },
      { status: 400 }
    );
  }

  const existingNames = Array.isArray(body.existingNames)
    ? body.existingNames.filter((name): name is string => typeof name === "string")
    : [];

  const generateRequest: GenerateTraitRequest = {
    layerName,
    canvasWidth,
    canvasHeight,
    isBackgroundLayer: Boolean(body.isBackgroundLayer),
    existingNames,
    referenceImages,
  };

  const provider = getImageAiProvider();

  try {
    const imageDataUrl =
      provider === "openai"
        ? await generateTraitWithOpenAI(generateRequest)
        : await generateTraitWithGemini(generateRequest);

    return NextResponse.json({
      ok: true,
      provider,
      imageDataUrl,
    });
  } catch (e) {
    console.error(`[generate-layer-trait:${provider}]`, e);
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        ok: false,
        error: "generation_failed",
        provider,
        message,
      },
      { status: 502 }
    );
  }
}
