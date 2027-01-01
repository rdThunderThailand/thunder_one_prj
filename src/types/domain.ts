// Shared domain entity types, used by 2+ features. Mirrors the glossary in
// CONTEXT.md at the repo root — keep both in sync when either changes.

export type MediaDeviceHealth = "online" | "warning" | "offline";

// Publication's own lifecycle status — separate from Publish Job delivery
// status. See CONTEXT.md: "Publication".
export type PublicationLifecycleStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "ended"
  | "cancelled";

// Per-target delivery status — one row per Publish Job x Device. See
// CONTEXT.md: "Publish Job". Mirrors media_core.publish_job_targets.status
// (Thunder_Core migration 091 added "delivered").
export type PublishJobStatus =
  | "pending"
  | "downloading"
  | "delivered"
  | "playing"
  | "failed";

// Campaign, Tag and Asset are read by both publications and playlists — the API shapes
// live here so neither feature has to import from the other.

export type Campaign = {
  id: string;
  name: string;
  status?: string;
  starts_at?: string;
  ends_at?: string;
  brand_id?: string;
  brand_name?: string;
};

export type Tag = {
  id: string;
  name: string;
  usage_count?: number;
};

/** ADR 0070: what the intake probe concluded about a video's codec profile. `unsupported_profile`
 *  and `unreadable` register the Asset `failed`; `unverified_preset` (e.g. H.264 Main) registers
 *  `ready` with a caveat; `supported` (Baseline) is the plain happy path. */
export type ProbeVerdict = {
  code: "supported" | "unverified_preset" | "unsupported_profile" | "unreadable";
  profile?: string | null;
};

/** ADR 0071: whether a converted, player-compatible file exists for this Asset.
 *  `probe_verdict` keeps describing the source; `present` says whether that finding is
 *  still unresolved or a compatible Rendition is now being served instead. */
export type Rendition = { present: boolean; file_size_bytes?: number | null };

export type MediaAsset = {
  id: string;
  title?: string;
  status?: string;
  // "web" = a YouTube live (ADR 0020): no `file`, `url` is the YouTube embed URL.
  kind?: "video" | "image" | "web";
  url?: string | null;
  approval_status?: string;
  language?: string;
  duration_seconds?: number | null;
  width?: number;
  height?: number;
  codec?: string;
  probe_verdict?: ProbeVerdict | null;
  rendition?: Rendition | null;
  folder_id?: string | null;
  thumbnail_storage_key?: string | null;
  tags?: Tag[];
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  created_by?: Creator;
  file?: {
    id?: string;
    original_filename?: string;
    mime_type?: string;
    file_size_bytes?: number;
    checksum?: string;
  };
};

/** ADR 0091: where one Asset is used. Trashed Playlists/Layouts and ended Programs are not Usage. */
export type AssetUsageRef = { id: string; name: string };

export type AssetUsage = {
  playlists: AssetUsageRef[];
  layouts: Array<AssetUsageRef & { viaPlaylists: AssetUsageRef[] }>;
  programs: Array<AssetUsageRef & {
    status: "draft" | "scheduled" | "active";
    startsAt: string | null;
    endsAt: string | null;
    onAir: boolean;
  }>;
  /** Playlists using the Asset as cover — informational, never a blocker. */
  coverOf: AssetUsageRef[];
  /** In Trash, so not Usage, but they hold the Asset again once recovered. Absent from an older Core. */
  trashedPlaylists?: AssetUsageRef[];
  trashedLayouts?: AssetUsageRef[];
  /** Broadcast history: a Publish Job snapshot or playback log names the Asset. */
  history: boolean;
};

/** What stopped a Permanent delete. Unlike Usage this keeps trashed and ended references. */
export type AssetDeleteBlockers = {
  playlists: AssetUsageRef[];
  layouts: AssetUsageRef[];
  programs: Array<AssetUsageRef & { status: string }>;
  history: boolean;
};

