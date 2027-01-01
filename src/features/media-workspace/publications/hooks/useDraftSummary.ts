import type { MediaAsset } from "@/types/domain";
import { useAppLocale } from "@/lib/use-app-locale";
import { decodeMetadata } from "@/features/media-workspace/playlists";
import type { ChannelListItem } from "../../channels/types";
import { toChannelItems } from "../channels-logic";
import { contentEnd, contentEndsAt, untilContentEnds } from "../content-end";
import { compositionZonePlayback } from "../content-info";
import { acceptedAssetKind, canSelectAsset } from "../content-selection";
import { trFor } from "../delivery-copy";
import { useContentSummary } from "../components/edit/use-content-summary";
import { priorities } from "../mock-data";
import { contentTypeText, repeatText, scheduleText, targetText, timezoneText } from "../program-text";
import { formatDmy } from "../schedule";
import { hasAiringLeft, lastAiring } from "../schedule-airing";
import { draftToSchedule, isDraftValid, toStoredSchedule } from "../schedule-preset";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { reachedChannels } from "../target-picker";
import type { PublicationType } from "../types";
import { usePlaylistPreview } from "./usePlaylistPreview";
import { usePublicationStagePreview } from "./usePublicationStagePreview";
import { useWizardProblemTargets } from "./useWizardProblemTargets";

/** The draft in the words steps 3, 4 and 5 show. Call once per step and pass it down: it loads the content. */
export function useDraftSummary(channels: ChannelListItem[], assets: MediaAsset[], refreshKey?: number) {
  const tr = trFor(useAppLocale());
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  const playlistId = usePublicationDraftStore((s) => s.playlistId);
  const compositionId = usePublicationDraftStore((s) => s.compositionId);
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const schedule = usePublicationDraftStore((s) => s.schedule);
  const isMuted = usePublicationDraftStore((s) => s.isMuted);
  const { targets: problemChannels } = useWizardProblemTargets();

  const type = basicInfo.publicationType;
  const isPlaylist = type === "playlist";
  const isLayout = type === "composition";
  const stage = usePublicationStagePreview(assets, true, refreshKey);
  const { playlist, failed: hasPlaylistFailed } = usePlaylistPreview(playlistId, isPlaylist);
  const { summary: picture } = useContentSummary({
    type: type as PublicationType,
    name: null,
    playlistId: isPlaylist ? playlistId : null,
    compositionId: isLayout ? compositionId : null,
    items: isPlaylist || isLayout ? [] : assetItems.map((item) => ({ ...item, transition: item.transition ?? "cut" })),
  });

  const firstAsset = isPlaylist || isLayout ? undefined : assets.find((asset) => asset.id === assetItems[0]?.media_asset_id);
  const firstAssetName = firstAsset ? firstAsset.file?.original_filename ?? firstAsset.title ?? firstAsset.id : null;
  const contentName = isPlaylist
    ? playlist?.name ?? (playlistId ? tr("Playlist ที่เลือก", "The chosen Playlist") : null)
    : isLayout
      ? stage.preview?.contentName ?? (compositionId ? tr("Layout ที่เลือก", "The chosen Layout") : null)
      : firstAssetName && assetItems.length > 1
        ? tr(`${firstAssetName} และอีก ${assetItems.length - 1} รายการ`, `${firstAssetName} and ${assetItems.length - 1} more`)
        : firstAssetName;

  // A deleted Channel is not in the list; its saved name keeps it counted (ADR 0122 rule 17).
  const channelNames = channelIds.map(
    (id) => channels.find((channel) => channel.id === id)?.name ?? problemChannels.find((problem) => problem.id === id)?.name ?? null,
  );
  const groupNames = groupIds.map((id) => groupNamesById[id] ?? id);
  const reached = reachedChannels(channels, { channelIds, groupIds });
  const unlistedCount = channelIds.filter((id) => !channels.some((channel) => channel.id === id)).length;

  const playback = playlist ? decodeMetadata(playlist.metadata).playback : null;
  const volume = playback?.defaultVolume ?? 100;
  // Only a YouTube live and a Playlist can be silent.
  const isSoundOff = type === "web" ? isMuted : isPlaylist && playback?.audioEnabled === false;
  const soundOn = tr("เปิด", "On");
  const playlistSound = playback && (volume === 100 ? soundOn : `${soundOn} ${volume}%`);
  // A picture has no sound; a Layout sets it per Zone.
  const sound = isSoundOff ? tr("ปิด", "Off") : type === "web" || type === "video" ? soundOn : isPlaylist ? playlistSound : null;
  const repeat = repeatText(playback?.repeat, tr);

  const zones =
    stage.preview && stage.branch !== "media"
      ? compositionZonePlayback(stage.preview, Object.fromEntries(assets.map((asset) => [asset.id, asset])))
      : null;

  // Offline includes a Channel without a Player, the same reading as the Channel list.
  const reachedItems = toChannelItems(reached);
  const stored = isDraftValid(schedule) ? draftToSchedule(schedule) : null;
  const typed = stored ? null : toStoredSchedule(schedule);
  const ended = typed && !hasAiringLeft(typed) ? typed : null;
  const end = ended && lastAiring(ended);
  const shown = stored ?? (end ? ended : null);
  // Every item has a Remove on time, so the Program ends with its content (ADR 0139 §7).
  const emptiesAt = stage.preview ? contentEndsAt(stage.preview.zones) : null;
  const emptied = stored ? contentEnd(stored, emptiesAt) : null;

  return {
    name: basicInfo.name,
    type,
    typeText: contentTypeText(type, tr),
    contentName,
    picture,
    stage,
    /** A Playlist is one Zone; null for loose media, which has no loop length, and while loading. */
    zones,
    /** Loop length per Zone for the sync-phase check: undefined while loading, null when there is none. */
    zoneSeconds: stage.loading ? undefined : (zones?.map((zone) => zone.seconds) ?? null),
    playlistId,
    compositionId,
    playlist,
    hasPlaylistFailed,
    playback,
    /** The picked asset no longer fits the chosen type (the type was changed after picking). */
    isMismatch: !!firstAsset && acceptedAssetKind(type) !== null && !canSelectAsset(type, firstAsset),
    firstAsset,
    channelNames,
    target: targetText(channelNames, groupNames, channels.length > 0 ? reached.length + unlistedCount : null, tr),
    reached,
    screens: { total: reachedItems.length, offline: reachedItems.filter((channel) => channel.status === "offline").map((channel) => channel.name) },
    schedule: stored,
    /** `schedule` cut where the content runs out: overlaps are read and drawn against it. Whole when it never airs. */
    airedSchedule: stored && !emptied?.isBeforeStart ? untilContentEnds(stored, emptiesAt) : stored,
    /** Also for a schedule that is over; `schedule` is null then. */
    scheduleText: shown ? scheduleText(shown, emptied, tr) : null,
    contentEnd: emptied,
    endedAt: end ? `${formatDmy(end.date)} ${end.time}` : null,
    timezoneText: timezoneText(schedule.timezone, tr),
    sound,
    isSoundOff,
    repeat,
    /** Set per Program for a YouTube live only. */
    isMuted: type === "web" ? isMuted : null,
    priority: priorities.find((priority) => priority.id === basicInfo.priorityId) ?? priorities[1],
  };
}

export type DraftSummary = ReturnType<typeof useDraftSummary>;
