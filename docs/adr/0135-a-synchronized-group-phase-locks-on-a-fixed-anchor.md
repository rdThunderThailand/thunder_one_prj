# 0135 — A synchronized Group phase-locks on a fixed anchor, not on each Schedule's start

Status: proposed (2026-12-03, ClickUp `14ynqxzmc74`, a subtask of the A-lite card `14ynqxzkrdd`;
scrutiny round 1 applied 2026-12-03; owner decisions in a grilling session 2026-12-04; scrutiny
round 2 applied 2026-12-04). Gate before `accepted`: see "Gate" below. No implementation starts in
any repository before this ADR is accepted.
**Workspace:** media
**Amends:** ADR 0043 Decisions 1–2 (the anchor), for Channels in a synchronized Group only. ADR 0074 §5
("ADR 0043's Schedule-derived `loop_anchor_at` are unchanged") and §5 amendment 1 (operator
obligation (1) and the warning text). On acceptance the same PR adds pointers to 0043 and 0074,
updates `CONTEXT.md` (Zone, Synchronized Playback) and
`docs/media-workspace/layouts/phase-0/contract-v2-zones.md` (anchor line); the Core PR of Part 1
updates `Thunder_Core/docs/media/player-time-sync-integration.md` (the anchor definition the Player
team reads).

## Context

ADR 0074 §5 amendment 1 (A-lite) lets one synchronized Group play several Programs, for example a
landscape Layout on screens 1–2 and a portrait Layout on screen 3. The Player computes
`phase = (server_now − loop_anchor_at) mod loop_duration` (ADR 0042, 0043). `loop_anchor_at` is the
`starts_at` of the Schedule that owns the loop's first slot, or today's `daily_start` (ADR 0043
Decisions 1–2, `media_job_poll`). Two Players are in phase when their loop lengths are equal and
their anchors differ by a whole number of loops.

A-lite states obligation (1) as "the same exact start". The real condition is weaker: the starts
must differ by a whole number of loops. 10:00:00 and 10:07:00 with a 30 s loop are in phase
(420 s = 14 loops); 10:00:00 and 10:00:07 are 7 s apart for as long as both play. Operators cannot
be expected to do that arithmetic, and the anchor of a member is not even stable under ADR 0043:

- it is the start of whichever Program owns the first slot, so it moves when an overlapping Program
  starts or ends;
- a `daily_start` Schedule next to a fixed `starts_at` Schedule drifts by one day's remainder every
  day unless the loop length divides 86 400 s;
- editing or republishing either Program changes its start.

The owner asked for a "lock": a Program on a synchronized Group follows the Group's timing instead of
its own start time.

## Decision

1. **Fixed anchor for every synchronized member.** When the polling Player's Channel is a member of a
   synchronized Group (`v_sync_enabled` in `media_job_poll`), `loop_anchor_at` is the Unix epoch,
   whatever Programs it plays: a Program on the whole Group, on part of it, or on one member. Any two
   Programs with equal loop length are then in phase whatever their start times. Applying it only
   while a Group is split was rejected: the poll would have to decide "split or not" on every call,
   and the anchor would flip, and every member jump, as Programs come and go.
   Channels outside a synchronized Group keep the ADR 0043 value. No Player reads it today: the
   Windows Player uses the anchor only when `sync_enabled` is true (`Services/SyncService.cs:624`,
   `Services/TimeSyncService.cs`), which is the same condition, and the Android Player reads no
   anchor. The branch is kept because it is the smaller change; removing the ADR 0043 derivation
   altogether is a possible later clean-up.
2. **The value, in order.** Empty loop: `null`, as ADR 0043 Decision 3. Otherwise, a synchronized
   member: `'1970-01-01T00:00:00Z'`, returned explicitly. Otherwise: the ADR 0043 value. The epoch
   needs no timezone; in a UTC+7 tenant every loop length that divides 3600 s (30 s, 1, 2, 5, 10 min)
   puts round local times on its grid.
3. **No schema, no Player change.** The value is computed inside `media_job_poll`, as ADR 0043
   Decision 5 did. The Player contract keeps `loop_anchor_at`; only its value changes, and a Player
   picks up the new value on its next poll. Zoned Layout payloads already share one
   `loop_anchor_at` (ADR 0044 §10), so Zones follow without change. Checked in the Players
   (2026-12-04): the Windows Player subtracts `DateTimeOffset` values into 64-bit ticks
   (`Services/TimeSyncService.cs:162`) and into a `double` of seconds for preload
   (`Services/ActivationPreloadSelection.cs:21-22`, about 0.2 µs resolution at 1.8 × 10⁹ s), and
   already falls back to the epoch when no anchor is sent, so an anchor decades in the past is safe.
   The Android Player does not implement synchronized playback.
4. **Entry point in the first loop is accepted; no snapping.** A synchronized member does not switch
   at `starts_at`: the poll serves nothing before it, the next poll comes 55–65 s later, and the
   Core ADR 0017 barrier adds 15 s, so the switch lands 15–80 s after the start (develop,
   2026-12-03: 50–77 s). It enters the loop at `(switch − anchor) mod L`. Under ADR 0043 that is
   15–80 s past the loop start; with the epoch it is anywhere in `[0, L)`. For a loop as short as
   that delay nothing changes in practice (develop, 30 s loops: entry points 0.7–20.1 s already).
   For a long loop the first pass may start far into it: a 10-minute loop can skip up to almost
   10 minutes of its first pass. Every later pass is whole and in phase. The owner accepted this on
   2026-12-04. Snapping the typed start to a loop boundary was dropped: it cannot restore "starts at
   clip one", because the switch never happens at `starts_at`.
