"use client";

import { useMemo, useState } from "react";
import type { MediaAsset } from "@/types/domain";
import { useTranscodeStatus } from "./use-transcode-status";

/** Core answers for at most this many Assets in one request. */
export const MAX_POLLED = 100;

/** The given Assets with their newest conversion state, so a badge moves without a reload.
 *  Core is asked only while one of them is converting and `isActive` is true. */
export function useLiveAssets(assets: MediaAsset[], isActive = true) {
  const [settled, setSettled] = useState<Record<string, string>>({});
  const live = useMemo(
    () => assets.map((asset) => (asset.status === "processing" && settled[asset.id] ? { ...asset, status: settled[asset.id] } : asset)),
    [assets, settled],
  );
  const converting = isActive ? live.filter((asset) => asset.status === "processing").slice(0, MAX_POLLED) : [];
  const transcodes = useTranscodeStatus(
    converting.map((asset) => asset.id),
    ({ asset_id: id, status }) => setSettled((current) => ({ ...current, [id]: status })),
  );
  return { assets: live, transcodes };
}
