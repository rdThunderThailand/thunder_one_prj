# 0135 — A split synchronized Group stays in phase on a shared daily start

Status: accepted (2026-12-08, owner review of #530; Part 2 contract settled 2026-12-08, owner grilling).
Proposed 2026-12-03, rewritten 2026-12-04, see History. ClickUp `14ynqxzmc74`, a follow-up of the
A-lite card `14ynqxzkrdd`; Part 1 is `14ynqxzn61y`, Part 2 is `14ynqxzn620`.
**Workspace:** media
**Amends:** ADR 0074 §5 amendment 1: operator obligation (1) and the warning text. ADR 0043 is
unchanged. On acceptance the same PR adds a pointer to 0074 and updates `CONTEXT.md` (Synchronized
Playback).

## Context

ADR 0074 §5 amendment 1 (A-lite) lets one synchronized Group play several Programs, for example a
landscape Layout on screens 1–2 and a portrait Layout on screen 3. Its notice tells the operator
that the Programs must start at the same exact date-time, without "เริ่มทันที", have equal loops
in every Zone of every Layout, and not overlap.

The Player computes `phase = (server_now − loop_anchor_at) mod loop_duration` (ADR 0042, 0043), and
`media_job_poll` sets `loop_anchor_at` from the Schedule that owns the loop's first slot:

- a Schedule with `daily_start` anchors on today's `daily_start` in the Schedule's timezone
  (ADR 0043 Decision 2), whenever it was published and whatever its `starts_at`;
- a Schedule without one anchors on its `starts_at` (ADR 0043 Decision 1).

Two Players are in phase when their loop lengths are equal and their anchors differ by a whole
number of loops. What each schedule preset stores (`schedule-preset.ts` `draftToSchedule`):

- "Every day", "Weekdays", "Weekends", "Date range", "Custom days", "Monthly": `daily_start` = the
  start of the Daily Time Range (00:00 for "All day"). Two of these with the same start time of day
  are in phase on every day, whenever each was published.
- "One-time only": no `daily_start`; `starts_at` = its date at the start of its Time Range. On that
  day this equals the anchor of a daily Program with the same start time, so they are in phase.
- "Continuous": no `daily_start`; `starts_at` = the typed start date-time. Against a daily Program
  the offset changes by 86 400 mod L seconds every day, and against another "Continuous" it holds
  only when the starts differ by a whole number of loops.

The wizard's default is "Every day" with "All day" (`defaultScheduleDraft`), stored as
`daily_start` 00:00.

Production on 2026-12-04: 76 Programs on air, 72 of them daily (44 starting 00:00, 39 All day) and
4 without `daily_start`. 15 synchronized Groups, 7 of them with members (22 Channels). The 4
Programs that reach a synchronized member all target a whole Group and are all daily, with loops of
55 s, 276 s and 2229 s (twice); every Schedule is in Asia/Bangkok. No Program reached part of a
synchronized Group at the time of the count; A-lite reached production the same day (Core v0.32.0,
ThunderOne v1.3.1).

The A-lite notice is therefore stricter than the rule for daily Programs and points the operator at
the wrong setting (the start date-time instead of the start time of day), and it is long. It also
shows at the first pick, when nothing can be out of phase yet: screens drift only once a second
Program airs on the other members at the same time. The owner asked for a short line at the split
that a general user can read, and a warning only where screens would actually drift.

## Decision

1. **No anchor change.** `media_job_poll` and ADR 0043 stay as they are. A split synchronized Group
   stays in phase through a shared start time of day, as Context shows.
2. **What the operator owns.** Programs that air at the same time on different members of one
   synchronized Group: (1) start at the same time of day, in the same timezone (the start of the
   Daily Time Range, or of a "One-time only" Time Range), and none is "Continuous"; (2) have equal
   loop length in every Zone of every Layout (the Player bug `14ynqxzmb7t` also forces equal Zones
   inside one Layout); (3) and no other Program overlaps them on those Channels. Overlap matters
   because `media_job_poll` merges equal-priority flat Programs into one longer loop, and a Layout
   takes the screen when it is the latest activated, so one member can change its effective loop.
   Programs that follow one another on the whole Group (06:00–12:00, then 12:00–22:00) need nothing:
   every member moves to the same Schedule and the same anchor. Different start times are in phase
   only when they differ by a whole number of loops; nothing in ThunderOne explains that case.
3. **Part 1, the split line and the unequal-Zone warning.** In ThunderOne the A-lite notice
   (`splitSyncGroupText` and `SPLIT_SYNC_OBLIGATIONS` in `src/features/media-workspace/publications/split-sync-groups.ts`,
   rendered by `WhereToPlayPanel`, `ReviewStep`, `ChangeTargetModal` and `PublishChangesDialog`) is
   replaced by one neutral line, not in the warning colour, shown only when a target reaches part of
   a synchronized Group:
   - "อยู่ในกลุ่มซิงค์ <ชื่อ> · ไม่รวม <จอที่ไม่ได้เลือก>"

   A target that covers the whole Group, or no synchronized Group, shows nothing. The line names the
   left-out screens so the operator can add them or plan their Program; it does not warn. Overlap
   keeps the existing schedule-conflicts warning. Publish is never disabled. No Core or Player change.

   Part 1 also carries one warning, in the warning colour, for a certain drift: the Program is a
   Layout whose Zones differ in loop length, and a target Channel is in a synchronized Group (whole
   or split). There the Player bug `14ynqxzmb7t` loops every Zone on one Zone's length, so some
   Zones are cut. It lists the lengths, for example:
   - "Zone ใน Layout นี้ยาวไม่เท่ากัน (main 30 วิ · side 20 วิ) บนจอในกลุ่มซิงค์ SRC Main Pylon
     ทุก Zone จะวนตามความยาวของ Zone เดียว บาง Zone จะเล่นไม่จบ"

   The lengths come from `compositionZoneDurations` (`content-info.ts`), which How to Play
   (step 3) and Review already compute; the Edit page loads the Layout preview as
   `ProgramPreviewButton` does. Equal Zones, a playlist Program, or no synchronized Group show
   nothing; Publish stays enabled. It
   replaces "(ถ้าเป็น Layout: ทุก Zone ในทุก Layout ต้องยาวเท่ากัน)" in the A-lite notice, the only
   place ThunderOne stated the rule, which showed on split picks only. It is removed once the Player
   fix for `14ynqxzmb7t` reaches the Players.
4. **Part 2, the mismatch warning.** A warning, in the warning colour, when the Program being
   published would air at the same time as another Program on other members of the same
   synchronized Group and the two differ in loop length (any Zone) or start time of day, or either
   is "Continuous". It names only what differs, in plain words, for example: "Program นี้ยาว 30 วิ
   แต่ จอ1, จอ2 ในกลุ่มซิงค์ SRC Main Pylon เล่น Promo A ยาว 45 วิ ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ".
   Advisory: Publish stays enabled. Core extends `media_schedule_conflicts`; see Part 2 contract.
5. **Order.** Part 1 ships first, ThunderOne alone. Part 2 is built after its contract is grilled
   and recorded here.

## Gate

Part 1: none before `accepted` beyond the owner's review; nothing changes on the Players or in Core.
Part 2: contract settled 2026-12-08 (below).

## Part 2 contract

Settled in an owner grilling on 2026-12-08 (ClickUp `14ynqxzn620`). An operator-set loop length on
the Group was rejected: it goes stale and adds a setting.

**Core.** `media_schedule_conflicts` adds four fields to each row it returns. Its signature, its
overlap test and its existing fields stay as they are:

- `zones`: `[{ loop_duration_ms }]`, taken from the newest Job's snapshot and summed per Zone, the way
  `media_job_poll` sums them. A flat Program has one Zone.
- `recurrence` and `timezone`: the stored Schedule.
- `device_ids`: the requested devices the returned Program reaches (the devices behind `screens`).

**ThunderOne: when.** A loop length changes after publishing whenever a Program takes a new snapshot
of an edited Playlist or Layout: through Re-publish on the Program page, Publish Changes on the Edit
page, or `Publish ▾ → Publish Changes` in the Playlist or Layout editor (ADR 0078). The check runs
where the conflict check runs today (ScheduleStep and Review in the wizard, Publish Changes on the
Edit page), on the same trigger, and also when Re-publish's confirm step opens ("ยืนยันเผยแพร่ซ้ำ?",
ADR 0049 §7), which runs no conflict check today. The editor path gets a neutral line instead (Editor
path, below).
ScheduleStep shows one count line that points to Review, as it does for conflicts; Review and Publish
Changes show the lines; Re-publish shows them in the drift card, under its confirm buttons.