/** `deleted` is absent when an older Core route that ignores the RPC result answers. */
/** Where one Asset's conversion stands. `status` is the Asset's, and `job_status` is null once no job is open. */
export type TranscodeStatus = {
  asset_id: string;
  status: string;
  job_status: "queued" | "running" | null;
  queue_position: number | null;
  progress_pct: number | null;
  estimated_start_seconds: number | null;
};

export type PermanentDeleteResult = { deleted?: boolean; blockers?: AssetDeleteBlockers };

export type ContentFolder = {
  id: string;
  parent_id: string | null;
  name: string;
  created_at?: string;
};

export type MediaAssetPage = {
  items: MediaAsset[];
  total: number;
  page: number;
  page_size: number;
  stats: { total: number; images: number; videos: number };
};

// Playlist read shapes — moved here from features/playlists so
// src/lib/api/media-api.ts (which never imports from a feature) can host the
// read calls (`fetchPlaylist`, `fetchPlaylists`) both publications and
// playlists use. features/playlists/types re-exports these; write-side
// concerns (metadata sub-shapes, draft shapes) stay feature-local.

/** The only transitions a screen understands — `playlist_items.transition` is
 *  `CHECK (transition IN ('cut','fade'))`. Slide/Wipe from the mockup do not exist. */
export const TRANSITIONS = ["cut", "fade"] as const;
export type Transition = (typeof TRANSITIONS)[number];

export const PLAYLIST_STATUSES = ["draft", "active", "inactive"] as const;
export type PlaylistStatus = (typeof PLAYLIST_STATUSES)[number];

/** `{id, display_name}` or null — same shape publications uses (migrations 077/079). */
export type Creator = { id: string; display_name: string } | null;

export type PlaylistItem = {
  media_asset_id: string;
  title?: string;
  file_deleted?: boolean;
  position: number;
  duration_seconds?: number | null;
  transition?: Transition;
  /** Per-item overrides — #37. Null/absent means inherit the playlist default. */
  transition_duration_seconds?: number | null;
  fit?: "fit" | "fill" | "stretch" | null;
  background_color?: string | null;
  notes?: string | null;
  /** ADR 0139: the instant the item leaves the Playlist. Null/absent = it stays. */
  remove_at?: string | null;
};

export type PlaylistListItem = {
  id: string;
  name: string;
  status: PlaylistStatus;
  item_count: number;
  /** The playlist's folder, or `null`/absent for Uncategorized — Thunder_Core #38.
   *  Optional for deploy ordering: absent renders as Uncategorized. */
  folder_id?: string | null;
  deleted_at?: string | null;
  created_at?: string;
  metadata?: Record<string, unknown>;
  cover_asset_id?: string | null;
  created_by?: Creator;
  /** Added by Thunder_Core migration 097 — optional so a frontend deploy that lands
   *  ahead of the backend renders "—" instead of crashing. */
  updated_at?: string;
  total_duration_seconds?: number;
  /** Publications pointing at this playlist, any status — Thunder_Core migration 098.
   *  Optional for the same deploy-ordering reason as the fields above; when it is
   *  missing the display status falls back to the stored `status`. */
  publication_count?: number;
  in_use_count?: number;
  /** Distinct `media_assets.kind` values held by the playlist's items — Thunder_Core
   *  migration 20260902160000. Optional for the same deploy-ordering reason; absent or
   *  empty renders the list's Type column as "—". */
  item_kinds?: ("video" | "image" | "web")[];
  /** Against the tenant's one shared vocabulary (`media_core.tags`), not
   *  `metadata.info.tags` — Thunder_Core #41 / ADR 0060 §8. Optional for the same
   *  deploy-ordering reason; absent renders as no chips. */
  tags?: Tag[];
};

export type PlaylistDetail = {
  id: string;
  name: string;
  status: PlaylistStatus;
  items: PlaylistItem[];
  revision: number;
  /** Phase 2 fields — absent until the get RPC is extended. */
  metadata?: Record<string, unknown>;
  created_by?: Creator;
  /** Publications pointing at this playlist, any status — Thunder_Core migration 098. */
  publication_count?: number;
  in_use_count?: number;
};
