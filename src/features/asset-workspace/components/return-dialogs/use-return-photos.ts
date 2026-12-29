import { useCallback, useEffect, useRef, useState } from "react";
import { validateAssetFile, type ProfileUploadReceipt } from "../../domain/asset-files-edit";
import { RETURN_MAX_PHOTOS } from "../../domain/asset-return-request";
import { uploadProfileFile, type ProfileFileUploadClient } from "../../services/asset-profile-file-upload";
import { TH_RETURN } from "./return-dialogs-th";

const MAX_BYTES = 10 * 1024 * 1024;
export type ReturnPhoto = { id: string; file: File; previewUrl: string; status: "uploading" | "done" | "failed"; fileId?: string };
const NONE: ReturnPhoto[] = [];

/** Up to 5 photos per asset; each uploads when it is added. `client`: the routes to upload with, else the Asset Admin's. */
export function useReturnPhotos(context: string, client?: ProfileFileUploadClient) {
  const [photos, setPhotos] = useState<Record<string, ReturnPhoto[]>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const receipts = useRef(new Map<string, ProfileUploadReceipt>());
  const submissions = useRef(new Map<string, { id: string; used: number }>());
  // Photo id → preview link: still wanted, and to be released.
  const live = useRef(new Map<string, string>());
  useEffect(() => {
    const kept = live.current;
    return () => {
      for (const url of kept.values()) URL.revokeObjectURL(url);
      kept.clear();
    };
  }, []);

  /** Core counts 5 uploads per submission, removed ones too, so a full one is followed by a new one. */
  function submissionOf(assetId: string) {
    const current = submissions.current.get(assetId);
    const next = current && current.used < RETURN_MAX_PHOTOS ? current : { id: crypto.randomUUID(), used: 0 };
    submissions.current.set(assetId, { ...next, used: next.used + 1 });
    return next.id;
  }

  const change = useCallback((assetId: string, id: string, patch: Partial<ReturnPhoto>) => {
    setPhotos((all) => ({ ...all, [assetId]: (all[assetId] ?? NONE).map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)) }));
  }, []);

  function upload(assetId: string, id: string, file: File) {
    // A retry keeps its receipt, so it resumes the same upload; an expired one was dropped and starts afresh.
    if (!receipts.current.has(id)) {
      receipts.current.set(id, { submissionId: submissionOf(assetId), uploadId: crypto.randomUUID(), completed: false });
    }
    const check = () => { if (!live.current.has(id)) throw Object.assign(new Error("Removed"), { code: "CANCELLED" }); };
    uploadProfileFile(context, id, file, "photo", receipts.current, () => {}, check, client)
      .then((fileId) => { if (live.current.has(id)) change(assetId, id, { status: "done", fileId }); })
      .catch(() => { if (live.current.has(id)) change(assetId, id, { status: "failed" }); });
  }

  function add(assetId: string, files: File[]) {
    const room = RETURN_MAX_PHOTOS - (photos[assetId] ?? NONE).length;
    const invalid = files.find((file) => validateAssetFile(file, "photo", MAX_BYTES));
    const valid = files.filter((file) => !validateAssetFile(file, "photo", MAX_BYTES));
    setErrors((all) => ({ ...all, [assetId]: invalid ? TH_RETURN.photoInvalid(invalid.name) : valid.length > room ? TH_RETURN.photoLimit : null }));
    const added = valid.slice(0, Math.max(0, room)).map((file): ReturnPhoto => (
      { id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file), status: "uploading" }));
    for (const photo of added) live.current.set(photo.id, photo.previewUrl);
    setPhotos((all) => ({ ...all, [assetId]: [...(all[assetId] ?? NONE), ...added] }));
    for (const photo of added) upload(assetId, photo.id, photo.file);
  }

  function remove(assetId: string, photo: ReturnPhoto) {
    live.current.delete(photo.id);
    receipts.current.delete(photo.id);
    URL.revokeObjectURL(photo.previewUrl);
    setErrors((all) => ({ ...all, [assetId]: null }));
    setPhotos((all) => ({ ...all, [assetId]: (all[assetId] ?? NONE).filter((item) => item.id !== photo.id) }));
  }

  function retry(assetId: string, photo: ReturnPhoto) {
    change(assetId, photo.id, { status: "uploading" });
    upload(assetId, photo.id, photo.file);
  }

  const of = (assetId: string) => photos[assetId] ?? NONE;
  return {
    of, add, remove, retry,
    error: (assetId: string) => errors[assetId] ?? null,
    fileIds: (assetId: string) => of(assetId).flatMap((photo) => (photo.fileId ? [photo.fileId] : [])),
    state: (assetIds: readonly string[]): "uploading" | "failed" | "ready" => {
      const all = assetIds.flatMap(of);
      return all.some((photo) => photo.status === "uploading") ? "uploading" : all.some((photo) => photo.status === "failed") ? "failed" : "ready";
    },
  };
}
export type ReturnPhotosState = ReturnType<typeof useReturnPhotos>;
