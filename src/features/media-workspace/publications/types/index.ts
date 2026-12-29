export const PUBLICATION_TYPES = [
  "image",
  "video",
  "playlist",
  "html",
  "dynamic",
  "composition",
  "web",
] as const;

export type PublicationType = (typeof PUBLICATION_TYPES)[number];

export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export type Priority = (typeof PRIORITIES)[number];

// Shared with playlists — the shapes live in src/types/domain.ts.
export type { Campaign, MediaAsset, Tag, PlaylistItem, PlaylistDetail } from "@/types/domain";
export type { PublishJobStatus } from "@/types/domain";
import type { PublishJobStatus } from "@/types/domain";
import type { PublicationDriftCheck } from "../publication-drift";

export type BasicInfoForm = {
  name: string;
  description?: string;
  publication_type?: PublicationType;
  priority?: Priority;
  tags?: string[];
  playlist_id?: string;
  composition_id?: string;
  metadata?: Record<string, unknown>;
};

export type Publication = {
  id?: string;
  publication_id?: string;
  name?: string;
  description?: string;
  campaign_id?: string;
  publication_type?: PublicationType;
  priority?: Priority;
  language?: string;
  tags?: string[];
  playlist_id?: string;
  composition_id?: string;
  status?: string;
  revision?: number;
  created_at?: string;
  updated_at?: string;
};

export type PublicationListItem = {
  id: string;
  name: string;
  /** Stored operator intent: draft | active | cancelled (docs/adr/0004). */
  status: string;
  /** Clock-aware lifecycle for display: adds scheduled | ended. Read this to
   * answer "what phase is this in"; read `status` for "was it activated". */
  effective_status?: string;
  /** The latest Schedule's window and zone — null when the Publication has no Schedule.
   * `timezone` is what "today" must be evaluated in (docs/adr/0065 §3). */
  starts_at?: string | null;
  ends_at?: string | null;
  /** The same Schedule's rule; null without a Schedule, absent from an older Core. */
  recurrence?: Recurrence | null;
  /** When the media runs out, every item having a Remove on time (ADR 0139); absent from an older Core. */
  content_ends_at?: string | null;
  timezone?: string | null;
  /** Targets split by kind, so a row reads `X Channels · Y Devices` rather than
   * counting Devices as Channels. Absent only against a backend older than ADR 0065 §3. */
  target_summary?: { channels: number; devices: number };
  publication_type: PublicationType;
  priority: Priority;
  language?: string;
  campaign_id?: string;
  campaign_name?: string;
  playlist_id?: string;
  composition_id?: string;
  composition_name?: string;
  item_count: number;
  tags: string[];
  /** Who created the draft — null for rows created before this field existed. */
  created_by?: { id: string; display_name: string } | null;
  created_at?: string;
  updated_at?: string;
  /** Server-computed badge (docs/adr/0080 "Display status") — display it, never recompute. */
  display_status?: PublicationDisplayStatus;
  /** Playlist or Layout name. */
  content_name?: string | null;
  /** Signed for 1 h by the route; null for Layout rows (no cover exists) and empty Playlists. */
  thumbnail_url?: string | null;
  next_airing_at?: string | null;
  /** When it was last published, and when the current airing opened (null while none is open). A Core before
   * 2026-12-17 sends neither. */
  activated_at?: string | null;
  opened_at?: string | null;
  /** From the newest Job only; null for a Program that never had one. */
  delivery?: PublicationListDelivery | null;
};

export const DISPLAY_STATUSES = ["draft", "publishing", "failed", "scheduled", "live", "ended"] as const;

export type PublicationDisplayStatus = (typeof DISPLAY_STATUSES)[number];

/** ADR 0104: a filter value only. Core never returns it as a row's `display_status`. */
export const NOT_ENDED_FILTER = "not_ended";

export type PublicationListDelivery = {
  total: number;
  stage3_done: number;
  offline: number;
  /** Online screens that have not started yet. A Core before ADR 0104 amendment 2 does not send it. */
  waiting?: number;
  failed: number;
  /** Online screens that show another Program now, null when there are none; absent on an older Core. */
  outranked?: DeliveryOutranked | null;
};

export type DeliveryOutranked = {
  screens: number;
  /** How many of them are in `waiting` too. */
  waiting: number;
  /** False when at least one of them was taken by a Program that is only as important, but newer. */
  is_more_important: boolean;
  /** Null when the screens show different Programs. */
  name: string | null;
  closes_at: string | null;
};

