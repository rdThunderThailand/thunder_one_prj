# 0138 — Program Detail answers "is it on the screens?" from what each screen last confirmed

Status: proposed (2026-12-16; owner decisions in a two-round grilling session, design reviewed the same day)
**Workspace:** media
**Amends:** ADR 0021 (aggregate result, ten-minute settle window, progress bar), ADR 0104 §3 (which
targets the UI offers Retry for)
**Keeps:** ADR 0080 (display status and its rules), ADR 0089 (evidence only, no rate)
**Plan:** `docs/media-workspace/program/plan-detail-after-publish.md`
**Amended by:** ADR 0134 (2026-12-23): each screen's row also shows its Channel Capture
**Amended by:** ADR 0141 (proposed): §4 and §13, a progress bar counted in bytes while a screen downloads

**Amended:** 2026-12-29, the amendment at the end: a screen that shows another Program is not Playing

## Context

Program Detail is where Publish lands, and Calendar, Now & Next, Overview and Playback Proof link to
it. It was built as an internal view. The owner does not trust it to say whether media reached the
screens. Read from the code on 2026-12-16; items marked † were also seen in the browser on develop:

- † A target that once acknowledged `playing` stays "เล่นแล้ว" forever. One Program read Live, "ขึ้นจอครบแล้ว",
  100%, while its only screen had sent no heartbeat for about 18 hours.
- † A Program scheduled for a later day reads "กำลังเผยแพร่" at 0% until its first airing.
- With every screen offline, the card turns to "เผยแพร่ไม่สำเร็จ" ten minutes after publish, while the
  badge on the same page reads Publishing. The screens would still take the job when they return.
- One failed poll stops polling for good and shows nothing. The header badge never refreshes: the page
  and the delivery card hold separate copies of the Program.
- † A Layout Program reads "ไม่มีรายการคอนเทนต์", because only the flat Playlist is loaded.
- † A published Program has no Edit button. Its only action is Cancel, which ends it for good.
- **Publish changes** on a published Program closes the dialog and stays on the Edit page with no message.

Evidence available today, with no Core change:

- The Windows player source of 2026-12-01 acknowledges `playing` after it presents the media. The
  copy of 2026-08-24 did so once the files were downloaded. Which build each prod screen runs was not checked.
- `targets[].status_level` gives the screen's health (`offline` after 5 minutes without a heartbeat).
- `GET /media/playback-proof?publication_id=` names the media and time of each play. On develop every
  entry of the last 30 days carries a snapshot. The YouTube live Program above has no entry, so proof
  cannot be required.
- An offline player keeps playing from its own storage (`spec-playback-proof-player-contract.md`), so
  "offline" means **unknown**, not "not playing".

## Decision

1. **One page.** Program Detail opens with the answer, then the list of screens, then a short summary of
   content, schedule and targets. Technical fields are folded. There is no separate publishing page.
2. **Each screen has one Screen Status**, derived in the browser from its Publish Job Target, its health
   and the playback window. First match wins:

   | Screen Status | Rule | Tone |
   |---|---|---|
   | Finished | the Program ended, and the screen had confirmed `playing` | neutral |
   | Error | target `failed` | error |
   | Missed | the Program ended, and the screen had not | warning |
   | Unconfirmed | offline, window open, and it had confirmed `playing` | warning |
   | Waiting to reconnect | offline otherwise | warning |
   | Taken (added 2026-12-29) | online, window open, and Core says the screen shows another Program | info |
   | Ready | online, has the files, window not open | info |
   | File not playing | Playing, but the newest Playback Proof entry of at least one file is `failed` | error |
   | Playing | online, `playing`, window open | success |
   | Starting | online, `delivered`, window open | in-progress |
   | Downloading / Waiting | online, `downloading` / `pending` with the window open | in-progress |
   | Not due yet (added 2026-12-24) | online, `pending`, window not open: Core gives the job out only inside its hours | info |

   Playing also shows the last media and time from Playback Proof when there is one, else the time the
   screen confirmed. A missing entry never lowers the status; a `failed` entry does, until a later play of
   the same file succeeds. A screen with File not playing still counts as playing in the third step.
3. **The headline is one sentence about all screens**, with a next step when the operator has one. An
   offline screen is yellow and says it will start by itself on reconnect. Red is only for screens that
   reported an error. "Not playing" is never claimed for an offline screen.
4. **The ten-minute window no longer decides failure.** It only changes the sentence for online screens
   still waiting to "taking longer than usual". The percentage and progress bar are removed; three steps
   remain: published, files received n/N, playing n/N.
5. **The badge stays Core's `display_status`.** It can read Live while the headline says the screens
   cannot be confirmed: the badge describes the Program, the headline describes the screens.
6. **The list names the Channel the operator chose**, with the player name under it. A target with no
   Channel shows the player name. When one player serves several Channels, the targeted one is named.
7. **Retry is offered only for Error.** On an offline screen it changes nothing the operator can see, and
   sending the same files again does not fix a file that will not play.
8. **Every successful publish lands on Detail**, from the wizard, a Draft and Publish changes. When the
   operator came from Calendar or Now & Next, `returnTo` travels along as a Back link there.
