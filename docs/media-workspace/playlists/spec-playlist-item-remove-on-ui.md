# UI spec: Playlist item "Remove on"

Decision: [ADR 0139](../../adr/0139-a-playlist-item-leaves-on-its-remove-on-time.md) ·
Plan: [plan-playlist-item-remove-on.md](plan-playlist-item-remove-on.md)

Every control below already exists in the repo. No new visual component, colour or icon concept.

## Before → after

| Place | Before | After |
|---|---|---|
| Item tab (right pane) | Duration, Transition, Transition Duration, Display Options, Notes | A **Remove on** block right under Duration |
| Item row (left pane) | Name, type and length | A third line with a clock icon and `31 Dec, 18:00`, only when the item has a date |
| Items header (left pane) | `4 items · Total 00:00:55` | A warning under it when every item has a date |
| After Save | Toast `บันทึกแล้ว` | The Publish Changes dialog also opens when a date changed and a Program on air uses the Playlist |
| Publish Changes dialog | List of Programs | One more line on why it opened, only when Save opened it |
| Playlists page, side panel, Content tab | Name and length | The same clock line as the item row |
| After the time | The operator removes the item by hand | The item is gone the next time the Playlist is loaded |

Not changed: the timeline and filmstrip, the preview (it plays what is in the Playlist now), the Layout editor,
the Create Program wizard, the Programs list.

## 1. Remove on block (`RemoveOnField.tsx`)

Same pattern as **Set end date** in the schedule form: a checkbox, and the fields appear only when it is on.

```
[ ] Remove on a set date

[x] Remove on a set date
    Date   [ 31/12/2026        📅 ]
    Time   [ 18 v ] : [ 00 v ]
    เวลาไทย (GMT+7)
    ออกจาก Playlist นี้เท่านั้น ไฟล์ไม่ถูกลบ
```

- `Checkbox`, `DatePickerField` (min = today in Bangkok) and `TimeField` (24-hour), stacked: the pane is
  290 px wide.
- Ticking it starts at 30 days from today, 23:59. Unticking clears the date. Each change is one undo step.
- A past time is not applied: the fields show `เวลานี้ผ่านไปแล้ว ยังใช้เวลาเดิมอยู่` and the item keeps its last
  valid time.
- When a time passes while the editor is open, the next save drops the row, and the toast says
  `บันทึกแล้ว · นำออกตามเวลา 1 รายการ`.

## 2. Item row (`PlaylistItemsPane.tsx`)

- `ClockIcon` + `31 Dec, 18:00`, `text-ui text-muted-foreground`, on its own line. About 90 px is free in
  the row, so the text is short. The year appears only when it is not the current one.
- `title` and a screen-reader text carry the full form: `Remove on 31/12/2026 18:00`.
- Neutral colour on purpose: a planned removal is not a problem.

## 3. Every item has a date (`PlaylistItemsPane.tsx`)

Under the item count, `bg-warning-muted`:

> ทุกรายการมีเวลานำออก หลัง 31 Dec, 18:00 Playlist นี้จะไม่มีอะไรเล่น และ Program ที่เล่นเฉพาะ Playlist นี้จะจบ

A Layout Program ends only when every Zone is empty, so the text does not promise it for Layouts.

The time is the latest one in the list. It is a warning only; Save still works.

## 4. Publish Changes after Save (`PlaylistEditorPage.tsx`, `PublishChangesDialog.tsx`)

- Opens after a successful Save when at least one date was set, changed or cleared, and at least one active
  or scheduled Program uses the Playlist. Other edits do not open it.
- New optional line above the Program list: `จอจะรู้เวลานำออกหลังกด Publish Changes`.
- When a listed Program sits on a synchronized Group split across Programs, `AffectedSyncSplitNotice` adds:
  `หลังสื่อถูกนำออก จอในกลุ่มนี้จะเล่นไม่ตรงกัน เพราะความยาวรอบไม่เท่ากัน`.
- It publishes every saved edit of the Playlist, not only the date, as the button does today.
- Cancel keeps the save. Program Detail then shows its usual card, `มีการแก้ไขหลังเผยแพร่`. The Programs list shows nothing.
- Save Draft, and a Playlist no Program uses, never open it.

## 4b. One date for a whole batch (`AddItemPlacement.tsx`)

Design: https://claude.ai/artifact/LGQt3FEzFwMWZU3HKSWkeq (approved 2026-12-16). Add Item's Advanced section,
now "Advanced: ลำดับ จำนวน และเวลานำออก", carries the same Remove on block under the position and quantity.

    [x] Remove on a set date              ใช้กับทุกรายการในชุดนี้
    Date [15/01/2027]      Time [23] : [59]
    ทั้ง 6 รายการจะออกพร้อมกัน 15 Jan 2027, 23:59
    เวลาไทย (GMT+7) · ออกจาก Playlist นี้เท่านั้น ไฟล์ไม่ถูกลบ

- Unticked by default, even with Advanced on. The date goes to every copy added in that click; rows already in
  the Playlist are not touched, and each row can still be changed in the Item tab.
- Closing the drawer forgets the date, like the position and quantity.
- Replace Media has no Advanced section, so no date there (ADR 0139 §9).
- The section takes at most half the drawer and scrolls inside itself, so the media list keeps room to
  scroll. On a 720px-high window the rows are below the filters while Advanced is open.

## 5. Accessibility

- The checkbox has a visible label. `TimeField` already names its hour and minute.
- The error and the warning use `role="status"`.
- The clock icon is hidden from screen readers; the text next to it says what the time is for.

## Left out

- Setting one date for many ticked items at once. The selection bar is the natural place if customers ask.
- A start date per item, and a countdown.
