export type Trait = {
  id: string;
  name: string;
  imageUrl: string;
  file?: File;
  imageWidth?: number;
  imageHeight?: number;
  /** true when the file aspect ratio ≠ collection settings (will be center-cropped) */
  aspectMismatch?: boolean;
};

export type Layer = {
  id: string;
  name: string;
  traits: Trait[];
};

export type CollectionConfig = {
  name: string;
  symbol: string;
  description: string;
  width: number;
  height: number;
  layers: Layer[];
};

export type GeneratedItem = {
  index: number;
  name: string;
  attributes: { trait_type: string; value: string }[];
  blob: Blob;
};
