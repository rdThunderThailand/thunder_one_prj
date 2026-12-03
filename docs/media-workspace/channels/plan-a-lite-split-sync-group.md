# A-lite: split a synchronized Channel Group across Programs — Implementation Plan

> **For agentic workers:** execute task by task in the order given. Steps use checkbox (`- [ ]`) syntax.
> Stop and report on any design fork or R0 step (merge, `db push`, delete, cancel). Never commit or
> push unless the person running you says so.

**Goal:** an operator can publish a Program to *some* Channels of a synchronized Channel Group.
Example: screens 1–2 (landscape) and screen 3 (portrait) sit in one Group, and each set gets its own
Program. Instead of Core refusing, ThunderOne warns before publish.

**Card:** ClickUp 14ynqxzkrdd ("Time Sync across Players with different Layouts and media files").
The PO approved A-lite on 2026-12-03, and the owner chose A-lite over B2 (two Groups) the same day.

**Architecture:**
- **Core:** one migration re-creates `public.media_publication_activate` without the
  incomplete-synchronized-Group refusal. Nothing else in the function changes.
- **ThunderOne:** a pure function finds partly-reached synchronized Groups from data the screens
  already load (`ChannelListItem.groups`, which carries `playback_mode`). One notice shows the
  result in the Create wizard and on the Edit page.
- **Docs:** an interim amendment to ADR 0074 §5, Amendment 2 to Core ADR 0017, and one corrected
  sentence in `CONTEXT.md`.

**Tech stack:** Supabase Postgres (plpgsql) and the Supabase CLI in `Thunder_Core`. Next.js, React
and TypeScript in `thunder_one_prj`. Checks are `node <file>.check.mts`; there is no test runner.

## Evidence (and its limits)

**From code (Core `origin/develop`):**
- `media_job_poll` (`20261201100000_sync_barrier_skips_offline_players.sql`):
  - `sync_enabled` comes from the Channel's current membership in any synchronized Group (l.52–59).
  - `loop_anchor_at` is the `starts_at` or `daily_start` of the first slot (l.486–494). The Group
    plays no part in it.
  - Phase = `(server_now − loop_anchor_at) mod loop_duration`.
- **Layouts (zoned):** the payload carries the same `loop_anchor_at`, and each Zone loops on its own
  `loop_duration_seconds` (l.204–211, 279–302; ADR 0044 §10).
- **Overlap:** only the top priority tier plays.
  - If that tier holds a Layout, the most recently activated Publication takes the screen alone
    (l.165–176).
  - Otherwise, Playlists in that tier are merged into one loop.
  - Priority therefore matters only when two Programs overlap on one Channel, which obligation 3
    rules out. This is a code reading; the real-screen test did not cover it.
- **No barrier for direct Channel targets:** `publication_snapshot_group_members` is written only for
  `target_type = 'group'`. Split Programs therefore switch when ready, then phase-lock.

**From the real-screen test on develop, 2026-12-03 (B2 rig):**
- **Rig:** 3 Players; two synchronized Groups (`zz-b2-landscape` = ch1 + ch2, `zz-b2-portrait` = ch3);
  two Programs with the same start T and the same 30 s loop. Each Program was a **one-clip Playlist**
  with an equal priority.
- **Barrier:** ch1 and ch2 shared `activate_at` 15:13:02.126. ch3 had its own, 15:12:50.104.
- **Heartbeat:** `sync_loop_duration_seconds` was 30 on all three. Over 10 min, `sync_phase_error_ms`
  stayed between −28 and −51 ms with no growth.
- **Video:** reading the burned-in frame counter, the three screens differed by 0–3 frames (≤ 100 ms)
  with no drift over the recording. This was filmed through remote desktop, so it is an upper bound.
- **Refusal timing:** the current incomplete-Group refusal appears only on Publish. The wizard shows
  no warning before it.
- **Layouts (Phase L, same rig, 16:15–16:40):** server data correct, but the Player whose Layout had a
  20 s Zone first cut its 30 s `main` clip every 20 s. Player bug ClickUp `14ynqxzmb7t`, parked by the
  owner; obligation 2 is therefore "every Zone equal". The heartbeat does not show the cut: it reports
  the first Zone's loop. Fall-back to the Playlists at 16:40: all three on 30 s at −8 to −64 ms within
  two minutes (heartbeat only).
