# A Playlist may repeat an Asset

**Status:** accepted · 2026-11-11
**Source:** prod report on Playlist `1d3f46cf…` (Office Tower 6000x910 1 Oct 2026); owner decision the same day
**Related:** `#35` (Add Item drawer), `0060` §5a (per-item overrides)

## Context

The Playlist editor treated `mediaAssetId` as the row's identity: the Add Item drawer hid every Asset
already in the Playlist, `appendItems` dropped repeats, and select, edit, remove, drag and the React
`key` all matched on the Asset id. The database never had that rule: `playlist_items` is unique on
`(playlist_id, position)` only, and `media_playlist_set_items` stores what it is sent.

On prod the Playlist above holds 173 items that use 101 distinct Assets, which is every Asset of its
tenant. The editor then showed "ยังไม่มี media ในคลัง" in the drawer, numbered repeated rows with
the first copy's position, and applied an edit or a remove to every copy of the Asset. The same
Playlist also lost all its thumbnails: the editor asked `POST /media/videos/preview-urls` for 173 ids,
the route caps a request at 100, and the 400 was swallowed.

## Decision

1. **Repeats are allowed.** The drawer lists the whole library; picking an Asset already in the
   Playlist adds another row. Looping the same advert is ordinary signage use.
2. **A row's identity is `DraftItem.key`**, a client-side `crypto.randomUUID()` minted when a row is
   loaded, added or duplicated. It is never sent to the backend; the saved order is still `position`.
   Select, edit, remove, drag, the now-playing marker (from the preview frame's authored
   `itemIndex`) and React keys all use it.
3. **Duplicate** in the row menu inserts a copy, with all its overrides, directly after the row.
4. **`fetchPreviewUrls` de-duplicates ids and signs them in batches of 100**, so every caller is
   safe from the route's cap.
5. **The Add Item drawer signs preview URLs lazily.** Only rows that have scrolled near the viewport
   are asked for (`useSeenIds`), in chunks of 100 that paint as they arrive (`usePreviewUrls`).
   Signing a whole 500-asset library up front took 10–20 s before the first thumbnail.

## Considered and not chosen

- **Keep blocking repeats and fix only the drawer's message.** It leaves the existing 72 repeats on
  prod broken in the editor (shared edits, clashing keys) and contradicts how the Playlist is used.
- **Use a server item id as the key.** The items read returns no id and `set_items` replaces the
  list, so it would mean a backend change for a value only the editor needs.

## Consequences

- Hotfix is frontend-only; no migration.
- The preview handoff carries `key` as an extra field; the preview ignores it.

## Amended 2026-12-11: choose the position and the number of copies

The customer asked to add media at a chosen spot and to add the same media several times in one go
(ClickUp `14ynqxzp1rj`, `14ynqxzp299`). Owner decision the same day, on a clickable prototype:

1. **Advanced, off by default.** The Add Item drawer keeps adding once at the end. Ticking Advanced shows
   the position (1 to count + 1) and the quantity, and names the rows just before and after that spot.
   Replace Media never shows it. Since 2026-12-16 it also takes one Remove on time for the whole batch
   (ADR 0139).
2. **Copies repeat the whole selection.** A and B twice gives A, B, A, B, so one advert does not play back to
   back. A, A, B, B was the other option.
3. **Quantity stops at 100.** A typo guard in the drawer, not a Core limit.
4. **Playlists only.** A Layout Zone still refuses the same media twice and adds on click with no drawer, so
   its quantity is separate work.