**ThunderOne: which Programs.** The first call is the conflict check as it runs today: the Programs
on this Program's own screens. When this Program reaches a synchronized Group only in part, a second
call passes the devices of the Group's other members that have a Player. At Re-publish ThunderOne
makes both calls with the stored Schedule and targets, and shows no conflict list. For each
synchronized Group this Program reaches, and each returned Program that reaches a member of it,
ThunderOne works out which members each of the two plays on, from `device_ids` (both calls together)
and the row's flags:

- On a member both reach, this Program loses it when it would be suppressed (`would_be_suppressed`)
  and keeps it when it would suppress the other (`would_suppress`). At equal priority this Program
  keeps it when either is a Layout, because it becomes the latest-activated Publication, which wins
  alone. ThunderOne reads that from `blocks` or from this Program's own kind: Core takes this
  Program's kind from the stored row, which a new Program does not have yet.
- Two flat Programs of equal priority merge on a member both reach (this Program is flat, the
  priorities are equal and `blocks` is false). When every member of the Group merges the same Programs,
  the loops stay equal and ThunderOne says nothing: the overlap warning (ADR 0068) already names the
  pair. When another member plays one of them alone, its loop always differs from the merged one, so
  ThunderOne warns that those members take turns and the others do not (amended 2026-12-16; before, it
  skipped every such pair).