9. **Actions:** Draft → Edit, with Delete in the menu. Scheduled, Publishing, Live, Failed → Edit Program,
   with Duplicate and End program in the menu. Ended → Duplicate. Delete and End confirm in a dialog.
10. **The whole page reads one polled copy.** It keeps polling every 60 s while the window is open, even
    when every screen is playing, so a screen that drops is noticed. A failed poll retries, and the page
    shows when it last checked.
11. **Language follows the shell switch** (`useAppLocale`). Program, Channel, Layout, Playlist and the
    badge labels stay English.
12. **Each row says how many files the screen needs**, without opening it. A Program with no files
    (YouTube live, web) shows none.
13. **An opened row shows what the player already reports:** the percent of the file being downloaded, the
    reason for an error (a play failure gives its reason only, ADR 0089 §5), the files on the screen, last contact and free disk space. The percent comes from
    the heartbeat (`status.sync_status`, `"Downloading: 45%"`, every 60 s). It belongs to the screen, not to
    one Program or a named file, so it shows only on a target that is `downloading`, and only when reported
    after that acknowledgement. Checksums and Asset IDs are folded.
14. **Long file lists stay short.** Files with a problem come first. Above 10 files the row shows five and
    a button for all, which opens a scrolling list with a name search and a problem filter.

Playback Proof is read for the last 30 minutes only, at most once a minute, and only while a screen is
Playing. Prod's database is small and a heavy read of `playback_logs` has stalled it before, so it is never read
on the 10-second poll.

## Rejected

- **A separate "publishing" page before Detail.** Two places for one status, which is the fault being fixed.
- **Merging Edit and Detail.** Fewer pages, but it mixes changing a Program with checking its result.
- **Trusting the acknowledgement alone.** It is the cause of the false 100%.
- **Waiting for Channel Capture (ADR 0134).** The best evidence, but not started. It can join a screen's
  row later.
- **Changing the badge rule in Core.** It would agree everywhere, but moves the list, its KPI cards and
  filters. Worth its own decision.
- **Counting offline screens as failed.** They take the job by themselves when they return.

- **Asking the player for logs now.** Files downloaded n/N while downloading, the real cause of a failed
  download (disk full, HTTP status) and a log excerpt all need a new player build. They follow separately;
  signed URLs and tokens must be stripped before a log leaves the screen.

## Consequences

- The percent and free disk space need `media_publication_get` to return them (Thunder_Core). Until that is
  live the page works without them.
- On a failed file the 2026-12-01 player reports `failed` for every target it was preparing, so a Program can
  show an error caused by another Program's file. The next attempt clears the message.
- The Programs list can still show Live for a Program whose screens are all offline.
- Screens on an older player build may confirm `playing` before anything is drawn. The proof line is what
  tells them apart.
- With many screens, the newest 100 proof entries may not cover all of them. Those fall back to the
  confirmation time.
- Publish still waits for each screen's next poll, about a minute. Waking the players on publish is a
  separate Thunder_Core change with its own ADR there.

## Amendment (2026-12-29): a screen that shows another Program is not Playing

Decided by the owner.

**Problem.** A Player answers `playing` once per Job and never takes it back, so decision 2 read Playing while a more
important Program had the screen. On Staging "zz-1217-st-tmr" said "เล่นอยู่บนจอ" while Screen 04 showed the Urgent
"zz-1229-bar". On production 4 of 80 rows were wrong at 13:22 that day. Now & Next was right: it computes the output.

**Decision.** Thunder_Core says it, by the rules a Player is served by, and the pages only read it:

- `media_publication_get`: each target has `outranked_by` = `{ publication_id, name, is_more_important, closes_at }` or null.
- `media_publications_list`: `delivery.outranked` = `{ screens, waiting, is_more_important, name, closes_at }` or null. It
  counts online screens that did not fail; `waiting` is the part of `delivery.waiting` among them. The other counts keep
  their meaning, so an older web reads them as before.
- `closes_at` is when the other Program's hours close. It does not promise that this Program is next. It is null for one that
  airs all day.
- `is_more_important` is false when the other Program is only as important, but newer: a Layout does not share a screen
  (ADR 0068). The text then does not say "สำคัญกว่า".

| | Before | After |
|---|---|---|
| every screen taken | เล่นอยู่บนจอ | ยังไม่ได้เล่นตอนนี้ · จอเล่น “A” ถึง 13:40 |
| some screens taken | เล่นอยู่ครบทั้ง 4 จอ | เล่นอยู่ 3 จาก 4 จอ · อีก 1 จอเล่น Program ที่สำคัญกว่า |

A taken screen is neither a problem nor on its way: it is not polled fast, not "taking longer than usual", and not in the
progress bar. The badge stays Live (decision 5). The Programs list follows the same rule.

This replaces the web's own reading, which asked `POST /media/publications/conflicts` only while no screen had ever
played it for ten minutes, and so never for a screen that had.

**Rejected.** The web asking for conflicts on every open page: it does not reach the list, costs one more request, and misses
the Layout rule. The Player withdrawing `playing`: it needs a new build on every screen.
