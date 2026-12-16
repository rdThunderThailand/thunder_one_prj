import { fetchPlaylist, requestApi } from "@/lib/api/media-api";
import { decodeMetadata, encodeMetadata } from "../metadata";
import type { MediaFit, PlaylistProgram, PlaylistStatus, PlayMode, Transition } from "../types";

// Reads (fetchPlaylist, fetchPlaylists) live in src/lib/api/media-api.ts — see
// docs/adr/0020 — since publications reads playlists too and a feature service
// isn't a legal import target from outside the feature. Re-exported here so
// existing call sites in this feature keep working unchanged.
export { fetchPlaylist, fetchPlaylists } from "@/lib/api/media-api";

export type UpsertPlaylistInput = {
  name: string;
  status?: PlaylistStatus;
  metadata?: Record<string, unknown>;
  playlistId?: string | null;
  /** Only meaningful on an update — a fresh draft (POST) has no revision to
   *  race against yet. `media_playlist_upsert` skips the check when omitted. */
  expectedRevision?: number | null;
  /** Only sent on create: an update already addresses the row by id and
   *  never needs a dedupe key. */
  idempotencyKey?: string;
  /** Create-only, and only ever 'inline' — a Composition Zone's picked-assets playlist
   *  (ADR 0049 §3). The backend fixes `kind` at creation; an update never resends it. */
  kind?: "inline";
};

export async function upsertPlaylist(
  input: UpsertPlaylistInput
): Promise<{ playlist_id: string; revision: number }> {
  const body: Record<string, unknown> = { name: input.name.trim() };
  if (input.status) body.status = input.status;
  if (input.metadata) body.metadata = input.metadata;

  if (input.playlistId) {
    if (input.expectedRevision != null) body.expected_revision = input.expectedRevision;
    return requestApi("PATCH", `/media/playlists/${input.playlistId}`, body);
  }
  if (input.idempotencyKey) body.idempotency_key = input.idempotencyKey;
  if (input.kind) body.kind = input.kind;
  return requestApi("POST", "/media/playlists", body);
}

/** What `PUT /{id}/items` accepts — `duration_seconds` and the four #37 override fields are
 *  omitted (not null) to let the backend fall back to the playlist default / asset duration. */
export type PlaylistItemPayload = {
  media_asset_id: string;
  position: number;
  duration_seconds?: number;
  transition?: Transition;
  transition_duration_seconds?: number;
  fit?: MediaFit;
  background_color?: string;
  notes?: string;
  /** ISO datetime with offset (ADR 0139); omitted when the item has none. */
  remove_at?: string;
};

/**
 * There is no duplicate endpoint for playlists (publications have one, playlists never
 * needed it until now) — the copy is composed from the two writes the wizard already
 * makes. It lands as a draft on purpose: if the items call fails, a half-copied playlist
 * is unfinished rather than something a screen could pick up.
 */
export async function duplicatePlaylist(
  sourceId: string,
  name: string
): Promise<{ playlistId: string; itemsCopied: boolean }> {
  const source = await fetchPlaylist(sourceId);
  const { playlist_id } = await upsertPlaylist({
    name,
    status: "draft",
    metadata: source.metadata,
    idempotencyKey: crypto.randomUUID(),
  });

  if (source.items.length === 0) return { playlistId: playlist_id, itemsCopied: true };

  try {
    await setPlaylistItems(
      playlist_id,
      [...source.items]
        .sort((a, b) => a.position - b.position)
        .map((item, index) => ({
          media_asset_id: item.media_asset_id,
          position: index,
          // Omitted, not null: that is how the backend is told to fall back to the
          // asset's own duration / playlist defaults.
          ...(item.duration_seconds != null ? { duration_seconds: item.duration_seconds } : {}),
          transition: item.transition,
          ...(item.transition_duration_seconds != null
            ? { transition_duration_seconds: item.transition_duration_seconds }
            : {}),
          ...(item.fit ? { fit: item.fit } : {}),
          ...(item.background_color ? { background_color: item.background_color } : {}),
          ...(item.notes ? { notes: item.notes } : {}),
          ...(item.remove_at ? { remove_at: item.remove_at } : {}),
        }))
    );
    return { playlistId: playlist_id, itemsCopied: true };
  } catch {
    return { playlistId: playlist_id, itemsCopied: false };
  }
}

/**
 * Move to Trash — soft delete (Thunder_Core #40). The RPC refuses while a `draft` or
 * `active` publication points at the playlist, naming it, so a caller must surface that
 * message — `classifyApiError` words it. Reversible via `restorePlaylist`.
 */
/** Changes only the Playlist's play mode (Program Edit Schedule, plan §2 FE-E); every other metadata
 *  field is written back unchanged. Refused with a revision conflict if the Playlist moved meanwhile. */
export async function setPlaylistPlayMode(id: string, playMode: PlayMode): Promise<void> {
  const playlist = await fetchPlaylist(id);
  const metadata = decodeMetadata(playlist.metadata);
  await upsertPlaylist({
    playlistId: id,
    name: playlist.name,
    metadata: encodeMetadata({ ...metadata, playback: { ...metadata.playback, playMode } }),
    expectedRevision: playlist.revision,
  });
}

/** Every Program that holds the playlist, directly or through a Layout (ADR 0121), any status. */
export async function fetchPlaylistPrograms(id: string): Promise<PlaylistProgram[]> {
  const result = await requestApi<{ programs: PlaylistProgram[] }>("GET", `/media/playlists/${id}/programs`);
  return result.programs;
}

export async function deletePlaylist(id: string): Promise<void> {
  await requestApi<unknown>("DELETE", `/media/playlists/${id}`);
}

/** Replaces the playlist's items wholesale — positions must already be 0-based and dense. */
export async function setPlaylistItems(
  id: string,
  items: PlaylistItemPayload[]
): Promise<{ item_count?: number; revision?: number }> {
  return requestApi("PUT", `/media/playlists/${id}/items`, { items });
}
