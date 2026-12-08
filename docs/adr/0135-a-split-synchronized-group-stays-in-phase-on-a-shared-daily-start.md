# 0135 — A split synchronized Group stays in phase on a shared daily start

Status: accepted (2026-12-08, owner review of #530; Part 2's contract is still open, see Gate).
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
   Advisory: Publish stays enabled. It needs a new Core read RPC; see Part 2 contract.
5. **Order.** Part 1 ships first, ThunderOne alone. Part 2 is built after its contract is grilled
   and recorded here.

## Gate

Part 1: none before `accepted` beyond the owner's review; nothing changes on the Players or in Core.
Part 2: its contract below is settled and recorded in this ADR before it is built.

## Part 2 contract (open)

The RPC returns, for each other member of the Group and each Zone, the effective loop length and
start time of day in this Program's window, after the merge and Layout-winner rules of
`media_job_poll`. Open: what "this Program's window" is for an open-ended Schedule; what to show
when the other members disagree among themselves; whether a start time that differs by a whole
number of loops still warns; whether Change target and Publish Changes call it too. An
operator-set loop length on the Group was rejected: it goes stale and adds a setting.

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

## Consequences

- Part 1 changes nothing on the Players, in Core or in stored data; it ships with ThunderOne alone.
  Part 2 adds one Core read RPC and no write.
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
4. **Part 2:** written with its contract.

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
