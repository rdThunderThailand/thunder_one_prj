# ADR 0135 Part 2: sync-phase mismatch lines — Implementation Plan

> **For agentic workers:** execute task by task in the order given. Steps use checkbox (`- [ ]`) syntax.
> Stop and report on any design fork or R0 step (merge, push, `db push`, delete). Never commit or push.

| Phase | Status | Not tested / blocked | Next |
|---|---|---|---|
| 1. Pure logic + check | ✅ 2026-12-08 | | |
| 2. Wizard (ScheduleStep count, Review lines) | ✅ 2026-12-08 | | |
| 3. Edit page Publish Changes | ✅ 2026-12-08 | | |
| 4. Re-publish confirm + editor neutral line | ✅ 2026-12-08 | | |
| 5. Checks (check script, tsc, lint) | ✅ 2026-12-08 | 40 checks, tsc, eslint clean | |
| 6. Browser on develop | ✅ 2026-12-09 | W1–W6, E1, R1 (Layout Program), P1, P2 pass on `zz-n620-*`. A muted "กำลังตรวจสอบ…" line shows while the check runs, then the lines replace it: Review ~3.3 s, Edit ~0.5 s, Re-publish ~2 s (local dev server) | Owner review, then delete `zz-n620-*` (R0) |

**Changed from the plan while building:**
- ScheduleStep is rendered by `ProgramStep`, not `CreatePublicationPage`; `syncPhase` goes through
  `ProgramStep`. Its own lengths come from the stage preview `ProgramStep` already loads (same
  `compositionZoneDurations` over the same stage, updates after How to Play), not a second `loadProgramStage`.
- `useProgramZoneDurations(content, isNeeded = true)`: Change Target passes `type === "composition"`
  so a Playlist Program does not fetch its stage there (only the unequal-Zone warning reads it).
- Check assertion 2 used 09:00 vs 08:00 at 45 s, but one hour is 80 whole loops; it uses 09:01.
- The wizard resets `syncPhase` to `checking` when a new conflict round starts, so stale lines go.

**Goal:** Warn, never block, when this Program and another Program on a split synchronized Group
would play out of phase: different loop lengths, start times, timezones, or a Continuous schedule.

