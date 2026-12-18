# 0139 — A Playlist item leaves the Playlist and the screens at its Remove on time

Status: accepted (2026-12-16, owner; ClickUp `14ynqxzkrh9`)
**Workspace:** media
**Builds on:** ADR 0045 (snapshot), ADR 0078 (Publish Changes), ADR 0103 (a Playlist may repeat an Asset)
**Needs:** a Thunder_Core migration

## Context

A customer wants a promotion to stop by itself: each item in a Playlist gets a date and time, and at that
time it stops playing and is gone from the Playlist. Nobody should have to press Publish again.

Facts, read on 2026-12-16 from the develop database, Thunder_Core `origin/develop`, this repo's `origin/dev`
and the Player source copies on disk:

- A screen plays the **snapshot** taken at publish. `media_job_poll` never reads `playlist_items`, so
  deleting a Playlist row changes nothing on a screen.
- Every slot in the poll payload already carries `ends_at`. The Player contract
  (`docs/media-workspace/player/player-contract-timeline.md`) tells the Player to expire the slot itself at
  that time, and both the Windows and the Android source check it.
- `next_poll_after_seconds` is random 55–65. The Windows Player follows it. No use of it was found in the
  Android source.
- When the payload changes, the Windows Player ends the current item and starts the new timeline at once.
- `media_playlist_set_items` deletes and re-inserts every row, so a Playlist item has no stable id that a
  snapshot could point back to.
- The "มีการแก้ไขหลังเผยแพร่" card on Program Detail compares the Playlist's `revision` with the one recorded in the snapshot.
- `media_publication_download_report` refuses a report whose files are not exactly the snapshot's files.

## Decision

1. **Each item may carry `remove_at`**, an absolute instant. It belongs to the row, not the Asset: the same
   Asset in another row or another Playlist is not affected, and the file stays in the Media Library. The
   editor shows it as **Remove on**, in Asia/Bangkok.
2. **Publishing copies `remove_at` into the snapshot.** Items already past it are not copied.
3. **The screen side is a filter, not a job.** `media_job_poll` leaves out snapshot items whose time has
   passed. Before that, it sends the earlier of the Schedule end and `remove_at` as the slot's `ends_at`, so
   an offline Player stops too, and it asks the Player to poll again just after the time.
4. **The library side is a job.** A `pg_cron` job runs every minute and deletes Playlist rows whose time has
   passed. It does not change `revision`, so no Program shows "มีการแก้ไขหลังเผยแพร่" and nobody has to
   press Publish Changes. If the deleted item was the chosen cover and no other row holds that Asset, the
   job clears the cover, and the first item becomes the cover.
5. **An item that is playing at its time is cut** within seconds, as any content change is today. The owner
   accepts either behaviour and chose the simplest one; the customer has not been asked.
6. **Setting, changing or clearing a date on a Playlist that is on air needs Publish Changes once**, like
   every other Playlist edit. Saving such a change opens the Publish Changes dialog, because a date that was
   saved but never published would remove the item from the Playlist while the screen kept playing it.
7. **When every item has gone**, the Program has nothing to play: a lower-priority Program takes over, or
   the screen is idle. The editor warns when every item has a date. Publishing an empty Playlist is refused,
   as today. The same job then **ends the Program**, by setting its Schedule's `ends_at` to the
   last `remove_at`. Now & Next, Calendar, the Screen page, conflicts and the Program's status all read
   `ends_at`, and none of them reads the snapshot's items, so without this they would keep calling an empty
   Program Live.
8. **Dates are set only in the Playlist editor.** A Layout that uses the Playlist follows it.
9. **Copies keep the dates** (duplicate item, duplicate Playlist, duplicate Program): dropping them would
   let the promotion run forever. **Replace Media clears the date**, since it was chosen for the old file.

## Options not chosen

| Option | Why not |
|---|---|
| A job deletes the row, then re-publishes every Program that uses the Playlist | Re-publish takes the whole Playlist, so it would also put unfinished edits on air. Publish Changes is all-or-nothing, so one refused Program would keep the promotion on every screen |
| A second Program of equal priority with its own end date, holding only the promotion | Works today with no change, and is the workaround until this ships: `media_job_poll` merges equal-priority Playlist Programs into one loop. But it cannot be used with a Layout or place the item between two others, it raises the overlap warning, and the item stays in its Playlist |
| Teach each screen-state function to look for items that are left | Five functions and a new Calendar boundary, for what `ends_at` already says |
| Only the Player removes the item | Every screen needs a new Player first |
| Keep the row in the Playlist with an `Expired` badge | Recommended for its history and easy extension; the owner chose to have the row disappear |
| Read `remove_at` live from the Playlist | Breaks ADR 0045, and rows have no stable id to match on |
| Let the current item finish | Needs Player work, and a YouTube live that is alone in its loop has no end |

## Consequences

- The job deletes rows for good. Nothing in the library records that the item was there; Playback Proof
  still shows what aired. To bring an item back, the operator adds it again.
- A screen changes within seconds of the time when its Player follows `next_poll_after_seconds`, otherwise
  at its next poll. The library list changes within a minute.
- A screen that is offline at the time shows a blank during the removed item's part of every loop until it
  reconnects, when it plays a Layout (only that Zone is blank) or belongs to a synchronized Group. Other
  offline screens skip to the next item.
- The loop gets shorter when an item leaves. A synchronized Group that plays one Program is out of step for a
  few seconds while its members poll. **A Group split across Programs stays out of step** from then on,
  because staying in phase needs equal loop lengths (ADR 0135). The Publish Changes dialog says so when it
  opens for a date.
- A Program that the job ended is like any ended Program: to air it again, the operator adds items and gives
  it a new end date. Until the job ends it, the conflict check counts it past its last item (Calendar and
  Now & Next do not, see Amendments).
- `media_publication_download_report` must accept a report without the removed items. Otherwise a screen
  that comes online after the time can never report its download, and its Program stays on "downloading".
- The removed Asset still counts as used by the Program until that Program ends or is published again, so
  Permanent delete stays blocked until then (ADR 0101).
- No start date per item. The ticket does not ask for one.

## Amendments

### 2026-12-17: the end shows before it happens (QA round 2)

When every item has a date, the end of the Program is known from the moment it is published, but Now & Next
said "12 hours left" and steps 4-5 said "ไม่มีวันจบ" until the job wrote the end. Decided by the owner:

- **Now & Next and Calendar** use the earlier of the Schedule's `ends_at` and the latest `remove_at` in the
  newest snapshot (`publication_content_ends_at`). Nothing is written early: the Schedule still changes only
  when the job runs, so clearing a date and publishing again brings the open end back.
- **The Programs list, Detail and the Edit page** say the same end. Core sends it as `content_ends_at`, null for a Draft and for
  a Program ended by hand.
- **Create Program steps 3-5** say when the media runs out, or that nothing is left to play by the start.
- **A Zone whose Playlist is empty** is not "ready" in the Layout library.
- **Saving a Playlist without a change** keeps its `revision`, so no Program shows "มีการแก้ไขหลังเผยแพร่".
