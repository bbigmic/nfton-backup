import type { Layer, Trait } from "./types";

export function countCombinations(layers: Layer[]): number {
  if (layers.length === 0) return 0;
  return layers.reduce((total, layer) => {
    const n = layer.traits.length;
    if (n === 0) return 0;
    return total * n;
  }, 1);
}

export function buildTraitCombinations(layers: Layer[]): Trait[][] {
  const ready = layers.filter((l) => l.traits.length > 0);
  if (ready.length === 0) return [];

  return ready.reduce<Trait[][]>(
    (acc, layer) => {
      if (acc.length === 0) {
        return layer.traits.map((trait) => [trait]);
      }
      const next: Trait[][] = [];
      for (const combo of acc) {
        for (const trait of layer.traits) {
          next.push([...combo, trait]);
        }
      }
      return next;
    },
    []
  );
}

export function layerNameToSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}