- **Not tested:**
  - a Layout set whose Zones are all equal (the workaround);
  - a direct Channel target inside one Group (this plan's exact case; Task 5 does it);
  - a late joiner;
  - playback logs from dev1 and dev2, which sent none.

## Global constraints

- **Worktrees**, both on branch `fix/CU-14ynqxzkrdd-split-sync-group`:
  - Core: `/Users/arty/Desktop/Thunder/project/Thunder_Core-a-lite`, from `origin/develop`;
  - FE: `/Users/arty/Desktop/Thunder/project/thunder_one_prj-a-lite`, from `origin/dev`.
- **Core migration rules** (`AGENTS.md`, `docs/database/migration-workflow.md`):
  - create the file with `supabase migration new`;
  - never run `supabase db push`, because CI pushes to develop on merge;
  - the PR carries the migration, its rollback and its test.
- **Function signature stays** `public.media_publication_activate(uuid, uuid, uuid)`. Use
  `CREATE OR REPLACE`, and repeat the original `REVOKE ALL … FROM PUBLIC, anon, authenticated` and
  `GRANT EXECUTE … TO service_role`. The develop ACL today is `{postgres=X, service_role=X}`.
- **Keep both refusals:** `cannot activate a direct device target inside a synchronized group`, and
  ADR 0099's `these channels are not active`.
- **FE rules:**
  - tokens only, no raw palette classes;
  - no `any`;
  - copy in Thai;
  - icons from `src/components/ui/icons.tsx`;
  - new files ≤ 300 lines; a file already over 300 (`PublicationEditPage.tsx`, 330) may gain at
    most 3 lines.
- **Keep the incomplete branch of `syncGroupMessage`** in `src/lib/api/publish-cause.ts`, and its
  assertion in `api-error.check.mts`. Core `main` (prod) still raises it until the next Core
  release.
- **The operator obligations are exactly three:**
  1. **Same start:** the Programs share an exact start date-time (or `daily_start`), never "start now".
  2. **Same loop length:** for Layouts, every Zone of every Layout in the Group has the same loop
     length. The Phase L test (2026-12-03) found the Player cuts every Zone at the first Zone's loop
     (ClickUp `14ynqxzmb7t`, parked); equal Zones avoid it (untested).
  3. **No overlap:** no other Program plays on those Channels in that window.
- **Release order:** the FE notice reaches prod in the same release as the Core change, or after it.
  If it lands first, users are warned that publish will work and are then refused.

## Review focus

1. **Group plus a member:** a Group picked whole **and** one of its members picked directly →
   complete, no warning.
2. **Every member picked directly:** all members of a synchronized Group picked as Channels, none
   through the Group → complete, no warning.
3. **Reached through an independent Group:** a Channel in a synchronized Group, reached only
   through an `independent` Group → warns for the synchronized Group. Picking an independent Group
   cannot slip past the warning (ADR 0074 §5).
4. **Saved targets:** the Edit page publishes a Program whose **saved** targets already split a Group,
   with no target change this session → the Publish Changes dialog still warns.
5. **Two Groups:** one selection partly reaches two synchronized Groups → one line per Group. Groups
   are sorted by name, and missing Channels by name.

All five are asserted in Task 2's check file.

---

### Task 1: Core — activate no longer refuses a partly-reached synchronized Group

**Files:**
- **Create:** `supabase/migrations/<ts>_activate_allows_split_sync_group.sql`, with
  `supabase migration new activate_allows_split_sync_group`.
- **Create:** `supabase/rollback/<ts>_activate_allows_split_sync_group.rollback.sql`.
- **Create:** `supabase/tests/split_sync_group_test.sql`.

**Interfaces:** none new. The signature and return shape (`publication_id`, `job_id`,
`target_device_count`) stay the same.

- [ ] **Step 1: Write the test.** Model it on `supabase/tests/sync_barrier_skips_offline_test.sql`:
  - a `DO $test$` block builds its own fixture;
  - on success it ends with `RAISE EXCEPTION 'SPLIT_SYNC_GROUP_RESULT: PASS'` (the repo convention
    read by `db-dry-run.sh`);
  - on failure it raises `'SPLIT_SYNC_GROUP_RESULT: FAIL <reason>'`.

  **Fixture:** one tenant (from the first campaign), two Players, two active Channels, and one
  `synchronized` Group holding both.
  - **Case A:** a Program with one `channel` target (Channel A) and a one-item Playlist. Call
    `public.media_publication_activate`. Expect:
    - no exception;
    - a `job_id` that is not null;
    - one `publish_job_targets` row, for Player A;
    - **zero** `publication_snapshot_group_members` rows for its snapshot (no barrier).
  - **Case B:** a Program with a `device` target on Player B, inside a nested
    `BEGIN … EXCEPTION WHEN others` block. Expect the message to contain
    `direct device target inside a synchronized group`. The old function raises `incomplete`
    first, so Case B tells the old and new functions apart.
- [ ] **Step 2: Create the migration.**
  - Copy `CREATE OR REPLACE FUNCTION public.media_publication_activate` from
    `supabase/migrations/20261122090652_channel_tombstone_guards.sql` lines 215–643, including the
    `REVOKE`/`GRANT` at 642–643. **Not the baseline.** Develop's `md5(prosrc)` is
    `e7342f5a6c92ba6710e02aedcdd5f355`, which matches this slice.
  - Delete exactly three things:
    - the declaration `v_group_blocked text;`;
    - the `SELECT string_agg(format('%s (missing: %s)', …)) INTO v_group_blocked … WHERE
      jsonb_array_length(warning->'missing') > 0;` statement;
    - the `IF v_group_blocked IS NOT NULL THEN RAISE … synchronized group target is incomplete … END IF;`.
  - Keep `v_group_warnings := media_core.publication_group_warnings(…)`, which the direct-device
    check uses.
  - Header comment: `-- ADR 0074 §5 amendment 1 (A-lite, ClickUp 14ynqxzkrdd): a Program may reach
    part of a synchronized Group; ThunderOne warns before publish.`
- [ ] **Step 3: Write the rollback.** It is the unmodified function from `20261122090652` with the
  same `REVOKE`/`GRANT`, in the style of the existing `supabase/rollback/*.rollback.sql`.
- [ ] **Step 4: Check the diff.** Run `git diff --no-index` between the 215–643 slice and the new
  file. Only the three deletions and the header may differ.
- [ ] **Step 5: Run the guards.** Run `scripts/migration-guards.sh`, then `scripts/db-dry-run.sh`,
  which rolls back. Expected:
  - the guards pass;
  - the dry-run reports `SPLIT_SYNC_GROUP_RESULT: PASS`;
  - `supabase db push --dry-run` lists only the new file.
- [ ] **Step 6: Stop.** Report the diff summary and the dry-run output. Do not commit.

### Task 2: FE — detect a partly-reached synchronized Group

- [ ] **Step 0:** run `pnpm install` in the FE worktree. It has no `node_modules`.

**Files:**
- **Create:** `src/features/media-workspace/publications/split-sync-groups.ts`.
- **Create:** `src/features/media-workspace/publications/split-sync-groups.check.mts`.

**Interfaces (produces):**
```ts
export type SplitSyncGroup = { groupId: string; groupName: string; reached: string[]; missing: string[] };
/** Synchronized Groups that `selection` reaches only in part. Members come from `channels[].groups`.
 *  A Group picked whole is complete. */
export function splitSyncGroups(channels: readonly ChannelListItem[], selection: TargetSelection): SplitSyncGroup[];
export function splitSyncGroupText(split: SplitSyncGroup): string;
export const SPLIT_SYNC_OBLIGATIONS: string;
```
- **Sorting:** `reached` and `missing` hold Channel **names**, sorted with `localeCompare`. The
  result is sorted by `groupName`.
- **Reached Channels:** reuse `reachedChannels` from `target-picker.ts`. Pass the **full** Channel
  list, never `targetableChannels(...)`, because an inactive member still counts as missing.
- **Copy, verbatim:**
  - `splitSyncGroupText`:
    `` `กลุ่มซิงค์ ${groupName}: Program นี้เล่นแค่ ${reached.join(", ")} ไม่รวม ${missing.join(", ")}` ``
  - `SPLIT_SYNC_OBLIGATIONS`:
    `"จอในกลุ่มจะยังเล่นตรงจังหวะกันก็ต่อเมื่อ Program ของจอที่เหลือเริ่มเวลาเดียวกันเป๊ะ (ไม่ใช้ \"เริ่มทันที\") ความยาว loop เท่ากัน (ถ้าเป็น Layout: ทุก Zone ในทุก Layout ต้องยาวเท่ากัน) และไม่มี Program อื่นซ้อนบนจอชุดนี้ในช่วงเวลานั้น ตอนเริ่มเล่นแต่ละชุดจะสลับเนื้อหาไม่พร้อมกัน แล้วค่อยเข้าจังหวะเดียวกัน"`

- [ ] **Step 1: Write the check.** Write `split-sync-groups.check.mts` with `node:assert` only, in the
  style of `target-picker.check.mts`.

  **Fixture:**
  - sync Group `S` = {`c1` "Zeta", `c2` "Alpha", `c3` "Mid"}, named so that insertion order is not
    alphabetical;
  - sync Group `T` = {`c4`, `c5`};
  - independent Group `I` = {`c1`, `c6`}, so `c1` is in both `S` and `I`.

  **Assertions:**
  - pick c1 + c2 → `[{groupName:"S", reached:["Alpha","Zeta"], missing:["Mid"]}]`;
  - pick Group S + c1 → `[]` (Focus 1);
  - pick c1, c2 and c3 directly → `[]` (Focus 2);
  - pick Group I → one entry for S, with reached `["Zeta"]` (Focus 3);
  - pick c6 → `[]`;
  - `splitSyncGroups(channels, selectionFromTargets(savedTargets))`, where saved targets are channel
    targets c1 + c2 → same as the first case (Focus 4);
  - pick c1 + c4 → two entries, S before T (Focus 5);
  - `splitSyncGroupText` of the first case equals the verbatim string.
- [ ] **Step 2: Confirm it fails.** Run
  `node src/features/media-workspace/publications/split-sync-groups.check.mts`. Expected: fails,
  because the module is missing.
- [ ] **Step 3: Implement** `split-sync-groups.ts`.
- [ ] **Step 4: Run the check again.** Expected: exit 0.

### Task 3: FE — show the warning wherever targets are chosen or published

**Files:**
- **Create:** `src/features/media-workspace/publications/components/SplitSyncGroupNotice.tsx`.
- **Modify** the following four places so each renders `<SplitSyncGroupNotice channels={…} selection={…} />`.
  - **`components/WhereToPlayPanel.tsx`** (wizard, "Where to Play"): below the tab body, so the
    warning shows on both the Channels and Channel Groups tabs.
  - **`components/ReviewStep.tsx`** (wizard, Review): beside the checklist. The file is at 288
    lines, so add only the import and one element.
  - **`components/edit/ChangeTargetModal.tsx`** (Edit, while targets change):
    - pass **`allChannels`**, not `channels`. In that scope `channels` is
      `targetableChannels(allChannels)` (l.63) and would hide inactive members;
    - pass the modal's working selection.
  - **`components/edit/PublishChangesDialog.tsx`** (Edit, the last gate):
    - add props `channels: readonly ChannelListItem[]` and `selection: TargetSelection`;
    - render the notice in the dialog body.
  - **`components/PublicationEditPage.tsx`** (330 lines, at most 3 more): pass `channels={edit.channels}`
    and `selection={selectionFromTargets(state.targets)}` to `PublishChangesDialog`. This covers
    Focus 4.

**Interfaces (consumes):** Task 2's `splitSyncGroups`, `splitSyncGroupText` and
`SPLIT_SYNC_OBLIGATIONS`; `TargetSelection` and `selectionFromTargets` from `target-picker.ts`.

- **Component signature:** `SplitSyncGroupNotice({ channels, selection }: { channels: readonly ChannelListItem[]; selection: TargetSelection })`.
- **Rendering:**
  - returns `null` when the list is empty;
  - otherwise renders `role="status"` with `ProblemTargetsNotice`'s classes
    (`rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning`): one line per Group, then
    `SPLIT_SYNC_OBLIGATIONS`.
- **Advisory only:** it never disables Publish.
- **Accepted limitation:** if the Edit page fails to load Channels (`useProgramEdit.ts:52-58` swallows
  the error), the list is empty and no warning shows.
- [ ] **Step 1: Wire it in.** Create the component and wire the five files. Add no new fetch.
- [ ] **Step 2: Check.** Run `pnpm exec tsc --noEmit` and `pnpm lint`, and every `*.check.mts`
  under `src/features/media-workspace/publications/`. Expected: no new errors, and the line limits
  above hold.

### Task 4: Docs

**Files:**
- **Modify `docs/adr/0074-channel-one-player-and-channel-group.md` (FE):**
  - **Pointer:** add one line at the top, next to the existing ADR 0132 pointer (l.7–8):
    "§5's incomplete-synchronized-Group refusal is lifted by amendment 1 (2026-12-03, interim
    A-lite)."
  - **Amendment:** at the end of §5, add "Amendment 1 (2026-12-03, interim A-lite)", stating:
    - first activation no longer refuses a Program that reaches part of a synchronized Group, and
      ThunderOne warns instead;
    - the three operator obligations;
    - a direct Channel target gets **no barrier**;
    - the device-target refusal and ADR 0099 still hold;
    - `media_publication_get.group_warnings` now returns a non-empty `missing` for split Programs
      for their whole life (no FE reader today);
    - the evidence and its limits, from this plan (Layouts untested);
    - the long-term path is option C (one Program, base content plus per-Channel overrides, one
      barrier).
