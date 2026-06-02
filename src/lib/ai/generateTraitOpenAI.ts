import {
  buildLayerTraitPrompt,
  openAiImageSize,
} from "@/lib/layerTraitPrompt";
import type { GenerateTraitRequest } from "./types";

const IMAGE_MODEL = "gpt-image-1";

export async function generateTraitWithOpenAI(
  request: GenerateTraitRequest
): Promise<string> {
  const apiKey = String(process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "Missing OPENAI_API_KEY. Add it to .env.local (PROVIDER=openai)."
    );
  }

  const prompt = buildLayerTraitPrompt(
    request.layerName,
    request.canvasWidth,
    request.canvasHeight,
    request.isBackgroundLayer,
    request.existingNames
  );

  const form = new FormData();
  form.append("model", IMAGE_MODEL);
  form.append("prompt", prompt);
  form.append("output_format", "png");
  form.append(
    "background",
    request.isBackgroundLayer ? "opaque" : "transparent"
  );
  form.append(
    "size",
    openAiImageSize(request.canvasWidth, request.canvasHeight)
  );

  for (const [index, image] of request.referenceImages.entries()) {
    const bytes = Buffer.from(image.data, "base64");
    const blob = new Blob([bytes], { type: image.mimeType || "image/png" });
    form.append("image[]", blob, `reference-${index + 1}.png`);
  }

  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  let data: {
    error?: { message?: string };
    data?: { b64_json?: string }[];
  };

  try {
    data = (await response.json()) as typeof data;
  } catch {
    throw new Error("Invalid response from OpenAI.");
  }

  if (!response.ok) {
    const message =
      data.error?.message ||
      `OpenAI returned an error (${response.status}).`;
    throw new Error(message);
  }

  const b64 = data.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error("OpenAI did not return an image.");
  }

  return `data:image/png;base64,${b64}`;
}