**Spec:** `docs/adr/0135-a-split-synchronized-group-stays-in-phase-on-a-shared-daily-start.md`,
"Part 2 contract" (rules 1–6, Editor path) and Acceptance check 4. ClickUp `14ynqxzn620`.
Core side is merged (Thunder_Core #500, on develop): `POST /media/publications/conflicts` rows now
carry `zones [{loop_duration_ms}]`, `recurrence`, `timezone`, `device_ids`.

## Facts already checked — do not re-derive

- Core flags are priority-only: `would_suppress` = this Program ranks higher, `would_be_suppressed`
  = lower, both false = equal priority. `blocks` = equal priority and either side is a Layout.
- `checkScheduleConflicts(payload)` (`services/publications-api.ts:221`) returns `[]` for empty
  `device_ids`; `publication_id` excludes this Program from the rows.
- `reachedChannels(channels, selection)` (`target-picker.ts`) = Channels picked directly or through a
  picked Group. A member plays only if it has `player`; map `device_ids` → Channel via `channel.player.id`.
- `scheduleToDraft(schedule, today, timezone)` (`schedule-preset.ts:99`): `mode === "continuous"`
  for Continuous; `dailyStart` = start of the daily window, or of a One-time range. `today` is only
  used when `schedule` is null. Stored `daily_start` may come back as `HH:MM:SS`: compare `slice(0, 5)`.
- `compositionZoneDurations(preview, assetsById)` works on a Playlist stage too (one Zone).
  `loadProgramStage(content)` throws for video/image Programs → treat as unknown length.
- Part 1's length format lives inline in `unequalZoneText` (`split-sync-groups.ts:64`).

## Global constraints

- Advisory only: nothing disables Publish. A Core row without the new fields → show nothing.
- UI per `AGENTS.md` (thunderone-ui, media): tokens only. Warning lines reuse the existing
  `rounded-lg bg-warning-muted px-… py-… text-sm text-warning` boxes or ReviewChecklist's `Warning`.
  The failure line and the editor neutral line use `text-sm text-muted-foreground`.
- Pure logic in `publications/sync-phase.ts`, imports with `.ts` extensions (runnable by `node`).
- Do not grow `CreatePublicationPage.tsx` (544), `PublicationDetailPage.tsx` (556) or
  `usePublishDraft.ts` (408) beyond the few lines named below; new UI goes in new files ≤ 200 lines.
- No new dependency. No `any`. Lint rule: no synchronous `setState` in an effect body.

### Exact copy

- Mismatch line, built from parts (examples are ADR rule 5):
  `${self} แต่ ${placements} เล่น ${name} ${other} ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ`
  - `self` = `"Program นี้" + desc(self)` (no space after นี้)
  - `other` = `desc(other)`, prefixed `"ที่"` (no space) when the length is not shown
  - `desc(side)` = parts joined by `" "`: `ยาว ${lengths}` when lengths differ; then, when start /
    timezone / Continuous differ: `ตั้งเวลาแบบ Continuous` for a Continuous side, else
    `เริ่ม ${HH:MM}` plus ` (${timezone})` when the timezones differ
  - `placements` = `${names.join(", ")} ในกลุ่มซิงค์ ${groupName}` joined by `" และ "`
  - `lengths` = distinct whole seconds, each `N วิ` under 60 else `formatDuration(n)`, joined `" / "`
- After 3 lines: `และอีก ${n} Program`
- Failure: `ตรวจสอบจังหวะการเล่นของจอในกลุ่มซิงค์ไม่สำเร็จ — เผยแพร่ได้ตามปกติ`
- ScheduleStep count: `พบ ${n} Program ที่ทำให้จอในกลุ่มซิงค์เล่นไม่ตรงจังหวะ — ดูรายละเอียดในขั้นตอน Review`
- Editor neutral line: `${programName} อยู่ในกลุ่มซิงค์ ${groupNames.join(", ")} แค่บางจอ — ถ้าความยาวเปลี่ยน จอในกลุ่มนี้อาจเล่นไม่ตรงจังหวะ`

## Review Focus

1. A Program whose own Zones differ (Layout 30/20 s): no length compare (Part 1 warns); start and
   Continuous still compared.
2. Same Program returned by both calls: merge rows by `publication_id`, union `device_ids`.
3. A member with no Player: neither side plays there; not named.
4. `daily_start` `"08:00:00"` vs `"08:00"`: equal.
5. First call failed in the wizard / Edit dialog: the conflict failure already shows; no second
   failure line.

---

### Task 1: Pure logic + check

**Files:** Modify `publications/types/index.ts` (`ScheduleConflict`), `publications/split-sync-groups.ts`
(extract `formatZoneSeconds`). Create `publications/sync-phase.ts`, `publications/sync-phase.check.mts`.

**Interfaces (produces):**

```ts
// types/index.ts — ScheduleConflict gains (optional: old Core omits them)
zones?: { loop_duration_ms: number }[]; recurrence?: Recurrence; timezone?: string; device_ids?: string[];

// split-sync-groups.ts — reuse in unequalZoneText
export function formatZoneSeconds(seconds: number): string; // "N วิ" < 60, else formatDuration

// sync-phase.ts
export type SyncPhaseSelf = {
  publicationId: string | null; channels: readonly ChannelListItem[]; selection: TargetSelection;
  schedule: PublicationSchedule; priority: Priority; isLayout: boolean;
};
export type SyncPhaseRows =
  | { status: "idle" } | { status: "checking" } | { status: "failed" }
  | { status: "done"; self: SyncPhaseSelf; rows: ScheduleConflict[] };
export const SYNC_PHASE_FAILED: string;
/** Players of synchronized-Group members `selection` leaves out, for Groups it reaches in part. */
export function syncPhaseOtherDeviceIds(channels, selection): string[];
/** No synchronized Group reached → [] with no call. `firstCall` null → make it here (Re-publish).
 *  Second call only when `syncPhaseOtherDeviceIds` is non-empty. Throws when a call fails. */
export async function runSyncPhaseCheck(self, firstCall: ScheduleConflict[] | null,
  check: typeof checkScheduleConflicts): Promise<ScheduleConflict[]>;
export type SyncPhaseMismatch = { /* name, placements, both sides, which parts to show */ };
/** `ownZoneSeconds` null = unknown (loading, failed, video/image). */
export function syncPhaseMismatches(self, ownZoneSeconds: readonly number[] | null,
  rows: readonly ScheduleConflict[]): SyncPhaseMismatch[];
export function syncPhaseLines(mismatches: readonly SyncPhaseMismatch[]): string[];
export function syncSplitNeutralLine(programName: string, groupNames: readonly string[]): string;
```

**Algorithm of `syncPhaseMismatches`** (ADR rules; the only part not fixed by the signature):

1. Any row missing `zones`, `device_ids`, `timezone` or `recurrence` → `[]`.
2. Groups = synchronized Groups with ≥ 1 member in `reachedChannels(self)`. Members = Channels with a Player.
3. Own lengths: drop `≤ 0`, round; none left, or more than one distinct value, or input null →
   `own = null` (no length compare).
4. Per row (sorted by `name`), per Group: `selfM` = reached members, `otherM` = members whose
   Player is in `device_ids`, `shared` = both. `equal = !would_suppress && !would_be_suppressed`.
   - `shared` non-empty and `equal && !blocks && !self.isLayout` → merge: skip this Group for the row.
   - self keeps a shared member when `would_suppress || (equal && (blocks || self.isLayout))`;
     loses it when `would_be_suppressed`.
   - Both still play ≥ 1 member → placement `{ groupName, names of the members the row plays on }`.
5. No placement → skip row. Other lengths: `zones[].loop_duration_ms / 1000`, drop `≤ 0`, round.
   Lengths compared when both sides have values; `sameLength` = all one value.
6. Mismatch when: lengths compared and not `sameLength`; or timezones differ; or `dailyStart`
   (`slice(0,5)`) differs, unless `sameLength` and `|Δ minutes| × 60000 % (own × 1000) === 0`;
   or either draft is Continuous.

- [ ] **Step 1: Write `sync-phase.check.mts`** (`node:assert/strict`, fixtures built inline like
  `split-sync-groups.check.mts`). Fixture: Group "SRC Main Pylon" (synchronized) with จอ1, จอ2, จอ3
  (players d1–d3); self = จอ3 only, Every day 08:00, Asia/Bangkok, 30 s. Assertions:
  1. A = 45 s, 08:00, on d1,d2 → one line, exactly
     `Program นี้ยาว 30 วิ แต่ จอ1, จอ2 ในกลุ่มซิงค์ SRC Main Pylon เล่น Promo A ยาว 45 วิ ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ`
  2. self 60 s 09:00 vs A 60 s 08:00 → `[]` (whole loops); self 45 s 09:00 vs A 45 s 08:00 →
     line contains `เริ่ม 09:00` … `ที่เริ่ม 08:00` (3600 % 45000 ≠ 0).
  3. Timezones differ, same 08:00 and length → `เริ่ม 08:00 (Asia/Bangkok)` … `ที่เริ่ม 08:00 (Asia/Tokyo)`.
  4. A Continuous → `ที่ตั้งเวลาแบบ Continuous`; self Continuous → starts `Program นี้ตั้งเวลาแบบ Continuous แต่`.
  5. Lose: A on d1,d2,d3 with `would_be_suppressed: true` → self loses จอ3, plays nothing → `[]`.
     Keep: same A with `would_suppress: true` → self keeps จอ3, line names จอ1, จอ2.
     Whole-Group pick: self `groupIds: [G]`, B (45 s) on d3 with `would_be_suppressed: true` →
     line names จอ3 only.
  6. Layout at equal priority: `blocks: true`, shared d3 → self keeps จอ3, A still named on จอ1, จอ2.
  7. Merge skipped: both flat, equal, `blocks: false`, A on d2,d3, self on d3 → `[]`.
  8. 0 s Zones dropped: A zones `[45000, 0]` vs own `[45, 0]` → `[]`.
  9. Unknown own length (`null`) with A 45 s at 08:00 → `[]`; at 09:30 → start-only line, no `ยาว`.
  10. Own Zones unequal `[30, 20]` → no length compare (same as 9).
  11. Five mismatching rows → `syncPhaseLines` returns 3 lines + `และอีก 2 Program`.
  12. Row without `zones` → `[]`.
  13. `runSyncPhaseCheck` with a fake `check`: second call gets `["d1","d2"]`; a rejecting second
      call rejects; no synchronized Group → fake never called.
  14. `syncSplitNeutralLine("Promo A", ["SRC Main Pylon"])` equals the editor copy.

- [ ] **Step 2: Run `node src/features/media-workspace/publications/sync-phase.check.mts`** → fails (module missing).
- [ ] **Step 3: Implement** the interfaces above; switch `unequalZoneText` to `formatZoneSeconds`.
- [ ] **Step 4: Run** the new check and `split-sync-groups.check.mts` → both print OK / exit 0.

### Task 2: Wizard

**Files:** `hooks/usePublishDraft.ts`, `components/CreatePublicationPage.tsx` (pass 1 prop to two
steps), `components/ScheduleStep.tsx`, `components/ReviewStep.tsx`, `components/ReviewChecklist.tsx`;
rename `components/edit/useLayoutZoneDurations.ts` → `useProgramZoneDurations.ts` (Playlists too).

- [ ] `useProgramZoneDurations(content): ZoneDuration[] | null` — drop the composition-only guard;
  update its two callers (`edit/PublishChangesDialog.tsx`, `edit/ChangeTargetModal.tsx`).
- [ ] `usePublishDraft`: add `syncPhase: SyncPhaseRows` state. In the existing first-call `.then`,
  after `setConflicts(res)`, set `checking` and chain `runSyncPhaseCheck(self, res,
  checkScheduleConflicts)` → `done` / `failed`, guarded by the same `cancelled` flag. First-call
  failure and the reset branch set `idle`. `self` from: `publicationId`, `channels`,
  `{channelIds, groupIds}`, the parsed `payload`, `basicInfo.priorityId`,
  `basicInfo.publicationType === "composition"`. Return `syncPhase`.
- [ ] `ScheduleStep` gets `syncPhase`; own lengths via `useProgramZoneDurations` over a
  `ProgramContent` built from the store (`publicationType`, `playlistId`, `compositionId`). Under
  the conflict line: count line when mismatches > 0, failure line when `failed`.
- [ ] `ReviewStep` gets `syncPhase`; own lengths = its preview through `compositionZoneDurations`
  for both kinds (keep `layoutZones` for `SplitSyncGroupNotice` as is). `ReviewChecklist` gets
  `syncPhaseLines: string[] | "failed"` and renders each as `Warning` under the conflict rows.

### Task 3: Edit page Publish Changes

**Files:** `components/edit/PublishChangesDialog.tsx`, `components/PublicationEditPage.tsx` (3 props),
create `components/SyncPhaseNotice.tsx`.

- [ ] `SyncPhaseNotice({ state: SyncPhaseRows, zoneSeconds })`: `failed` → failure line; `done` →
  lines in one warning box; else nothing.
- [ ] Dialog gets `publicationId`, `schedule`, `priority`. In its effect, after the first call
  resolves and `schedule` is set, chain `runSyncPhaseCheck(self, list, checkScheduleConflicts)`.
  Render `SyncPhaseNotice` after the conflict list.

### Task 4: Re-publish + editor neutral line

**Files:** create `components/RepublishSyncPhase.tsx` and `publish-changes/AffectedSyncSplitNotice.tsx`;
`PublicationDetailPage.tsx` (+1 line), `publish-changes/PublishChangesDialog.tsx` (+1 line).

- [ ] `RepublishSyncPhase({ detail })`, rendered under the confirm buttons while
  `republishConfirming`: once on mount, `fetchChannels()` + own lengths via
  `loadProgramStage(detailToEditState(detail).content)` (failure → null), then
  `runSyncPhaseCheck(self, null, checkScheduleConflicts)`. Channel load or call failure → failure
  line. No schedule → nothing. Render via `SyncPhaseNotice`.
- [ ] `AffectedSyncSplitNotice({ programs })`, only when `onConfirm` is set: once on mount,
  `fetchChannels()` + `fetchPublication(id)` per program; for each, `splitSyncGroups(channels,
  selectionFromTargets(detail.publication_targets ?? []))` → `syncSplitNeutralLine`. Any failure →
  nothing.

### Task 5: Checks

- [ ] Every `*.check.mts` under `src/features/media-workspace/publications/` → exit 0.
- [ ] `npx tsc --noEmit` (after `rm -rf .next/dev/types`) and `npx eslint` on touched files → clean.

### Task 6: Browser on develop

Done by the main session (Sonnet subagent). Needs a fixture: a synchronized Group with 3 Channels
with Players, Promo A (45 s Playlist, Every day 08:00) on members 1–2. Walk Acceptance check 4.
