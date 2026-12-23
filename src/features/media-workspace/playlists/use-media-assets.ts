"use client";

import { useEffect, useState } from "react";
import { fetchMediaAssets } from "@/lib/api/media-api";
import type { MediaAsset } from "@/types/domain";

/** The library the editor picks from and reads lengths from; a failed load leaves it empty. */
export function useMediaAssets() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    fetchMediaAssets()
      .then((data) => alive && setAssets(data))
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  return { assets, loading };
}
