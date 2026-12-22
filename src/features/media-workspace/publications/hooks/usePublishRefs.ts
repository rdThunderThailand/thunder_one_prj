"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { keepApiError, type KeptError } from "@/lib/api/api-error";
import type { Tr, Words } from "@/lib/shell-tr";
import { fetchChannels } from "../../channels/services/channels-api";
import type { ChannelListItem } from "../../channels/types";
import { channelsKey } from "../channels-logic";
import { fetchMediaAssets, fetchTags } from "../services/publications-api";
import type { MediaAsset, Tag } from "../types";

const ASSETS_FAILED: Words = ["โหลดสื่อไม่สำเร็จ กรุณาโหลดหน้าใหม่", "Could not load media. Please reload the page."];

/** The lists the wizard reads once: Channels, Tags and Assets. */
export function usePublishRefs(tr: Tr) {
  const [channels, setChannels] = useState<ChannelListItem[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  // Assets load on their own track from the other refs: the wizard owns the single
  // read, and AssetLibraryStep's post-upload callback needs to re-run just this one.
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetsFailure, setAssetsFailure] = useState<KeptError | null>(null);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [hasChannelsFailed, setHasChannelsFailed] = useState(false);
  const channelsRequest = useRef<Promise<{ channels: ChannelListItem[]; failed: boolean }> | null>(null);

  // The wizard's single Asset-library read. Returns the fresh list so the upload
  // callback in AssetLibraryStep can await it before selecting the new Asset.
  const reloadAssets = useCallback(
    (): Promise<MediaAsset[]> =>
      fetchMediaAssets()
        .then((data) => {
          setAssets(data);
          setAssetsFailure(null);
          return data;
        })
        .catch((err) => {
          setAssets([]);
          setAssetsFailure(keepApiError(err, ASSETS_FAILED));
          return [];
        })
        .finally(() => setAssetsLoading(false)),
    []
  );

  useEffect(() => {
    let isMounted = true;

    // #228: saves await this same read, including its failure result.
    const channelRead = fetchChannels().then((channels) => ({ channels, failed: false })).catch(() => {
        if (isMounted) {
          setHasChannelsFailed(true);
        }
        return { channels: [], failed: true };
      });
    channelsRequest.current = channelRead;
    Promise.all([
      channelRead,
      fetchTags().catch(() => []),
    ]).then(([fetchedChannels, fetchedTags]) => {
      if (isMounted) {
        setChannels(fetchedChannels.channels);
        setTags(fetchedTags);
        setLoadingRefs(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    void reloadAssets();
  }, [reloadAssets]);

  // A failed re-read keeps the list already shown.
  const reloadChannels = useCallback(() => {
    fetchChannels()
      // The same list again would restart the overlap check, so only a real change replaces it.
      .then((next) => setChannels((current) => (channelsKey(current) === channelsKey(next) ? current : next)))
      .catch(() => {});
  }, []);

  const assetsError = assetsFailure?.say(tr).message ?? null;
  const channelsError = hasChannelsFailed
    ? tr("โหลด Channels ไม่สำเร็จ กรุณาโหลดหน้าใหม่ก่อนบันทึก", "Could not load Channels. Reload the page before you save.")
    : null;

  return {
    channels,
    channelsError,
    channelsRequest,
    tags,
    assets,
    reloadAssets,
    reloadChannels,
    assetsLoading,
    assetsError,
    loadingRefs,
  };
}
