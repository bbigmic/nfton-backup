"use client";

import { useState } from "react";
import type { Layer } from "@/lib/types";
import { createId } from "@/lib/ids";
import { layerNameToSlug } from "@/lib/combinations";
import { enrichTraitsWithDimensions } from "@/lib/traitImageMeta";
import { downloadTraitImage } from "@/lib/downloadTraitImage";
import { generateNextLayerTrait } from "@/lib/generateLayerTrait";
import type { AspectMismatchNotice } from "./AspectMismatchBanner";

type Props = {
  layer: Layer;
  index: number;
  total: number;
  canvasWidth: number;
  canvasHeight: number;
  canRemove: boolean;
  onUpdate: (layer: Layer) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onAspectMismatchUpload: (notices: Omit<AspectMismatchNotice, "id">[]) => void;
};

export default function LayerCard({
  layer,
  index,
  total,
  canvasWidth,
  canvasHeight,
  canRemove,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
  onAspectMismatchUpload,
}: Props) {
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const addTraits = async (files: FileList | null) => {
    if (!files?.length) return;

    const pending = Array.from(files).map((file, i) => {
      const base = file.name.replace(/\.[^.]+$/, "");
      return {
        id: createId(),
        name: base || `trait_${layer.traits.length + i + 1}`,
        imageUrl: URL.createObjectURL(file),
        file,
      };
    });

    const enriched = await enrichTraitsWithDimensions(
      pending,
      canvasWidth,
      canvasHeight
    );

    const mismatchNotices: Omit<AspectMismatchNotice, "id">[] = [];
    for (const trait of enriched) {
      if (
        trait.aspectMismatch &&
        trait.imageWidth &&
        trait.imageHeight
      ) {
        mismatchNotices.push({
          layerName: layer.name,
          traitName: trait.name,
          imageSize: `${trait.imageWidth}×${trait.imageHeight}`,
          targetSize: `${canvasWidth}×${canvasHeight}`,
        });
      }
    }

    if (mismatchNotices.length > 0) {
      onAspectMismatchUpload(mismatchNotices);
    }

    onUpdate({ ...layer, traits: [...layer.traits, ...enriched] });
  };

  const removeTrait = (traitId: string) => {
    const trait = layer.traits.find((t) => t.id === traitId);
    if (trait?.imageUrl.startsWith("blob:")) {
      URL.revokeObjectURL(trait.imageUrl);
    }
    onUpdate({
      ...layer,
      traits: layer.traits.filter((t) => t.id !== traitId),
    });
  };

  const renameLayer = (name: string) => {
    onUpdate({ ...layer, name: layerNameToSlug(name) || layer.name });
  };

  const handleGenerateNextAi = async () => {
    if (isGeneratingAi || layer.traits.length === 0) return;

    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const generated = await generateNextLayerTrait({
        layerName: layer.name,
        existingTraits: layer.traits,
        canvasWidth,
        canvasHeight,
        isBackgroundLayer: layer.name === "backgrounds",
      });

      const trait = {
        id: createId(),
        name: generated.name,
        imageUrl: generated.imageUrl,
        file: generated.file,
        imageWidth: generated.imageWidth,
        imageHeight: generated.imageHeight,
        aspectMismatch: generated.aspectMismatch,
      };

      if (trait.aspectMismatch && trait.imageWidth && trait.imageHeight) {
        onAspectMismatchUpload([
          {
            layerName: layer.name,
            traitName: trait.name,
            imageSize: `${trait.imageWidth}×${trait.imageHeight}`,
            targetSize: `${canvasWidth}×${canvasHeight}`,
          },
        ]);
      }

      onUpdate({ ...layer, traits: [...layer.traits, trait] });
    } catch (e) {
      setAiError(
        e instanceof Error ? e.message : "AI generation failed."
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="glass rounded-2xl p-5 launchpad-fade-in">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-safemoon-alt/40 bg-safemoon-alt/20 text-sm font-semibold text-safemoon-light">
          {index + 1}
        </span>
        <input
          type="text"
          value={layer.name}
          onChange={(e) => renameLayer(e.target.value)}
          className="min-w-[140px] flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm font-semibold text-white outline-none focus:ring-2 focus:ring-safemoon-alt/50"
          aria-label="Layer name"
        />
        <div className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="rounded-lg border border-white/15 px-2 py-1 text-xs text-gray-300 disabled:opacity-30 hover:bg-white/10"
            title="Move up (drawn underneath)"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index >= total - 1}
            className="rounded-lg border border-white/15 px-2 py-1 text-xs text-gray-300 disabled:opacity-30 hover:bg-white/10"
            title="Move down (drawn on top)"
          >
            ↓
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-950/40"
            >
              Remove layer
            </button>
          )}
        </div>
      </div>

      <p className="mb-3 text-xs text-gray-400">
        {layer.traits.length === 0
          ? "Add PNG/WebP images (transparent background recommended)."
          : `${layer.traits.length} item${layer.traits.length === 1 ? "" : "s"} in this layer`}
      </p>

      <div className="mb-4 flex flex-wrap gap-3">
        {layer.traits.map((trait) => (
          <div
            key={trait.id}
            className={`group relative h-20 w-20 overflow-hidden rounded-xl border bg-black/40 ${
              trait.aspectMismatch
                ? "border-amber-500/60 ring-1 ring-amber-500/30"
                : "border-white/15"
            }`}
            title={
              trait.aspectMismatch
                ? `Different aspect ratio (${trait.imageWidth}×${trait.imageHeight}) — center-cropped to ${canvasWidth}×${canvasHeight}`
                : undefined
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={trait.imageUrl}
              alt={trait.name}
              className="h-full w-full object-cover object-center"
            />
            {trait.aspectMismatch && (
              <span
                className="absolute left-1 top-1 rounded bg-amber-600/90 px-1 py-0.5 text-[8px] font-bold uppercase text-amber-950"
                title="Center-cropped"
              >
                crop
              </span>
            )}
            <button
              type="button"
              onClick={() => void downloadTraitImage(trait, layer.name)}
              className="absolute bottom-5 left-1 rounded-md bg-black/70 px-1 py-0.5 text-[10px] text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-white"
              title="Download image"
              aria-label={`Download ${trait.name}`}
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => removeTrait(trait.id)}
              className="absolute right-1 top-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] text-red-300 opacity-0 transition-opacity group-hover:opacity-100"
              title="Remove image"
              aria-label={`Remove ${trait.name}`}
            >
              ×
            </button>
            <span className="absolute bottom-0 left-0 right-0 truncate bg-black/70 px-1 py-0.5 text-[9px] text-gray-300">
              {trait.name}
            </span>
          </div>
        ))}
        <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-safemoon-alt/50 bg-safemoon-alt/10 text-safemoon-light transition-colors hover:bg-safemoon-alt/20">
          <span className="text-2xl leading-none">+</span>
          <span className="mt-1 text-[9px] text-gray-400">Add</span>
          <input
            type="file"
            accept="image/png,image/webp,image/jpeg,image/gif"
            multiple
            className="hidden"
            onChange={(e) => {
              void addTraits(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {layer.traits.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void handleGenerateNextAi()}
            disabled={isGeneratingAi}
            className="btn-secondary w-full text-sm disabled:opacity-50"
          >
            {isGeneratingAi
              ? "Generating next image…"
              : "Generate next image with AI"}
          </button>
          <p className="text-[11px] leading-relaxed text-gray-500">
            AI uses the existing images in this layer as references —
            transparent background and the same position on the canvas
            ({canvasWidth}×{canvasHeight}px).
          </p>
          {aiError && (
            <p className="rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-200">
              {aiError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
