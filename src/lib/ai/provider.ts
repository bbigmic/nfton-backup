export type ImageAiProvider = "gemini" | "openai";

export function normalizeImageProvider(raw: string | undefined): ImageAiProvider {
  const value = String(raw ?? "gemini")
    .trim()
    .toLowerCase();
  if (value === "openai" || value === "gpt" || value === "gpt-image") {
    return "openai";
  }
  return "gemini";
}

export function getImageAiProvider(): ImageAiProvider {
  return normalizeImageProvider(process.env.PROVIDER);
}
