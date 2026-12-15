# Plan: YouTube live in Media Workspace (FE)

ClickUp: "FE: หน้าจอ YouTube live" (14ynqxzpdn3) · Core: ADR 0020 in Thunder_Core, routes from Core #554 and #558 (both on develop).

| Phase | Status | Not tested / blocked |
|---|---|---|
| A — kind `web` does not crash; labels and the publish refusal | ✅ #576 on dev · browser on develop: Type "YouTube live", publish refused with the Thai message + "เปิดหน้า Channels" | Now & Next with kind `web`: ✅ 2026-12-15 on develop with the simulated `web_v1` device TestAsset01 (row "YouTube live", no crash; Calendar block renders) |
| B — Media Library: Add YouTube live dialog, card, stat tile, type filter, detail page | ✅ #577 → #579 on dev · browser on develop: tiles, filter, card cover, dialog (channel / non-YouTube / duplicate / duration), add, detail embed + Open in YouTube | "We couldn't find this video" (private / missing) is not shown: Core's check answers `title: null`, so the dialog only asks for a name |
| C — Create Program type YouTube live; Playlist and Layout Zone pickers with duration | ✅ #578 → #579 on dev · browser on develop: Media Picker filter + covers, type "YouTube live", 2 items → 3600 s inputs, 1 item → none; Playlist add → 3600 s; Zone add → cover, no input alone | Publish success: ✅ 2026-12-15 via TestAsset01 (activate 200; its job slot is `kind: "web"`, embed `url` with `mute=1`, `duration_seconds: null`) · Preview: ✅ #581 · Zone with image + video + YouTube live: ✅ 2026-12-15 on develop (Layout `zz-yt-zone-mix-1215`: 3600 s input, total follows edits, reorder, preview, saved as 10 / null / 120) · Playback on a real screen: waits for the player team's `web_v1` build |

Next: the real-screen test on develop waits for the player team's build that reports `web_v1` (owner chose to hold Staging until then, 2026-12-15). Then Core + FE to Staging for QA. Release Core before this FE reaches prod, or Add YouTube live answers "We couldn't check this link right now."

Follow-ups (each its own ClickUp card, Media list):

- ✅ Editor preview plays the embed muted, cover while paused — "FE: preview ใน editor เล่น YouTube live" (14ynqxzpfvf), #581.
- ✅ Add YouTube live drops the Default duration field; Media detail says "Set in each Playlist" — "FE: เอาช่อง Default duration ออกจาก Add YouTube live" (14ynqxzpg40), #582.
- ⬜ "Core: รู้ว่า YouTube เป็น live หรือคลิป และความยาวคลิป" (14ynqxzpg42): YouTube Data API at check/create; a clip stores its length, a live stores null. Waits for an API key owner; amends ADR 0020 §6.
- ⬜ "FE: แสดง Live / ความยาวคลิปของ YouTube" (14ynqxzpg43): after the Core card.
- 🔄 "Channel detail: บอกเวอร์ชัน player และสิ่งที่เครื่องเล่นได้/ไม่ได้" (14ynqxzpg32), v1.7.0: Core 14ynqxzpg34 (`player.app_version` + raw `capabilities`, sent wherever Core returns a Channel), FE 14ynqxzpg3e. Built 2026-12-15, not merged. Release Core first; on an older Core the row is hidden.
- 🔄 Bug "Layout Zone ที่เหลือ YouTube live ตัวเดียว แสดงเวลาขัดกัน" (14ynqxzpk7y, Low): Draft PR #584 shows "Until the schedule ends" instead of a length. Open for the player team: Core still sends the Zone's `loop_duration_seconds` from the stored duration.
- 🔄 Bug "Now & Next: คอลัมน์ Content ขึ้น "pub:<id>" แทนชื่อคลิป" (14ynqxzpfzz, Low), v1.7.0: fixed in Core only. One item gives its title; several items give `content_name: null`, and the screens fall back to the Program name or the content kind. Built 2026-12-15, not merged.
- 🔄 "ตั้งค่าเสียงของ YouTube live ตอนสร้าง Program" (14ynqxzpkfg), v1.7.0: Audio checkbox in wizard step 3 and on the Edit page, muted unless ticked, stored in `metadata.playback.muted` (Publish Changes sends `muted`). Layout uses "Mute this Zone"; a Playlist Program stays muted. Built 2026-12-15 on the current layout, not merged. Release Core first: an older Core ignores `muted` on Publish Changes.
- ⬜ "ปรับหน้าสร้าง Program ให้อ่านง่ายขึ้น (ขั้น 3, 4, 5)" (14ynqxzpp51): waits for the PO's decision; nothing built.

## Contract (Core, develop)

- `POST /media/youtube-live/check` `{url}` → `{video_id, embed_url, thumbnail_url, title|null, existing: {media_asset_id, title}|null}`. Writes nothing. A channel link or a non-YouTube link → 400.
- `POST /media/youtube-live` `{url, title, duration_seconds?, folder_id?, asset_id?}` → 201 `{media_asset_id, created}`. `title` is required; `duration_seconds` defaults to 3600 (ThunderOne stopped sending it in #582).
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
