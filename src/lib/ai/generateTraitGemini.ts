import { GoogleGenAI } from "@google/genai";
import {
  aspectRatioForCanvas,
  buildLayerTraitPrompt,
} from "@/lib/layerTraitPrompt";
import type { GenerateTraitRequest } from "./types";

const IMAGE_MODEL = "gemini-2.5-flash-image";

function parseImageFromGeminiResponse(response: {
  data?: string | null;
  candidates?: unknown[] | null;
}): string {
  if (response.data) {
    return `data:image/png;base64,${response.data}`;
  }

  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("Gemini did not return an image.");
  }

  const candidate = response.candidates[0] as {
    content?: { parts?: unknown[] };
    finishReason?: string;
  };

  if (!candidate.content?.parts) {
    throw new Error("No image data in the Gemini response.");
  }

  if (candidate.finishReason && candidate.finishReason !== "STOP") {
    throw new Error(`Generation interrupted: ${candidate.finishReason}`);
  }

  for (const part of candidate.content.parts) {
    const p = part as {
      inlineData?: { data?: string; mimeType?: string };
      data?: string;
      mimeType?: string;
    };
    if (p.inlineData?.data) {
      const mimeType = p.inlineData.mimeType || "image/png";
      return `data:${mimeType};base64,${p.inlineData.data}`;
    }
    if (p.data) {
      const mimeType = p.mimeType || "image/png";
      return `data:${mimeType};base64,${p.data}`;
    }
  }

  throw new Error("Gemini did not return an image.");
}

export async function generateTraitWithGemini(
  request: GenerateTraitRequest
): Promise<string> {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY. Add it to .env.local (PROVIDER=gemini)."
    );
  }

  const prompt = buildLayerTraitPrompt(
    request.layerName,
    request.canvasWidth,
    request.canvasHeight,
    request.isBackgroundLayer,
    request.existingNames
  );

  const referenceParts = request.referenceImages.map((image) => ({
    inlineData: {
      mimeType: image.mimeType,
      data: image.data,
    },
  }));

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: {
      parts: [...referenceParts, { text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatioForCanvas(
          request.canvasWidth,
          request.canvasHeight
        ),
      },
    },
  });

  return parseImageFromGeminiResponse(response);
}