- Otherwise the pair is compared when each of the two plays on at least one member of the Group. A
  whole-Group pick needs only the first call for this: with Program B on member 3 at a higher
  priority, this Program on the whole Group plays on members 1–2 and B on member 3.

**Own lengths.** This Program's per-Zone lengths come from `compositionZoneDurations` over the stage
of its current content (a Playlist's stage has one Zone): the stage Review already previews in the
wizard and Step 3 already preview, and `loadProgramStage` elsewhere (the Edit page, as
`useProgramZoneDurations` loads it; the Program page when Re-publish's confirm step opens). An item with
no duration counts as 0, as the snapshot counts it. On both sides, Zones of 0 s are dropped, as Part 1
drops them. When a side has no Zone left, or this Program's stage is still loading or failed, lengths
are not compared; start time and "Continuous" still are. When this Program's own Zones differ, Part
1's unequal-Zone warning covers it, and Part 2 does not compare lengths either.

**Editor path.** `Publish ▾ → Publish Changes` in the Playlist or Layout editor re-publishes every
affected Program in one click. Its confirm dialog (ADR 0078 §8; not the read-only "Used by" list)
shows one neutral line per affected Program that reaches a synchronized Group in part, styled like
Part 1's line: "Promo A อยู่ในกลุ่มซิงค์ SRC Main Pylon แค่บางจอ — ถ้าความยาวเปลี่ยน จอในกลุ่มนี้อาจ
เล่นไม่ตรงจังหวะ". It says a split Program may drift, not whether it will. ThunderOne only: the dialog
loads the Channel list and each affected Program's targets (`fetchPublication`), then reuses
`selectionFromTargets` and `splitSyncGroups`. If a load fails it shows nothing. Publish Changes stays
enabled. A whole-Group Program that loses some members to a partial one (the whole-Group case above)
gets no line there.

1. **"At the same time"** means what the conflict check means by overlap: date ranges, daily windows
   and days of the week. An open-ended Schedule overlaps everything after its start. There is no
   horizon. When either Schedule has no recurrence ("One-time only", "Continuous") or the timezones
   differ, the check compares date ranges only, so a "One-time only" 08:00–10:00 and an "Every day"
   18:00–20:00 on the same day count as overlapping. Accepted: the conflict warning already has the
   same false positive.
2. **Pairs only.** Each returned Program is compared with this Program as if nothing else played on
   the Group's members: a third Program that wins a member from either of them, or merges with one,
   is not taken into account. So a Program suppressed on its members may still show a line.
3. **A mismatch** is any one of the following:
   - Across every Zone left on both sides, the lengths are not all one value.
   - The timezones differ, even where both starts fall at the same instant: rare, and daylight saving
     moves the offset.
   - The start times of day differ (the start of the Daily Time Range, or of a "One-time only" Time
     Range, in the Schedule's timezone), unless lengths are compared, all one value, and the
     difference is a whole number of loops, computed in ms.
   - Either Schedule is "Continuous" (`scheduleToDraft`). This includes two "Continuous" Schedules
     whose starts differ by whole loops, which stay in phase (Context): warning there is deliberate,
     for a preset no split Group uses.
4. **One line per mismatching Program.** It names the members that Program plays on, by Channel name
   (mapping `device_ids` through each Channel's Player, as Part 1 does; not `screens`, which holds
   device names), and its Group, and only what differs. A Program on two split Groups reads "จอ1, จอ2
   ในกลุ่มซิงค์ A และ จอ5 ในกลุ่มซิงค์ B". Programs that match are not named. Past three lines, the
   rest become "และอีก N Program".
5. **Copy.** Lengths are formatted as Part 1 formats them: "N วิ" under 60 s, otherwise
   `formatDuration` from `playlists/duration.ts`. A Layout's distinct lengths are joined with " / ".
   - "Program นี้ยาว 30 วิ แต่ จอ1, จอ2 ในกลุ่มซิงค์ SRC Main Pylon เล่น Promo A ยาว 45 วิ
     ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ"
   - "Program นี้เริ่ม 08:00 แต่ จอ1, จอ2 ในกลุ่มซิงค์ SRC Main Pylon เล่น Promo A ที่เริ่ม 09:30
     ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ"
   - When both differ: "Program นี้ยาว 30 วิ เริ่ม 08:00 แต่ … เล่น Promo A ยาว 45 วิ เริ่ม 09:30 …"
   - Timezones differ: each start carries its timezone, "เริ่ม 08:00 (Asia/Bangkok) … เริ่ม 08:00
     (Asia/Tokyo)".
   - "Continuous": "Program นี้ตั้งเวลาแบบ Continuous แต่ …" or "… เล่น Promo A ที่ตั้งเวลาแบบ
     Continuous …"
6. **Failure.** If a call the check needs fails (the second call, or either call at Re-publish), the
   screen shows "ตรวจสอบจังหวะการเล่นของจอในกลุ่มซิงค์ไม่สำเร็จ — เผยแพร่ได้ตามปกติ", styled like
   the conflict-check failure. A Core without the new fields shows nothing. While the calls or this
   Program's stage are pending, Review, the Edit page and Re-publish show a muted
   "กำลังตรวจสอบจังหวะการเล่นของจอในกลุ่มซิงค์…" (only when the pick reaches a synchronized Group;
   ScheduleStep's count line just waits). Publish stays enabled in every case.
7. **Order.** One card, three PRs: this contract (docs), the Core migration on develop (with
   `public/swagger-core-v1-one.json` updated for `/media/publications/conflicts`), then ThunderOne.

## Rejected alternatives

- **Unix epoch as the anchor of every synchronized member** (this ADR's first version, merged as
  proposed in #522). The four whole-Group daily Programs on production, already in phase, would
  enter their loop at a different point every morning (the 2229 s loop: anywhere in about
  37 minutes, moving 1698 s a day) for no gain, while no split Program exists yet.
- **Unix epoch only for Schedules without `daily_start` on synchronized members** (second draft).
  It locks only "One-time only" and "Continuous" Programs with each other: 4 of 76 on production,
  none on a synchronized Group. Mixed with the default "All day", they stay in phase only when the
  loop divides the day's offset from the epoch; every loop on a synchronized Group on production
  (55 s, 276 s, 2229 s) fails, and the offset moves each day. It needs a Core change and the Player
  team's sign-off.
- **Today's local midnight for Schedules without `daily_start` on synchronized members** (raised in
  review). Would also lock "Continuous" with daily Programs that start at 00:00, for any loop
  length. Costs a Core change and the Player team's sign-off for a preset no split Group uses yet.
  This is the upgrade path if "Continuous" Programs on split Groups become common.
- **Borrow the anchor of the first Program playing in the Group.** "First" is not stable: when that
  Program ends, is cancelled, or is a daily window that closes, the anchor moves and every member
  jumps. Choosing among overlapping Programs needs a rule the operator cannot see.
- **Snap start times in ThunderOne.** Cannot restore "starts at clip one": a synchronized member
  switches 15–80 s after the start (poll every 55–65 s plus the Core ADR 0017 barrier of 15 s), and
  for daily Programs the start date-time does not set the phase at all.
- **Store an anchor per Group (`channel_groups.loop_anchor_at`).** A column, a backfill and a
  question of when it resets, for what a shared start time already gives.
- **Keep the A-lite notice.** Long, and it asks for a matching start date-time and forbids
  "เริ่มทันที", which do not matter for daily Programs, while it never mentions the start time of
  day that does.
- **Two rule lines on every pick of a synchronized Group** (2026-12-04 draft, "loop ยาวเท่ากันทุก
  Zone … (All day = 00:00) ไม่ใช้ Continuous"). Shown at the first pick, when nothing can drift yet,
  and on whole-Group picks, which never drift; its words ("loop", "เวลาเริ่มของวัน", "All day =
  00:00") are not how a general user thinks about a screen.
- **A warning-coloured box at the first split pick.** Nothing is out of phase until a second Program
  airs on the other members; a warning there trains the operator to ignore it.
- **Say nothing about unequal Zones until the Player is fixed** (2026-12-08 draft). Part 1 would drop
  the only place ThunderOne states the rule, while the Player bug `14ynqxzmb7t` cuts Zones on every
  synchronized member, whole-Group picks included.
- **Fix `14ynqxzmb7t` on the Players before Part 1.** Needs a Player release on every screen; the
  owner deferred the fix on 2026-12-03. The warning costs ThunderOne only and goes away with the fix.
- **Simulate what each member plays over time** (`effective_segments` plus a loop per segment). It
  gets merges and the Layout winner exactly right. But it needs a horizon for open-ended Schedules
  (the calendar stops at 31 days) and a large RPC, and the merge case it adds was already warned as
  an overlap.
- **Nothing on the editor's Publish Changes** (2026-12-08 review). It is the path ADR 0078 built for
  sending an edited Playlist to air, so a gap there misses the most common way a length changes.
- **The full check on the editor's Publish Changes.** Several Programs re-publish at once and may share
  the content, so comparing one side's new length with the other's old one warns falsely; handling
  that costs more than it catches while no split Program exists.
- **A new Core read RPC** beside `media_schedule_conflicts`. It gives the same answer but needs a new
  route, new grants, and overlap code kept in step with the conflict check.
- **A button that applies the other Program's start time** (2026-12-08). It fixes only the start-time
  case, it moves the airtime the operator chose, and it has no single answer when several Programs
  differ. Upgrade path if start-time mismatches turn out to be common: ThunderOne only, since the
  contract already carries the data.

## Consequences

- Part 1 changes nothing on the Players, in Core or in stored data; it ships with ThunderOne alone.
  Part 2 adds four fields to `media_schedule_conflicts` and no write.
- Between Part 1 and Part 2 ThunderOne states no rule: the line names the split and nothing warns
  when a second Program has a different length or start. The schedule-conflicts warning still
  catches overlap on the same Channel.
- "Continuous" Programs on a split synchronized Group are not locked; Part 2 warns on them.
- Different start times of day put screens out of phase unless they differ by a whole number of
  loops; Part 2 warns on them.
- ThunderOne no longer says that the screens of a split Group change content up to about a minute
  apart before they fall into phase (each member switches on its own poll; a Channel-level split has
  no barrier, ADR 0074 amendment 1). The owner wanted one short line.
- Unchanged ADR 0043 behaviour: an "All day" anchor moves by 86 400 s at local midnight and each
  member takes it on its own next poll, so unless L divides 86 400 s the members can disagree for up
  to about one poll after midnight (the 55 s Program on production jumps 50 s). Read from the
  Windows Player code, not seen on screens.
- Player bug `14ynqxzmb7t` still forces equal Zone lengths until the Player fixes it; Part 1 warns on
  a Layout with unequal Zones on a synchronized Group until then, and Part 2 compares every Zone.
- Publish Changes from the Playlist or Layout editor (ADR 0078) gets the neutral line, not the check:
  the operator learns that a split Program may drift, not that it will. Upgrade path: the full check
  there, once split Programs are common, using both sides' new lengths where they share the content.

## Acceptance check

1. **Part 1, ThunderOne (develop):** picking part of a synchronized Group shows the neutral line,
   naming the Group and the left-out screens, in the wizard's Where to play, Review, Change target
   and Publish Changes; the whole Group or a Channel outside synchronized Groups shows nothing; no
   warning-coloured box appears for the split; Publish stays enabled. A Layout Program with Zones of
   30 s and 20 s on a whole synchronized Group shows the unequal-Zone warning with both lengths, in
   the same four places; equal Zones, or no synchronized Group, show none.
2. **The rule (develop, poll):** on a split synchronized Group, Program A "Every day" 08:00–20:00
   starting yesterday on members 1–2, Program B "Every day" 08:00–20:00 starting today on member 3:
   `media_job_poll` returns today 08:00 +07:00 as `loop_anchor_at` for every member, which is
   neither Schedule's `starts_at` (yesterday 00:00 and today 00:00). A "One-time only" 08:00–20:00
   today on member 3 instead returns the same anchor.
3. **Screens (QA on Staging):** the same setup on real Players with equal loops; filmed screens agree
   within a few frames.
4. **Part 2 (develop):** on a split synchronized Group, Program B (30 s, Every day 08:00) on member 3,
   while Promo A (45 s, Every day 08:00) airs on members 1–2.
   - ScheduleStep shows the count line; Review and Publish Changes show the length line, naming
     members 1–2.
   - B at 60 s, starting 09:00, against A at 60 s, starting 08:00, shows nothing.
   - A set to "Continuous" shows the Continuous line.
   - B at a higher priority than A, with A on the whole Group, still shows the length line (A keeps
     members 1–2).
   - With B already on member 3 at a higher priority, A (45 s) published to the whole Group shows the
     length line naming member 3, from the first call alone.
   - A's Playlist grows to 60 s and A is re-published: its confirm step shows the length line against
     B on member 3. The same change sent from the Playlist editor's Publish Changes shows the neutral
     line naming A; a Playlist whose Programs all reach whole Groups shows none there.
   - Publish stays enabled throughout.
   - Core: for a Layout Program, `zones` equal the per-Zone sums of its newest snapshot, which
     `media_job_poll` serves.
   - ThunderOne `*.check.mts`: which members each plays on (lose, keep, a Layout at equal priority,
     a merge skipped, a whole-Group pick), 0 s Zones dropped, the whole-loop exception, differing
     timezones, an unknown own length, "และอีก N Program", the failure line, and a Core without the
     new fields (nothing shown).

## History

- 2026-12-03: first version (epoch anchor for every synchronized member), two reviews, ClickUp
  subtask.
- 2026-12-04: owner grilling; merged as proposed in #522. A production count the same day showed
  every Program on a synchronized Group is a whole-Group daily Program with long loops; a second
  draft kept daily anchors and used the epoch for the rest; a review then showed daily Programs
  already lock, and the owner chose to change only the notice. A further review narrowed the rule to
  Programs that air at the same time and allowed "One-time only".
- 2026-12-08: owner: no warning at the first pick, a neutral line naming the left-out screens
  instead (Part 1); a warning only when a Program would air alongside another with a different
  length or start (Part 2, needs a Core read RPC); Part 1 first, then grill Part 2's contract.
  Later the same day: Part 1 also warns on a Layout with unequal Zones on a synchronized Group,
  because the rewrite had dropped the only place ThunderOne stated the rule that `14ynqxzmb7t` needs.
  Accepted after the owner's review of #530; pointer added to ADR 0074 and `CONTEXT.md` updated.
  Later the same day, an owner grilling settles the Part 2 contract: extend
  `media_schedule_conflicts`, compare each overlapping Program on the other members, also at
  Re-publish, no start-time button yet; then a review tightened the skip rule. A second review
  added the whole-Group case and one source for this Program's lengths; for the editor path the
  owner chose a neutral line over leaving it unchecked.
- 2026-12-16: after QA round two of v1.8.0 (ClickUp `14ynqxzpp51`), two flat Programs that merge on only
  some members now warn, and step 5 (เผยแพร่) repeats the "ไม่รวม" line of a split Group next to the phase
  lines, so both steps say the same.
