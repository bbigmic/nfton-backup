import { aspectRatiosMatch, getImageDimensions } from "./imageFit";
import type { Layer, Trait } from "./types";

export type AspectMismatchInfo = {
  layerName: string;
  traitName: string;
  imageSize: string;
  targetSize: string;
};

export async function enrichTraitWithDimensions(
  trait: Trait,
  targetWidth: number,
  targetHeight: number
): Promise<Trait> {
  try {
    const { width, height } = await getImageDimensions(trait.imageUrl);
    const aspectMismatch = !aspectRatiosMatch(
      width,
      height,
      targetWidth,
      targetHeight
    );
    return {
      ...trait,
      imageWidth: width,
      imageHeight: height,
      aspectMismatch,
    };
  } catch {
    return trait;
  }
}

export async function enrichTraitsWithDimensions(
  traits: Trait[],
  targetWidth: number,
  targetHeight: number
): Promise<Trait[]> {
  return Promise.all(
    traits.map((t) => enrichTraitWithDimensions(t, targetWidth, targetHeight))
  );
}

export async function reconcileLayersAspect(
  layers: Layer[],
  targetWidth: number,
  targetHeight: number
): Promise<{ layers: Layer[]; newMismatchNotices: AspectMismatchInfo[] }> {
  const newMismatchNotices: AspectMismatchInfo[] = [];
  const targetSize = `${targetWidth}×${targetHeight}`;

  const updatedLayers = await Promise.all(
    layers.map(async (layer) => {
      const traits = await enrichTraitsWithDimensions(
        layer.traits,
        targetWidth,
        targetHeight
      );

      for (const trait of traits) {
        const previous = layer.traits.find((t) => t.id === trait.id);
        if (
          trait.aspectMismatch &&
          !previous?.aspectMismatch &&
          trait.imageWidth &&
          trait.imageHeight
        ) {
          newMismatchNotices.push({
            layerName: layer.name,
            traitName: trait.name,
            imageSize: `${trait.imageWidth}×${trait.imageHeight}`,
            targetSize,
          });
        }
      }

      return { ...layer, traits };
    })
  );

  return { layers: updatedLayers, newMismatchNotices };
}
