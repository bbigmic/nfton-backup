export type ReferenceImage = {
  mimeType: string;
  data: string;
};

export type GenerateTraitRequest = {
  layerName: string;
  canvasWidth: number;
  canvasHeight: number;
  isBackgroundLayer: boolean;
  existingNames: string[];
  referenceImages: ReferenceImage[];
};
