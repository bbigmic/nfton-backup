import { buildTraitCombinations } from "./combinations";
import { compositeTraits } from "./composite";
import type { CollectionConfig, GeneratedItem, Layer } from "./types";

export type GenerateProgress = {
  done: number;
  total: number;
  phase: "compositing" | "packaging";
};

export async function generateFullCollection(
  config: CollectionConfig,
  onProgress?: (p: GenerateProgress) => void
): Promise<GeneratedItem[]> {
  const layersWithTraits = config.layers.filter((l) => l.traits.length > 0);
  const combinations = buildTraitCombinations(layersWithTraits);
  const total = combinations.length;

  const items: GeneratedItem[] = [];

  for (let i = 0; i < combinations.length; i++) {
    const traits = combinations[i];
    const blob = await compositeTraits(traits, config.width, config.height);

    const attributes = zipTraitsToAttributes(layersWithTraits, traits);

    items.push({
      index: i,
      name: `${config.name || "NFT"} #${i + 1}`,
      attributes,
      blob,
    });

    onProgress?.({ done: i + 1, total, phase: "compositing" });

    if (i % 8 === 0) {
      await yieldToMain();
    }
  }

  return items;
}

function zipTraitsToAttributes(
  layers: Layer[],
  traits: { name: string }[]
): { trait_type: string; value: string }[] {
  return layers.map((layer, idx) => ({
    trait_type: layer.name,
    value: traits[idx]?.name ?? "Unknown",
  }));
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}
