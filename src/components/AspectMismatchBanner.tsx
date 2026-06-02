"use client";

export type AspectMismatchNotice = {
  id: string;
  layerName: string;
  traitName: string;
  imageSize: string;
  targetSize: string;
};

type Props = {
  notices: AspectMismatchNotice[];
  onDismiss: (id: string) => void;
  onDismissAll: () => void;
};

export default function AspectMismatchBanner({
  notices,
  onDismiss,
  onDismissAll,
}: Props) {
  if (notices.length === 0) return null;

  return (
    <div className="mb-6 space-y-2">
      {notices.length > 1 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDismissAll}
            className="text-xs text-amber-200/80 hover:text-amber-100"
          >
            Dismiss all
          </button>
        </div>
      )}
      {notices.map((notice) => (
        <div
          key={notice.id}
          className="flex gap-3 rounded-xl border border-amber-500/40 bg-amber-950/40 p-4 text-sm text-amber-100 launchpad-fade-in"
          role="status"
        >
          <span className="shrink-0 text-lg leading-none" aria-hidden>
            ⚠
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Different image aspect ratio</p>
            <p className="mt-1 text-amber-200/90">
              <span className="font-medium">{notice.traitName}</span>
              {" "}
              (layer <span className="font-medium">{notice.layerName}</span>
              ): the {notice.imageSize}px file has a different aspect ratio
              than the collection settings ({notice.targetSize}px). On export
              the image will be <strong>center-cropped</strong>, without
              stretching.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(notice.id)}
            className="shrink-0 self-start rounded-lg px-2 py-1 text-amber-200/70 hover:bg-amber-500/20 hover:text-amber-50"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