export const LIST_SORTS = ["updated_desc", "name_asc", "starts_desc", "created_desc"] as const;

export type PublicationListSort = (typeof LIST_SORTS)[number];

/** Query for `GET /media/publications` (BE-1). `limit` omitted = every row, for the old callers. */
export type PublicationListParams = {
  display_status?: PublicationDisplayStatus | typeof NOT_ENDED_FILTER;
  channel_id?: string;
  group_id?: string;
  tag_id?: string;
  search?: string;
  sort?: PublicationListSort;
  page?: number;
  limit?: number;
};

export type PublicationsPage = {
  publications: PublicationListItem[];
  /** After every filter, including the badge. */
  total: number;
  /** Ignores only `display_status`, so the KPI cards stay put while a badge filter is on. */
  counts_by_status: Record<PublicationDisplayStatus, number>;
};

/** Per-file ack detail, keyed by media_asset_id. Diagnostic only — see migration 084. */
export type FileStatusEntry = {
  status: "downloading" | "delivered" | "playing" | "failed";
  error?: string | null;
  acked_at: string;
  /** Device-clock evidence from the success-only Publication download report. */
  reported_at?: string | null;
  /** Local cache filename, not the original uploaded filename. */
  file_name?: string | null;
  /** Actual bytes on the device after download/cache reuse. */
  file_size?: number | null;
  /** Echo of the checksum supplied by the player jobs response. */
  checksum?: string | null;
  /** False with a null checksum means verification was unavailable, not failed. */
  verified?: boolean;
  /** True = fetched this attempt; false = an existing cache entry was reused. */
  downloaded?: boolean;
  delivery_attempt?: number;
};

export type PublicationPlaybackWindow = {
  state: "before" | "open" | "between" | "ended";
  opened_at: string | null;
  closes_at: string | null;
  next_opens_at: string | null;
};

/** Per-device delivery status. Populated only after activation. */
export type PublicationDeliveryTarget = {
  device_id: string;
  device_name?: string | null;
  status?: PublishJobStatus | null;
  attempt_count?: number | null;
  error_message?: string | null;
  acked_at?: string | null;
  updated_at?: string | null;
  file_statuses?: Record<string, FileStatusEntry>;
  retry_count?: number | null;
  last_retried_at?: string | null;
  last_heartbeat_at?: string | null;
  status_level?: "online" | "warning" | "offline";
  /** Group name(s) this target was reached through, frozen at activation (ADR 0074 §6).
   *  Absent/empty means the Publication targeted this device directly. */
  via_groups?: string[];
  /** The Player's own heartbeat report, e.g. `"Downloading: 45%"`. Absent from a Core that does not
   *  return the Player's status yet (ADR 0138 decision 13). */
  sync_status?: string | null;
  /** When the Player sent `sync_status` and the disk figures below. */
  player_status_at?: string | null;
  storage_free_bytes?: number | null;
  storage_total_bytes?: number | null;
  /** What the Player has downloaded of this Program, as it sent it; null or absent when it reports none (ADR 0141). */
  download?: { files_done?: unknown; files_total?: unknown; bytes_done?: unknown; bytes_total?: unknown } | null;
  /** The Program this screen shows instead, null when it shows this one; absent on an older Core. `status` cannot say it: a
   *  Player answers "playing" once and never takes it back. */
  outranked_by?: OutrankedBy | null;
};

export type OutrankedBy = {
  publication_id: string;
  name: string;
  /** False when it is only as important, but newer: a screen does not share its time with a Layout. */
  is_more_important: boolean;
  /** When its hours close; null when it airs all day. */
  closes_at: string | null;
};

