import {
  aspectRatiosMatch,
  drawImageCoverCenter,
  getImageDimensions,
} from "./imageFit";
import type { Trait } from "./types";

const MAX_REFERENCE_IMAGES = 4;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load the generated image"));
    img.src = src;
  });
}

async function imageUrlToInlineData(
  url: string
): Promise<{ mimeType: string; data: string }> {
  const response = await fetch(url);
  const blob = await response.blob();
  const mimeType = blob.type || "image/png";
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return { mimeType, data: btoa(binary) };
}

async function requestLayerTraitImage(options: {
  layerName: string;
  existingTraits: Trait[];
  canvasWidth: number;
  canvasHeight: number;
  isBackgroundLayer: boolean;
}): Promise<string> {
  const references = options.existingTraits.slice(-MAX_REFERENCE_IMAGES);
  const referenceImages = await Promise.all(
    references.map((trait) => imageUrlToInlineData(trait.imageUrl))
  );

  let res: Response;
  try {
    res = await fetch("/api/generate-layer-trait", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        layerName: options.layerName,
        canvasWidth: options.canvasWidth,
        canvasHeight: options.canvasHeight,
        isBackgroundLayer: options.isBackgroundLayer,
        existingNames: options.existingTraits.map((trait) => trait.name),
        referenceImages,
      }),
    });
  } catch {
    throw new Error("Failed to connect to the AI server.");
  }

  let data: {
    ok?: boolean;
    imageDataUrl?: string;
    provider?: string;
    message?: string;
    error?: string;
  };

  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new Error("Invalid response from the AI server.");
  }

  if (!res.ok || !data.ok || !data.imageDataUrl) {
    const msg =
      (typeof data.message === "string" && data.message) ||
      (typeof data.error === "string" && data.error) ||
      `AI error (${res.status})`;
    throw new Error(msg);
  }

  return data.imageDataUrl;
}

async function normalizeToCanvas(
  dataUrl: string,
  canvasWidth: number,
  canvasHeight: number
): Promise<{ blob: Blob; objectUrl: string }> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const sameRatio = aspectRatiosMatch(
    img.naturalWidth,
    img.naturalHeight,
    canvasWidth,
    canvasHeight
  );

  if (sameRatio) {
    ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
  } else {
    drawImageCoverCenter(ctx, img, canvasWidth, canvasHeight);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to save PNG"))),
      "image/png",
      1
    );
  });

  return { blob, objectUrl: URL.createObjectURL(blob) };
}

export type GenerateLayerTraitResult = {
  name: string;
  imageUrl: string;
  file: File;
  imageWidth: number;
  imageHeight: number;
  aspectMismatch?: boolean;
};

export async function generateNextLayerTrait(options: {
  layerName: string;
  existingTraits: Trait[];
  canvasWidth: number;
  canvasHeight: number;
  isBackgroundLayer?: boolean;
}): Promise<GenerateLayerTraitResult> {
  const {
    layerName,
    existingTraits,
    canvasWidth,
    canvasHeight,
    isBackgroundLayer = layerName === "backgrounds",
  } = options;

  if (existingTraits.length === 0) {
    throw new Error("The layer must contain at least one reference item.");
  }

  const rawDataUrl = await requestLayerTraitImage({
    layerName,
    existingTraits,
    canvasWidth,
    canvasHeight,
    isBackgroundLayer,
  });

  const { blob, objectUrl } = await normalizeToCanvas(
    rawDataUrl,
    canvasWidth,
    canvasHeight
  );

  const traitIndex = existingTraits.length + 1;
  const name = `${layerName}_ai_${traitIndex}`;
  const file = new File([blob], `${name}.png`, { type: "image/png" });

  const { width: imageWidth, height: imageHeight } =
    await getImageDimensions(objectUrl);
  const aspectMismatch = !aspectRatiosMatch(
    imageWidth,
    imageHeight,
    canvasWidth,
    canvasHeight
  );

  return {
    name,
    imageUrl: objectUrl,
    file,
    imageWidth,
    imageHeight,
    aspectMismatch: aspectMismatch || undefined,
  };
}
