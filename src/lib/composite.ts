import { drawImageCoverCenter } from "./imageFit";
import type { Trait } from "./types";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export async function compositeTraits(
  traits: Trait[],
  width: number,
  height: number
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.clearRect(0, 0, width, height);

  for (const trait of traits) {
    const img = await loadImage(trait.imageUrl);
    drawImageCoverCenter(ctx, img, width, height);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to export PNG"));
      },
      "image/png",
      1
    );
  });
}
