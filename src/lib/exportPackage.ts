import JSZip from "jszip";
import { saveAs } from "file-saver";
import type { CollectionConfig, GeneratedItem } from "./types";

export type MetadataEntry = {
  name: string;
  description: string;
  image: string;
  attributes: { trait_type: string; value: string }[];
};

export function buildMetadata(
  config: CollectionConfig,
  items: GeneratedItem[]
): MetadataEntry[] {
  return items.map((item) => ({
    name: item.name,
    description: config.description || `${config.name} #${item.index + 1}`,
    image: `${item.index}.png`,
    attributes: item.attributes,
  }));
}

export async function downloadCollectionZip(
  config: CollectionConfig,
  items: GeneratedItem[]
): Promise<void> {
  const zip = new JSZip();
  const imagesFolder = zip.folder("images");
  if (!imagesFolder) throw new Error("Failed to create the images folder");

  for (const item of items) {
    imagesFolder.file(`${item.index}.png`, item.blob);
  }

  const metadata = buildMetadata(config, items);
  zip.file("metadata.json", JSON.stringify(metadata, null, 2));

  zip.file(
    "collection.json",
    JSON.stringify(
      {
        name: config.name,
        symbol: config.symbol,
        description: config.description,
        size: items.length,
        width: config.width,
        height: config.height,
        layers: config.layers.map((l) => ({
          name: l.name,
          traits: l.traits.map((t) => t.name),
        })),
      },
      null,
      2
    )
  );

  const readme = [
    `# ${config.name}`,
    "",
    `Symbol: ${config.symbol}`,
    `NFT count: ${items.length}`,
    `Size: ${config.width}x${config.height}px`,
    "",
    "## Package structure",
    "- images/ — generated artwork (0.png …)",
    "- metadata.json — OpenSea-style metadata",
    "- collection.json — layer summary",
    "",
    "Generated with NFTon (SafeTon).",
  ].join("\n");

  zip.file("README.txt", readme);

  const blob = await zip.generateAsync(
    { type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
    (metadata) => {
      if (typeof metadata.percent === "number") {
        return metadata;
      }
      return metadata;
    }
  );

  const safeName =
    config.name.trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "_") ||
    "collection";
  saveAs(blob, `${safeName}_nft_pack.zip`);
}
