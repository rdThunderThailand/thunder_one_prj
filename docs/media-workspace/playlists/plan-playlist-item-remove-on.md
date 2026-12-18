# Plan: Playlist item "Remove on" (ADR 0139)

Decision: [ADR 0139](../../adr/0139-a-playlist-item-leaves-on-its-remove-on-time.md) ·
UI: [spec-playlist-item-remove-on-ui.md](spec-playlist-item-remove-on-ui.md) ·
ClickUp [14ynqxzkrh9](https://app.clickup.com/t/14ynqxzkrh9)

## สถานะ (2026-12-17)

| เฟส | งาน | สถานะ | ยังไม่เทส / ติดอะไร |
|---|---|---|---|
| 0 | ADR + plan + UI spec | ✅ | รีวิวแล้ว 1 รอบ · เจ้าของเคาะครบแล้ว |
| 1 | Core: migration + route | ✅ | [Thunder_Core#581](https://github.com/rdThunderThailand/Thunder_Core/pull/581) merge แล้ว · function 11 ตัวบน develop ตรงกับไฟล์ |
| 2 | Frontend: Playlist editor | ✅ | [#606](https://github.com/rdThunderThailand/thunder_one_prj/pull/606) merge เข้า `dev` แล้ว (2026-12-16) |
| 3 | เทสบน develop ครบเส้น | ✅ | ผ่านกับจอจำลอง · จอจริงและจอออฟไลน์ข้ามเวลา QA เทสบน Staging แล้ว (17 ธ.ค.) |
| 4 | Staging → QA → prod | 🔄 | QA ตอบ 17 ธ.ค.: เช็กลิสต์ 7 ข้อ ผ่าน 6 ผ่านบางส่วน 1 (ยังไม่เห็นการตัดสื่อที่กำลังเล่นอยู่บนจอจริง) · prod ต้องขออนุมัติ และ Core ต้องขึ้นก่อน |
| 5 | ตั้งวันนำออกให้ทั้งชุดตอน Add Item | ✅ | โค้ดเสร็จ · เทสบน develop ผ่าน 14 ข้อ รวมสื่อหลุดออกเองตามเวลา · ใช้การ์ดเดิม ขึ้นรอบ v1.8.0 ด้วยกัน · อยู่บน Staging แล้ว |
| 6 | แก้บั๊ก 4 ข้อที่ QA แจ้ง 17 ธ.ค. (ดู Amendments ใน ADR 0139) | ✅ | [Thunder_Core#594](https://github.com/rdThunderThailand/Thunder_Core/pull/594) และ [#620](https://github.com/rdThunderThailand/thunder_one_prj/pull/620) ขึ้น Staging แล้ว (Core#597, #621) · เดินเว็บบน Staging ผ่าน · Staging Screen 04 ออฟไลน์ จึงยังไม่เห็นบนจอจริง |
| 7 | หน้ารายการ Programs และหน้า Detail บอกเวลาที่สื่อหมดแทน "ไม่มีวันจบ" | ✅ | [Thunder_Core#596](https://github.com/rdThunderThailand/Thunder_Core/pull/596) + #620 ขึ้น Staging แล้ว · เห็นเวลาเดียวกันทั้งสองหน้า ไทยและอังกฤษ |
| 8 | การ์ดเวลาในขั้น 3 และหน้า Edit บอกเวลาที่สื่อหมดแบบเดียวกัน | ✅ | [#622](https://github.com/rdThunderThailand/thunder_one_prj/pull/622) ขึ้น Staging แล้ว (#623) · เดินเว็บบน Staging ผ่าน |
| 9 | QA ตรวจซ้ำบน Staging | 🔄 | ส่งให้ QA แล้ว 17 ธ.ค. การ์ดอยู่ที่ qa · บน Staging Program ที่สื่อหมด 17:35 จบเอง 17:35 · ฝั่ง dev ยังไม่เห็นบนจอจริง: การตัดสื่อที่กำลังเล่น และการสลับ Synchronized / Independent |

**ขั้นต่อไป:** รอผล QA → เพิ่ม migration ของรอบนี้ (20261217084544, 20261217085547, 20261217091943) ใน Thunder_Core#577 → ขออนุมัติขึ้น prod (Core ก่อน)

โค้ดเฟส 2 อยู่ใน worktree `thunder_one_prj/.claude/worktrees/playlist-item-remove-on`
โค้ดเฟส 1 อยู่ใน worktree `Thunder_Core/.claude/worktrees/playlist-item-remove-on` ไฟล์หลักคือ
`supabase/migrations/20261216062109_playlist_item_remove_at.sql`

## Rules for whoever executes this plan

- Do not commit, push, or apply a migration. Do not run `supabase db push`.
- Stop and report on any design fork, or when a fact in ADR 0139 turns out false.
- Core: read `AGENTS.md` and `docs/database/migration-workflow.md` first. Start every function rewrite from
  the live body on develop (`pg_get_functiondef`), not from an old migration file.
- Core ships before the frontend.

## Phase 1 — Thunder_Core

Branch `feat/CU-14ynqxzkrh9-playlist-item-remove-on` from `origin/develop`. One migration, plus its
rollback file.

**Schema**

`media_core.playlist_items.remove_at timestamptz NULL` and
`media_core.publication_snapshot_items.remove_at timestamptz NULL`.

No index: the job scans `playlist_items` once a minute, and develop has 444 rows. Add a partial index when
the job shows up in slow queries.

"Due" below means `remove_at IS NOT NULL AND remove_at <= now()`.

**Functions**

| Function | Change |
|---|---|
| `media_playlist_set_items` | Store `remove_at`. Skip rows that are due, before the Trash check: an editor left open past the time must not bring the item back, and a skipped row must not refuse the Save |
| `media_playlist_get` | Return `remove_at` per item |
| `media_publication_activate` | Both `INSERT INTO publication_snapshot_items` copy `remove_at` and skip due rows. The existing "zero resolvable snapshot items" refusal then covers an all-due Playlist |
| `media_job_poll` | See below |
| `media_publication_download_report` | Accept the report when its files are a subset of the snapshot's files and contain every file that is not due. Compute `v_has_download_report` and `v_expected_ids[1]` from the files that are not due too, or a repeated report rewrites `acked_at` each time |
| `media_publication_duplicate` | Copy `remove_at` |
| `media_publication_airtime_explain` | In `candidates`, an item counts only while `remove_at` is NULL or after **`p_at`** (not `now()`: the caller may ask about a later time). New verdict `no_content` when the Program itself has nothing left at `p_at`; today it would fall to `airing`. No frontend code reads this route today |
| `media_schedule_conflicts` | `zones`: sum only items that are not due |
| `media_core.media_asset_on_air` | Ignore due snapshot items. `media_asset_usage` keeps `onAir` true until the Program ends, on purpose (ADR consequences) |

`media_job_poll`:

- `items_raw`: leave out due items. Priority (`top_tier`) is computed after this, so a Program with nothing
  left gives way to a lower one.
- Slot `ends_at` = `LEAST(schedule ends_at, remove_at)`. Postgres `LEAST` ignores NULL.
- `next_poll_after_seconds`: when a served item has a `remove_at`, use the smaller of today's value and
  `GREATEST(5, seconds until the earliest remove_at + 1..4 random)`. The floor of 5 is Core ADR 0008's; the
  random part keeps screens from polling in the same second.
- Barrier check "web-only snapshot": count only items that are not due.

`media_playback_log` stays as it is: a play reported late is still a real play.

**Job**

`media_core.playlist_items_remove_due()` (with the helper `media_core.publication_content_ended_at(uuid)`), scheduled with `cron.schedule('playlist-items-remove-due',
'* * * * *', …)`:

1. Delete due rows from `playlist_items`.
2. For each affected Playlist whose `metadata.info.cover_asset_id` is a deleted Asset that no remaining row
   holds, remove that key. Inside one statement the deleted rows are still visible, so "remaining" must
   exclude due rows explicitly.
3. Do not touch `revision`.
4. (ADR decision 7) For each Program with status `active`, already started and not past its
   `ends_at`, whose newest Job's snapshot has only due items: set `schedules.ends_at` to
   `GREATEST(last remove_at, starts_at + interval '1 second')`. The `schedules_window` check needs `ends_at`
   after `starts_at`. `now_next_candidates`, `effective_segments`, `media_screen_get` and the status then
   need no change.

Step 2 may not be needed: no screen sets `cover_asset_id`, and develop has no Playlist with one. Count on
prod first (not done yet); if it is 0, drop the step and the sentence in ADR decision 4.

`REVOKE ALL … FROM PUBLIC, anon, authenticated` on it, and re-apply the current grants on every rewritten
function.

**Route and docs**

- `src/app/api/core/v1/media/playlists/[id]/items/route.ts`: optional `remove_at`, ISO datetime with offset.
- `docs/media-workspace/player/player-contract-timeline.md` (in thunder_one_prj, Phase 2 PR): `ends_at` may
  now differ between slots of one Program.
- Core `docs/adr/0008-media-job-poll-next-poll-after.md`: a pointer to ADR 0139.

**Checks** in `supabase/tests/media_playlist_item_remove_at_test.sql` (develop dry-run in a rolled-back
transaction, following `docs/database/migration-workflow.md`)

- Item with a future time: in the payload, `ends_at` = its time, next poll lands just after it.
- Same item once due: gone, the others keep their order, offsets and loop length recomputed.
- Every item due: no slots; with a lower-priority Program present, that one is served.
- Layout: only the Zone holding the item changes.
- Download report without the due item: accepted. Without an item that is not due: still refused.
- Job: row deleted, `revision` unchanged, cover cleared only when no other row holds the Asset.
- Same Asset in two rows with different times: only the due row goes.
- `set_items` with a due row: not stored, also when its Asset is in Trash.
- `airtime_explain` with `p_at` after the last `remove_at`, asked today: `no_content`.
- Job, every item due: the Program reads Ended, Now & Next and the Screen page show the lower Program. One
  item left, or a Program that has not started: `ends_at` unchanged.

## Phase 2 — thunder_one_prj

Branch `feat/CU-14ynqxzkrh9-playlist-item-remove-on` from `origin/dev`. Read the `thunderone-ui` skill first. What each
screen looks like and says is in the UI spec; this table lists the files.

| File | Change |
|---|---|
| `src/types/domain.ts` | `PlaylistItem.remove_at?: string \| null` |
| `playlists/types/index.ts` | `DraftItem.removeAt?: string` |
| `playlists/remove-on.ts` + `remove-on.check.mts` (new) | Pure rules: is due, drop due rows, did the dates change, does every item have a date |
| `playlists/draft-from-detail.ts`, `services/playlists-api.ts`, `components/usePlaylistEditorRow.ts` | Carry the field on load, save and duplicate Playlist |
| `playlists/playlist-editor-state.ts` | `replaceItem` clears it; `duplicateItem` already copies it |
| `components/RemoveOnField.tsx` (new), used in `PlaylistPropertiesPane.tsx` | Checkbox, `DatePickerField`, `TimeField`; `zonedToUtcIso` / `utcToZonedParts` with `DEFAULT_TIMEZONE` (UI spec §1) |
| `components/PlaylistItemsPane.tsx` | Clock line per row, warning when every item has a date (UI spec §2, §3) |
| `components/PlaylistPanelTabs.tsx` | The same clock line in `ContentTab` |
| `components/PlaylistEditorPage.tsx` | Open the Publish Changes dialog after a Save that changed dates (UI spec §4) |
| `publish-changes/PublishChangesDialog.tsx`, `AffectedSyncSplitNotice.tsx` | Optional note line, and the split-Group line (UI spec §4) |
| `CONTEXT.md`, **Playlist** entry | Add the sentences below |

The refusal for a Playlist with nothing left to play is already worded (`src/lib/api/publish-cause.ts`,
`NOTHING_PLAYABLE`).

**Rows that come due while the editor is open** are dropped inside `write` in `usePlaylistEditorRow.ts`, not in
the Save button, because Publish Changes saves through `ensureSaved`. `write` returns the dropped keys with
the id; `savedSnapshot` takes them out of the baseline and `onSaved` takes them out of `history`. Otherwise
the row stays on screen and the toast repeats on every Save.

Glossary text:

> An item may carry a **Remove on** time: at that instant it stops playing on every Program published with
> that time, and the item leaves the Playlist. The Asset itself stays in the library.
> _Avoid_: Expiry, Expired (the Asset does not expire), Schedule (that decides when a Program airs)

## Phase 3 — Verify on develop

1. HTTP: set, change and clear a date through the API; read it back.
2. Browser: the same through the editor; Save opens Publish Changes; the row is gone after the time without
   "มีการแก้ไขหลังเผยแพร่" on Program Detail.
3. Poll as a simulated device before and after the time.
4. Real Windows screen: online; offline across the time, with a Playlist and with a Layout (that Zone goes
   blank for the item's part); coming online after the time (the download report must succeed).
5. Two screens in a synchronized Group: back in step after the item leaves when both play one Program; out of
   step, with the warning shown beforehand, when the Group is split.
6. The same Asset in a second Playlist keeps playing, and the file is still in the Media Library.

Not covered until tried on a device: the Player version in the field may differ from the source on disk, and
Android may react only at its own poll interval.
