# Plan: YouTube live in Media Workspace (FE)

ClickUp: "FE: หน้าจอ YouTube live" (14ynqxzpdn3) · Core: ADR 0020 in Thunder_Core, routes from Core #554 and #558 (both on develop).

| Phase | Status | Not tested / blocked |
|---|---|---|
| A — kind `web` does not crash; labels and the publish refusal | ✅ #576 on dev · browser on develop: Type "YouTube live", publish refused with the Thai message + "เปิดหน้า Channels" | Now & Next with kind `web`: needs a device that reports `web_v1` |
| B — Media Library: Add YouTube live dialog, card, stat tile, type filter, detail page | ✅ #577 → #579 on dev · browser on develop: tiles, filter, card cover, dialog (channel / non-YouTube / duplicate / duration), add, detail embed + Open in YouTube | "We couldn't find this video" (private / missing) is not shown: Core's check answers `title: null`, so the dialog only asks for a name |
| C — Create Program type YouTube live; Playlist and Layout Zone pickers with duration | ✅ #578 → #579 on dev · browser on develop: Media Picker filter + covers, type "YouTube live", 2 items → 3600 s inputs, 1 item → none; Playlist add → 3600 s; Zone add → cover, no input alone | Publish success: needs a `web_v1` device · Preview stage shows "Preview unavailable" for a YouTube live (no embed in the preview) · Zone with other items + YouTube live not clicked through |

Next: QA on Staging once Core (ADR 0020 routes) ships to prod; release Core before this FE reaches prod, or Add YouTube live answers "We couldn't check this link right now."

Follow-up (new task, not in this card's AC): the editor preview stage (Program wizard, Playlist and Layout editors) shows "Preview unavailable" for a YouTube live; it should play the embed muted, like the Media detail page. ClickUp: "FE: preview ใน editor เล่น YouTube live" (14ynqxzpfvf). 🔄 Draft PR: `PreviewSurface` plays the embed while playing and shows the cover while paused; browser on develop in the Program wizard, Playlist editor and Layout preview.

## Contract (Core, develop)

- `POST /media/youtube-live/check` `{url}` → `{video_id, embed_url, thumbnail_url, title|null, existing: {media_asset_id, title}|null}`. Writes nothing. A channel link or a non-YouTube link → 400.
- `POST /media/youtube-live` `{url, title, duration_seconds?, folder_id?, asset_id?}` → 201 `{media_asset_id, created}`. `title` is required; `duration_seconds` defaults to 3600.
- `GET /media/videos` returns a Web Asset with `kind: "web"`, `url` (the YouTube embed URL) and `file: null`. There is no stored thumbnail: the card derives `i.ytimg.com/vi/<id>/hqdefault.jpg` from the embed URL.
- A Program of type `web` holds Web Assets only. Activating it is refused while any target device lacks `web_v1`: `these channels cannot play web content yet — update their player: <Channel> (group <Group>, player <version>); …`.
- Now & Next and Calendar send `content.kind = "web"` for such a Program.

## Phase A — kind `web` is safe

- `ContentKindIcon`: `web` → `YouTubeLiveIcon`, label "YouTube live"; any kind the map does not know falls back to the globe icon instead of crashing.
- `publish-cause.ts`: cause `channels-no-web` with a Thai message that keeps the Channel, Group and version names; the fix button opens Channels, like `channels-inactive`.
- Program type `web` labelled "YouTube live" on the detail page and the Overview cards (`publicationTypeLabel`).

## Phase B — Media Library

- "Add YouTube live" next to Upload; the dialog checks the link on paste (checking / video OK / channel link refused with the way forward / error) and warns on a duplicate without blocking. Design: artifact "MW: YouTube live — UX/UI".
- Card and detail: thumbnail from `i.ytimg.com` (allow it in `images.remotePatterns`), the YouTube icon when the thumbnail is gone, embed preview, Open in YouTube, title is the only editable field.
- Stat tile and type filter gain YouTube live.

## Phase C — Programs, Playlists, Layouts

- Create Program: type YouTube live picks one Web Asset.
- Playlist and Layout Zone pickers accept Web Assets; duration defaults to 1 hour when the live sits with other items.