- **Modify `CONTEXT.md` l.173 (Synchronized Playback):**
  - "provided the members hold the same content" becomes "provided the members share the loop
    anchor and loop length";
  - if the entry says activation against a partly-covered synchronized Group is blocked, rewrite it
    to cite ADR 0074 amendment 1.
- **Modify `Thunder_Core-a-lite/docs/adr/0017-synchronized-group-activation-barrier.md`:** add
  "## Amendment 2 — split Programs are outside the barrier (2026-12-03)", in the style of
  Amendment 1 (l.143). It says that since ThunderOne ADR 0074 amendment 1, a Program may reach part
  of a synchronized Group through direct Channel targets; those Channels get no frozen
  group-member rows and switch when ready.
- [ ] **Step 1: Write all three.** No new ADR number.

### Task 5: verify and hand back (main session)

- [ ] **Read the diffs.** The main session reads `git diff` in both worktrees line by line; the
  report alone is not trusted.
- [ ] **R0 (the owner's yes):** commit, push, open the Core PR into `develop`, then merge. After CI
  pushes, compare develop's `md5(prosrc)` with the file.
- [ ] **HTTP/UI check on develop**, using the zz-b2 rig. Each step that changes data needs the
  owner's yes.
  1. Cancel the live `zz-b2-L` and `zz-b2-P` Programs, if they are still Active or Scheduled.
     Otherwise they break obligation 3.
  2. Move `zz-b2-ch3-portrait` with `media_channel_set_groups` on ch3, from `zz-b2-portrait` to
     `zz-b2-landscape`. Adding it to a second synchronized Group is refused with `already
     synchronized elsewhere`.
  3. Create two Programs with the same start T: one targets ch1 + ch2 directly, the other ch3
     directly. Expected:
     - the notice shows in the wizard before Publish;
     - both Programs publish;
     - the screens phase-lock.
  4. **Layout run:** repeat step 3 with two Layouts whose main Zones have equal loop lengths. This
     covers the card's main case.
  5. Restore ch3's membership afterwards. Deleting the zz-b2 objects is R0 and a separate request.
- [ ] **Browser verification:** only after asking the owner (CLAUDE.md §3).
- [ ] **FE PR:** stays Draft until verified. Ask whether the PR text is Thai or English.
- [ ] **Prod:** rides the next Core release (migrations are never selective, ADR 0025 rule 6). FE
  follows the release order in Global constraints.
- [ ] **Follow-up (not this plan):** after Core `main` ships the change, remove the incomplete branch
  from `publish-cause.ts` and its assertion.