export type PublicationDetail = {
  id: string;
  name: string;
  description?: string;
  campaign_id?: string;
  publication_type: PublicationType;
  priority: Priority;
  language?: string;
  metadata?: Record<string, unknown>;
  /** Stored operator intent: draft | active | cancelled (docs/adr/0004). */
  status: string;
  /** Clock-aware lifecycle for display: adds scheduled | ended. */
  effective_status?: string;
  /** ADR 0080 badge, computed by `media_publication_get`. Absent only on a Core that predates it. */
  display_status?: PublicationDisplayStatus;
  /** Optimistic-lock counter — bumped on every draft write (docs/adr/0003). */
  revision?: number;
  playlist?: { id: string; name: string } | null;
  /** Set only for publication_type = 'composition' (ADR 0049 §5, §12). */
  composition?: { id: string; name: string; status: string } | null;
  /** Recorded-vs-live revisions of the airing snapshot; null for a Publication that is not live
   *  and for a flat one with nothing recorded. Compare with `publicationDrift` (ADR 0049 §11). */
  drift_check?: PublicationDriftCheck | null;
  tags: string[];
  created_at?: string;
  /** Absent on a backend that does not return it; the Edit page then shows a dash. */
  updated_at?: string;
  activated_at?: string;
  /** Set only when status is cancelled (migration 067) — the delivery-progress "completed at"
   * for a Cancelled result reads this since no target activity marks a cancellation. */
  cancelled_at?: string | null;
  job_status?: string;
  /** Who pressed publish — null for publications activated before ADR 0005. */
  published_by?: { id: string; display_name: string } | null;
  /** Who created the draft — null for rows created before this field existed. */
  created_by?: { id: string; display_name: string } | null;
  /** Delivery status per device — populated only after activation. */
  targets?: PublicationDeliveryTarget[];
  /** The publication's own targets, saved in step 3. */
  publication_targets?: PublicationTarget[];
  /** The schedule saved in step 4 (null on a draft that hasn't reached it). */
  schedule?: PublicationSchedule | null;
  /** Recurrence-aware current/next playback window, derived by the backend. */
  playback_window?: PublicationPlaybackWindow | null;
  /** As on the list row. */
  content_ends_at?: string | null;
};

export type PublicationTarget = {
  target_type: "channel" | "device" | "group";
  channel_id?: string | null;
  device_id?: string | null;
  group_id?: string | null;
  name?: string | null;
  /** Channel targets only (ADR 0122 rule 17); absent from a Core that predates it. */
  status?: string | null;
  /** Channel and Group targets (ADR 0122 rule 17, ADR 0132 rule 8); absent from an older Core. */
  deleted?: boolean;
};

export type ContentItem = {
  media_asset_id: string;
  position: number;
  duration_seconds?: number | null;
  transition?: string;
};

// --- Step 4: Schedule -------------------------------------------------------

/** `{}` = one-time. Monthly skips a day a month does not have (Thunder_Core ADR 0012). */
export type Recurrence =
  | Record<string, never>
  | { freq: "weekly"; days: number[]; daily_start: string; daily_end: string }
  | { freq: "monthly"; month_days: number[]; daily_start: string; daily_end: string }
  /** Custom days (Thunder_Core ADR 0014): local "YYYY-MM-DD" dates in `timezone`, stored sorted and unique. */
  | { freq: "dates"; dates: string[]; daily_start: string; daily_end: string };

/** Persisted schedule, as returned by set_schedule and media_publication_get. */
export type PublicationSchedule = {
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  recurrence: Recurrence;
};

/** The payload sent to PUT /media/publications/:id/schedule. */
export type SchedulePayload = {
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  recurrence: Recurrence;
};

/** One overlapping active publication, from POST /media/publications/conflicts. */
export type ScheduleConflict = {
  publication_id: string;
  name: string;
  status: string;
  starts_at: string;
  ends_at: string | null;
  screens: string[];
  priority: Priority;
  /** If this draft is published, does it fully suppress this conflict (override wins)? */
  would_suppress: boolean;
  /** If this draft is published, is it the one suppressed for the overlap (override loses)? */
  would_be_suppressed: boolean;
  /**
   * Equal priority, shared Media Device, and either side carries a Composition — the two cannot
   * share a screen, so publishing is refused rather than merged (ticket 09, ADR 0044 §8).
   */
  blocks: boolean;
  /** ADR 0135 Part 2: the conflicting Program's Zone loop lengths, schedule zone and Players.
   *  Optional because a Core that predates them omits all four. */
  zones?: { loop_duration_ms: number }[];
  recurrence?: Recurrence;
  timezone?: string;
  device_ids?: string[];
};

export type DraftAssetItem = {
  media_asset_id: string;
  /** Seconds on screen. Images default to 10 and are user-editable; videos stay null
   *  so the backend falls back to the file's own duration. */
  duration_seconds: number | null;
  transition?: "cut" | "fade";
};
