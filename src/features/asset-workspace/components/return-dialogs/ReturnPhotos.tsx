import { useRef } from "react";
import { CameraIcon, RefreshIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { RETURN_MAX_PHOTOS } from "../../domain/asset-return-request";
import { TH_RETURN } from "./return-dialogs-th";
import type { ReturnPhoto, ReturnPhotosState } from "./use-return-photos";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The chosen photos as 40px squares and the design's dashed button to add more. */
export function ReturnPhotos({ assetId, label, photos, disabled }: {
  assetId: string; label: string; photos: ReturnPhotosState; disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const list = photos.of(assetId);
  const failed = list.some((photo) => photo.status === "failed");
  const message = photos.error(assetId) ?? (failed ? TH_RETURN.photoFailed : null);
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {list.map((photo) => (
          <PhotoTile
            key={photo.id}
            photo={photo}
            disabled={disabled}
            onRemove={() => photos.remove(assetId, photo)}
            onRetry={() => photos.retry(assetId, photo)}
          />
        ))}
        {list.length < RETURN_MAX_PHOTOS && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => input.current?.click()}
            className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-input px-3 text-xs font-medium hover:bg-muted disabled:pointer-events-none disabled:opacity-50 ${FOCUS}`}
          >
            <CameraIcon aria-hidden="true" className="size-4" />
            {TH_RETURN.addPhoto}
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          hidden
          onChange={(event) => {
            photos.add(assetId, Array.from(event.target.files ?? []));
            // Choosing the same file again must also count as a change.
            event.target.value = "";
          }}
        />
      </div>
      {message && <p role="alert" className="text-2xs leading-4.5 text-error wrap-anywhere">{message}</p>}
    </div>
  );
}

function PhotoTile({ photo, disabled, onRemove, onRetry }: {
  photo: ReturnPhoto; disabled: boolean; onRemove: () => void; onRetry: () => void;
}) {
  const { name } = photo.file;
  return (
    <div className={`relative size-10 rounded-md border bg-muted ${photo.status === "failed" ? "border-error" : "border-border"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a remote image */}
      <img src={photo.previewUrl} alt={TH_RETURN.photo(name)} className="size-full rounded-md object-cover" />
      {photo.status === "uploading" && (
        <span role="status" aria-label={TH_RETURN.photoUploading} className="absolute inset-0 flex items-center justify-center rounded-md bg-card/70">
          <SpinnerIcon aria-hidden="true" className="size-4 animate-spin text-primary motion-reduce:animate-none" />
        </span>
      )}
      {photo.status === "failed" && (
        <button
          type="button"
          disabled={disabled}
          aria-label={TH_RETURN.retryPhoto(name)}
          title={TH_RETURN.retryPhoto(name)}
          onClick={onRetry}
          className={`absolute inset-0 flex cursor-pointer items-center justify-center rounded-md bg-card/70 text-error ${FOCUS}`}
        >
          <RefreshIcon aria-hidden="true" className="size-4" />
        </button>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-label={TH_RETURN.removePhoto(name)}
        title={TH_RETURN.removePhoto(name)}
        onClick={onRemove}
        className={`absolute -top-1.5 -right-1.5 flex size-4.5 cursor-pointer items-center justify-center rounded-full border border-border bg-card shadow-panel after:absolute after:-inset-1 hover:bg-muted disabled:pointer-events-none disabled:opacity-50 ${FOCUS}`}
      >
        <XIcon aria-hidden="true" className="size-2.5" />
      </button>
    </div>
  );
}
