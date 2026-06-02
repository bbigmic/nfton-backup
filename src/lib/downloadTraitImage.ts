import { saveAs } from "file-saver";
import type { Trait } from "./types";

function traitFilename(trait: Trait, layerName: string): string {
  const ext = trait.file?.name.match(/\.[^.]+$/)?.[0] ?? ".png";
  return `${layerName}_${trait.name}${ext}`;
}

export async function downloadTraitImage(
  trait: Trait,
  layerName: string
): Promise<void> {
  const filename = traitFilename(trait, layerName);

  if (trait.file) {
    saveAs(trait.file, filename);
    return;
  }

  const res = await fetch(trait.imageUrl);
  const blob = await res.blob();
  saveAs(blob, filename);
}
