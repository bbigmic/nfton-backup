"use client";

import { useEffect, useState } from "react";
import type { Layer } from "@/lib/types";
import { compositeTraits } from "@/lib/composite";

type Props = {
  layers: Layer[];
  width: number;
  height: number;
};

export default function PreviewPanel({ layers, width, height }: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const firstTraits = layers
      .filter((l) => l.traits.length > 0)
      .map((l) => l.traits[0]);

    if (firstTraits.length === 0) {
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    (async () => {
      try {
        const blob = await compositeTraits(firstTraits, width, height);
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
          return objectUrl;
        });
      } catch {
        if (!cancelled) setPreviewUrl(null);
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [layers, width, height]);

  return (
    <div className="glass sticky top-24 rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-400">
        Preview
      </h3>
      <div
        className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden rounded-xl border border-white/10 bg-black/50"
        style={{ maxHeight: 280 }}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Preview of the first NFT"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full min-h-[200px] items-center justify-center p-4 text-center text-sm text-gray-500">
            Add images to your layers to see a preview
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-gray-500">
        First item from each layer · {width}×{height}px
      </p>
    </div>
  );
}