5. **What the operator still owns.** Obligation (1) is gone. Obligations (2) equal loop length, every
   Zone, and (3) no overlapping Program on those Channels remain. Overlap matters because
   `media_job_poll` merges equal-priority flat Programs into one longer loop, and a Layout takes the
   screen when it is the latest activated, so one member can change its effective loop.
6. **Delivery in two parts.**
   - **Part 1:** Decision 1 in Core. In ThunderOne the A-lite notice is replaced by two lines, shown
     whenever a target reaches a synchronized Group, in part or whole:
     "จอที่เลือกอยู่ในกลุ่มซิงค์ <ชื่อ>" and "ทุก Program ในกลุ่มต้องมี loop ยาวเท่ากัน (ทุก Zone)".
     The second line stands in for the Part 2 warning and goes when Part 2 ships (owner confirmed
     both lines, 2026-12-04). The rest of the
     A-lite obligation paragraph is removed. Overlap keeps the existing schedule-conflicts warning.
     Advisory; Publish is never disabled.
   - **Part 2:** a length warning, "loop ของ Program นี้ยาว <X> วิ ไม่เท่ากับ <Y> วิ ที่กลุ่ม <ชื่อ>
     เล่นอยู่". Its input is a new Core read RPC that returns, for each other member of the Group and
     each Zone, the effective loop in this Program's window after the merge and Layout-winner rules
     of `media_job_poll`. The RPC contract (what "this Program's window" is for an open-ended
     Schedule, what to show when the members disagree among themselves) is decided in its own
     grilling and recorded as an amendment to this ADR before Part 2 is built. An operator-set loop
     length on the Group was rejected: it goes stale and adds a setting.
7. **Existing data is not rewritten.** Programs published before Part 1 keep their stored start
   times. On the deploy that ships Part 1, each member of a synchronized Group moves to the new
   anchor on its own next poll (55–65 s jitter), so members can be out of phase with each other for
   up to about a minute. Whether the screen cuts mid-clip at that moment is not verified. When to
   deploy is chosen at release (R0).

## Gate

Before `accepted`:

1. The owner runs a read-only count on production (`.docs/adr0135-prod-impact-count.sql`, local):
   synchronized Groups, their members, Programs that reach them (directly or through the Group) and
   are still on air, and how many of those Schedules carry `daily_start`, with the loop lengths of
   the long loops. Production is not readable by the agent.
2. The signage / Player team accepts Decision 4 for synchronized Groups: the first pass of a Program
   may start anywhere in its loop, which matters only for loops much longer than about a minute.
   They reported mid-loop entry as a production problem in 2026-08 (ADR 0043 Context).

## Rejected alternatives

- **Borrow the anchor of the first Program playing in the Group.** "First" is not stable: when that
  Program ends, is cancelled, or is a daily window that closes, the anchor moves and every member
  jumps. Choosing among overlapping Programs needs a rule the operator cannot see.
- **Snap start times in ThunderOne only, keep ADR 0043 anchors.** ThunderOne sets the new start to
  `other.starts_at + k·loop`. Rejected because the anchor it aligns to is not stable (Context), so
  the alignment silently breaks later, and it still needs the Part 2 RPC to know what the other
  members play.
- **Midnight 2000-01-01 in the first-slot Schedule's timezone.** Adds a timezone dependency for no
  gain in a single-timezone tenant, and the constant would change when the first-slot Schedule
  changes.
- **Store an anchor per Group (`channel_groups.loop_anchor_at`).** Any constant does the same job
  (ADR 0043 "What does not change": the anchor cancels between Players that share it). A column adds
  a backfill and a question of when it resets.
- **Keep A-lite as is.** Leaves the start arithmetic on the operator and an anchor that moves under
  them.

## Consequences

- On a synchronized member the first pass of a Program enters at an arbitrary point of its loop
  instead of 15–80 s past the start (Decision 4). Felt only for long loops.
- On develop 42 of 198 Schedules carry `daily_start` (2026-12-03), none of them on a synchronized
  member. The ADR 0043 `daily_start` override no longer applies to synchronized members.
- The Core ADR 0017 barrier is unchanged: it decides when members switch, the anchor decides where
  in the loop they land.
- Player bug `14ynqxzmb7t` (every Zone uses the first Zone's loop under sync) still forces equal Zone
  lengths until the Player fixes it; the Part 1 notice says so.
- `sync_phase_error_ms` is measured by each Player against the anchor it was sent, so it does not
  show whether two members share an anchor; it cannot prove this ADR on its own.
- A Channel that moves into or out of a synchronized Group changes anchor on its next poll.

## Acceptance check (Part 1)

On develop, three Players, one synchronized Group, loop 30 s in every Zone: Program A on members 1–2
starts 10:00:00, Program B on member 3 starts 10:00:07.

1. **Control, before the Core change:** filmed screens show member 3 about 7 s apart from 1–2.
2. **Poll (SQL/HTTP):** after the change, `media_job_poll` for each member returns
   `loop_anchor_at = 1970-01-01T00:00:00Z`; a Channel outside synchronized Groups still returns its
   Schedule's `starts_at` (or `daily_start`), and a Player with no slots returns `null`.
3. **Screens (the pass criterion):** after the change, filmed screens agree within a few frames
   within about a minute of B starting.
4. **ThunderOne:** picking a member or the whole Group shows the two Part 1 lines; a Channel outside
   synchronized Groups shows nothing.
