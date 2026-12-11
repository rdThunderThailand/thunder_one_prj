# 0137 — Permanent delete hides a Playlist or Layout that only finished Programs used

Status: accepted (2026-12-11; ClickUp `14ynqxzp0h9`)
**Workspace:** media
**Extends:** ADR 0101 (Permanent delete tombstones every Asset) to Playlists and Layouts
**Amends:** ADR 0121 decision 1 (the `published` check, and which Layouts count for `in_layout`)
**Needs:** a Thunder_Core migration

## Context

The owner's question on 2026-12-11, after testing the new refusal messages on Staging (#552): a
Playlist and a Layout whose Programs have all ended cannot leave Trash, so what is keeping them for?

Facts, read from `origin/develop` (Thunder_Core) and `origin/dev` (thunder_one_prj):

- `media_playlist_permanent_delete` refuses when any `publications.playlist_id` row exists, in any
  status. `media_composition_permanent_delete` does the same for `composition_id`, plus a `snapshots`
  blocker that can only be true when the first one is.
- Only a Draft Program can be deleted (`media_publication_delete`). So once a Program has been
  published, its Playlist or Layout stays in Trash for good.
- What aired does not live in the Playlist or Layout. Publishing copies the items into
  `publication_snapshots` and `publication_snapshot_items`.
- The rows cannot simply be removed: `publications.playlist_id` is `ON DELETE RESTRICT` and
  `publications.composition_id` has no delete action.

What still reads the row of a trashed Playlist or Layout:

| Reader | Uses |
|---|---|
| Playback Proof (`playback_proof_rows`) | name and "In Trash" |
| Program list and detail | name; the detail page also lists the Playlist's current items |
| Duplicate of an ended Playlist Program | copies the Playlist's items into the new draft |
| Duplicate of an ended Layout Program | already refused while the Layout is in Trash |

Two more facts shape the decision:

- A single row's Permanent delete is enabled only when `publication_count === 0`, and Empty Trash
  skips every other Playlist without saying so. Only a batch delete reaches the refusal message.
- The two Trash guards differ. A Playlist is held by a Program whose *stored* status is `draft` or
  `active`; a Layout by one that is a draft or whose *effective* status is `scheduled` or `active`.

## Decision

1. **Finished Programs no longer block Permanent delete.** It is refused only while a Program is a
   draft, or its effective status is `scheduled` or `active`. The rule is the same for Playlists and
   Layouts and is checked again at delete time, under a row lock.
2. **When a Program still refers to the row, Permanent delete tombstones it.** New columns
   `purged_at` and `purged_by` on `media_core.playlists` and `media_core.compositions`. `deleted_at`
   stays set, and so do the name, items and zones.
3. **When no Program refers to it, the row is deleted**, as today.
4. **A tombstone is gone from the library.** It is in neither the list nor Trash, and Restore refuses
   it. There is no undo: Trash is the grace period.
5. **History still resolves.** Playback Proof and the Program pages keep the name. Playback Proof
   labels it `Deleted` instead of `In Trash`, with no link.
6. **A tombstoned Layout no longer holds its Playlists.** A Layout in Trash still does, because it can
   be restored (ADR 0121).
7. **UI.** Permanent delete is enabled for every row, and Empty Trash tries every row. The confirm
   says that play history keeps the name. A refusal names the Programs that block it. The messages
   from #552 that say "kept as history" go away.
8. **Duplicate keeps working.** Duplicating an ended Program whose Playlist is tombstoned copies the
   kept items into the new draft, as it does from Trash today (owner, 2026-12-11). A Layout Program
   still cannot be duplicated while its Layout is in Trash or tombstoned.

## Considered options

- **Refuse Duplicate once the Playlist is tombstoned.** Rejected by the owner: it would match Layouts
  but take away something that works today.
- **Leave it as it is.** Rejected: Trash only grows, and the operator has no way to clear it.
- **Delete the row and clear the Program's reference.** Rejected: the Program loses the name of what
  it played, Playback Proof cannot attribute old plays, and Duplicate breaks.
- **Copy the name into the Program, then delete the row.** Rejected: a backfill and a change to every
  reader for the same result as keeping the row. ADR 0101 rejected it for Assets too.
- **Tombstone every row, as ADR 0101 does.** Rejected: that rule exists because an Asset owns files
  that must be cleaned up. A Playlist or Layout owns none, and a plain delete already works.

## Consequences

- Additive migration: four nullable columns and replaced functions. No backfill. Existing Trash rows
  become deletable; nothing is deleted on its own.
- Core functions to change: both `*_permanent_delete`, both `*_restore`, `media_playlists_list`,
  `media_compositions_library_list` and `media_playback_proof_list`. `media_compositions_list` has no
  Trash filter, but nothing calls it.
- A Playlist in a zone of a tombstoned Layout is tombstoned too: `composition_zones.playlist_id` is
  `ON DELETE RESTRICT`.
- Every replaced function needs its grants checked, and the old signature dropped if it changes.
- Storage does not shrink by itself. Files belong to Assets (ADR 0101).

## Not decided here

- A Playlist whose Program ended by date but is still stored `active` cannot be moved to Trash at all.
  ADR 0121 leaves that case alone, and so does this one.
- `media_playlist_upsert` and `media_playlist_set_items` do not refuse a Playlist in Trash.
