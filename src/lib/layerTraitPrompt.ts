export function buildLayerTraitPrompt(
  layerName: string,
  canvasWidth: number,
  canvasHeight: number,
  isBackgroundLayer: boolean,
  existingNames: string[]
): string {
  const transparencyRule = isBackgroundLayer
    ? "This is a BACKGROUND layer — fill the entire canvas edge-to-edge (opaque background is OK)."
    : "This is a composable OVERLAY layer — the background MUST be fully TRANSPARENT (alpha channel). Only draw the layer subject; leave everything else transparent.";

  const existingList =
    existingNames.length > 0
      ? `Existing traits in this layer: ${existingNames.join(", ")}.`
      : "";

  return [
    `Generate a new NFT trait variant for the "${layerName}" layer of a composable NFT collection.`,
    "",
    "CRITICAL RULES (must follow exactly):",
    `1. Canvas size: exactly ${canvasWidth}×${canvasHeight} pixels.`,
    `2. ${transparencyRule}`,
    "3. POSITIONING: The main subject must occupy the SAME position, scale, and alignment within the canvas as in the attached reference images. Do not shift, resize, or re-center the subject relative to the canvas edges.",
    "4. STYLE: Match the art style, line weight, shading, and color palette of the references.",
    "5. VARIATION: Create a clearly NEW variant (different colors, details, or design) while staying consistent with the series.",
    "6. Do NOT add text, watermarks, borders, or extra background elements outside the subject.",
    "7. Output a single PNG image.",
    "",
    existingList,
    "",
    "Use the attached reference images as the positioning and style guide.",
  ].join("\n");
}

export function aspectRatioForCanvas(width: number, height: number): string {
  const ratio = width / height;
  const options: { label: string; value: number }[] = [
    { label: "1:1", value: 1 },
    { label: "4:3", value: 4 / 3 },
    { label: "3:4", value: 3 / 4 },
    { label: "16:9", value: 16 / 9 },
    { label: "9:16", value: 9 / 16 },
  ];
  let best = options[0];
  let bestDiff = Math.abs(ratio - best.value);
  for (const opt of options) {
    const diff = Math.abs(ratio - opt.value);
    if (diff < bestDiff) {
      best = opt;
      bestDiff = diff;
    }
  }
  return best.label;
}

export function openAiImageSize(
  width: number,
  height: number
): "1024x1024" | "1024x1536" | "1536x1024" | "auto" {
  if (width === height) return "1024x1024";
  if (height > width) return "1024x1536";
  return "1536x1024";
}
