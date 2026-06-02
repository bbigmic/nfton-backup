/** Tolerance for aspect-ratio difference vs collection settings (~1%). */
const RATIO_TOLERANCE = 0.01;

export function aspectRatiosMatch(
  imageWidth: number,
  imageHeight: number,
  targetWidth: number,
  targetHeight: number
): boolean {
  if (
    imageWidth <= 0 ||
    imageHeight <= 0 ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    return true;
  }
  const imageRatio = imageWidth / imageHeight;
  const targetRatio = targetWidth / targetHeight;
  return (
    Math.abs(imageRatio - targetRatio) / targetRatio <= RATIO_TOLERANCE
  );
}

export function getImageDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Failed to read image dimensions"));
    img.src = src;
  });
}

/** Draws the image like object-fit: cover — center-cropped, without stretching. */
export function drawImageCoverCenter(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  destWidth: number,
  destHeight: number
): void {
  const imgWidth = img.naturalWidth;
  const imgHeight = img.naturalHeight;
  if (!imgWidth || !imgHeight) return;

  const scale = Math.max(destWidth / imgWidth, destHeight / imgHeight);
  const srcWidth = destWidth / scale;
  const srcHeight = destHeight / scale;
  const sx = (imgWidth - srcWidth) / 2;
  const sy = (imgHeight - srcHeight) / 2;

  ctx.drawImage(img, sx, sy, srcWidth, srcHeight, 0, 0, destWidth, destHeight);
}
