"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LayerCard from "./LayerCard";
import PreviewPanel from "./PreviewPanel";
import AspectMismatchBanner, {
  type AspectMismatchNotice,
} from "./AspectMismatchBanner";
import { createId } from "@/lib/ids";
import { countCombinations } from "@/lib/combinations";
import { generateFullCollection } from "@/lib/generateCollection";
import { downloadCollectionZip } from "@/lib/exportPackage";
import { reconcileLayersAspect } from "@/lib/traitImageMeta";
import type { CollectionConfig, Layer } from "@/lib/types";

const DEFAULT_LAYER_NAMES = ["backgrounds", "skins"];
const MAX_ITEMS = 20_000;

function createDefaultLayers(): Layer[] {
  return DEFAULT_LAYER_NAMES.map((name) => ({
    id: createId(),
    name,
    traits: [],
  }));
}

export default function NftStudio() {
  const [name, setName] = useState("My collection");
  const [symbol, setSymbol] = useState("NFT");
  const [description, setDescription] = useState("");
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [layers, setLayers] = useState<Layer[]>(createDefaultLayers);
  const [newLayerName, setNewLayerName] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [aspectNotices, setAspectNotices] = useState<AspectMismatchNotice[]>(
    []
  );
  const canvasSizeEffectReady = useRef(false);

  const totalCount = useMemo(() => countCombinations(layers), [layers]);
  const mismatchTraitCount = useMemo(
    () =>
      layers.reduce(
        (sum, layer) =>
          sum + layer.traits.filter((t) => t.aspectMismatch).length,
        0
      ),
    [layers]
  );
  const hasEmptyLayer = layers.some((l) => l.traits.length === 0);
  const canGenerate =
    totalCount > 0 &&
    !hasEmptyLayer &&
    totalCount <= MAX_ITEMS &&
    !isGenerating;

  const config: CollectionConfig = useMemo(
    () => ({ name, symbol, description, width, height, layers }),
    [name, symbol, description, width, height, layers]
  );

  const updateLayer = useCallback((id: string, layer: Layer) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? layer : l)));
  }, []);

  const pushAspectNotices = useCallback(
    (notices: Omit<AspectMismatchNotice, "id">[]) => {
      if (notices.length === 0) return;
      setAspectNotices((prev) => [
        ...prev,
        ...notices.map((n) => ({ ...n, id: createId() })),
      ]);
    },
    []
  );

  useEffect(() => {
    if (!canvasSizeEffectReady.current) {
      canvasSizeEffectReady.current = true;
      return;
    }

    let cancelled = false;

    setLayers((prev) => {
      if (!prev.some((l) => l.traits.length)) return prev;

      void reconcileLayersAspect(prev, width, height).then(
        ({ layers: next, newMismatchNotices }) => {
          if (cancelled) return;
          setLayers(next);
          pushAspectNotices(newMismatchNotices);
        }
      );

      return prev;
    });

    return () => {
      cancelled = true;
    };
  }, [width, height, pushAspectNotices]);

  const addLayer = () => {
    const slug = newLayerName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");
    if (!slug) {
      setError("Enter a name for the new layer (e.g. face_patterns)");
      return;
    }
    if (layers.some((l) => l.name === slug)) {
      setError("A layer with this name already exists");
      return;
    }
    setLayers((prev) => [...prev, { id: createId(), name: slug, traits: [] }]);
    setNewLayerName("");
    setError(null);
  };

  const removeLayer = (id: string) => {
    const layer = layers.find((l) => l.id === id);
    layer?.traits.forEach((t) => {
      if (t.imageUrl.startsWith("blob:")) URL.revokeObjectURL(t.imageUrl);
    });
    setLayers((prev) => prev.filter((l) => l.id !== id));
  };

  const moveLayer = (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (next < 0 || next >= layers.length) return;
    setLayers((prev) => {
      const copy = [...prev];
      [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
  };

  const handleGenerate = async () => {
    setError(null);
    if (hasEmptyLayer) {
      setError("Every layer must contain at least one image.");
      return;
    }
    if (totalCount > MAX_ITEMS) {
      setError(`Maximum ${MAX_ITEMS.toLocaleString("en-US")} NFTs per export.`);
      return;
    }

    setIsGenerating(true);
    setProgress({ done: 0, total: totalCount });

    try {
      const items = await generateFullCollection(config, (p) => {
        setProgress({ done: p.done, total: p.total });
      });
      await downloadCollectionZip(config, items);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Generation failed."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const formula = layers
    .filter((l) => l.traits.length > 0)
    .map((l) => l.traits.length)
    .join(" × ");

  return (
    <div className="nfton-scope mx-auto w-full max-w-6xl px-4 pb-24 pt-8">
      <section className="mb-10 text-center">
        <h1 className="gradient-text mb-3 text-4xl font-bold">
          NFT Collection Generator
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-gray-300">
          Stack your layers (backgrounds, skins and any others) and the app
          will generate the full Cartesian product and package everything into
          a ZIP file ready to download.
        </p>
      </section>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/50 bg-red-900/30 p-4 text-center text-red-200">
          {error}
        </div>
      )}

      <AspectMismatchBanner
        notices={aspectNotices}
        onDismiss={(id) =>
          setAspectNotices((prev) => prev.filter((n) => n.id !== id))
        }
        onDismissAll={() => setAspectNotices([])}
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-6">
          <div className="glass rounded-2xl p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">
              Collection settings
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Name
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Symbol
                </span>
                <input
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="input-field"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Description (metadata)
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="input-field resize-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Width (px)
                </span>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value) || 1024)}
                  className="input-field"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Height (px)
                </span>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value) || 1024)}
                  className="input-field"
                />
              </label>
            </div>
            {mismatchTraitCount > 0 && (
              <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-sm text-amber-200/95">
                {mismatchTraitCount === 1
                  ? "1 image has a different aspect ratio"
                  : `${mismatchTraitCount} images have a different aspect ratio`}{" "}
                than {width}×{height}px — they will be center-cropped on export
                (marked “crop” on the thumbnail).
              </p>
            )}
          </div>

          <div className="glass rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm text-gray-400">Collection size</p>
                <p className="text-3xl font-bold text-white">
                  {totalCount.toLocaleString("en-US")}{" "}
                  <span className="text-lg font-normal text-gray-400">NFTs</span>
                </p>
              </div>
              {formula && (
                <p className="text-sm text-cyan-200/90">
                  {formula} = {totalCount.toLocaleString("en-US")}
                </p>
              )}
            </div>
            {hasEmptyLayer && (
              <p className="mt-2 text-sm text-amber-300/90">
                Fill in every layer — an empty layer blocks generation.
              </p>
            )}
            {totalCount > MAX_ITEMS && (
              <p className="mt-2 text-sm text-red-300">
                Too many combinations (max {MAX_ITEMS.toLocaleString("en-US")}).
              </p>
            )}
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Layers ({layers.length})
              </h2>
              <p className="text-xs text-gray-500">
                Order: bottom to top (1 = background)
              </p>
            </div>
            <div className="flex flex-col gap-4">
              {layers.map((layer, index) => (
                <LayerCard
                  key={layer.id}
                  layer={layer}
                  index={index}
                  total={layers.length}
                  canvasWidth={width}
                  canvasHeight={height}
                  canRemove={!DEFAULT_LAYER_NAMES.includes(layer.name)}
                  onUpdate={(updated) => updateLayer(layer.id, updated)}
                  onRemove={() => removeLayer(layer.id)}
                  onMoveUp={() => moveLayer(index, -1)}
                  onMoveDown={() => moveLayer(index, 1)}
                  onAspectMismatchUpload={pushAspectNotices}
                />
              ))}
            </div>
          </div>

          <div className="glass flex flex-wrap gap-2 rounded-2xl p-4">
            <input
              type="text"
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              placeholder="e.g. face_patterns, clothes, hairs"
              className="input-field min-w-[200px] flex-1"
              onKeyDown={(e) => e.key === "Enter" && addLayer()}
            />
            <button type="button" onClick={addLayer} className="btn-secondary">
              + Add layer
            </button>
          </div>

          <div className="glass rounded-2xl p-6">
            {isGenerating && (
              <div className="mb-4">
                <div className="mb-2 flex justify-between text-sm text-gray-300">
                  <span>Generating…</span>
                  <span>
                    {progress.done} / {progress.total}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full border border-white/10 bg-black/40">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-teal-400 transition-[width] duration-300"
                    style={{
                      width: `${
                        progress.total
                          ? (progress.done / progress.total) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
            <button
              type="button"
              disabled={!canGenerate}
              onClick={handleGenerate}
              className="btn-primary w-full disabled:opacity-40"
            >
              {isGenerating
                ? "Building package…"
                : `Download ZIP package (${totalCount.toLocaleString("en-US")} NFTs)`}
            </button>
            <p className="mt-3 text-center text-xs text-gray-500">
              Package: images/*.png, metadata.json, collection.json, README.txt
            </p>
          </div>
        </div>

        <aside>
          <PreviewPanel layers={layers} width={width} height={height} />
        </aside>
      </div>
    </div>
  );
}
