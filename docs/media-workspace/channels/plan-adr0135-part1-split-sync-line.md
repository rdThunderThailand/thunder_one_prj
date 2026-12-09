# ADR 0135 Part 1: split-sync line and unequal-Zone warning — Implementation Plan

> **For agentic workers:** execute task by task in the order given. Steps use checkbox (`- [ ]`) syntax.
> Stop and report on any design fork or R0 step (merge, push, `db push`, delete). Never commit or push.

| Phase | Status | Not tested / blocked | Next |
|---|---|---|---|
| 1. Logic + check | ✅ | Zone lengths compared in whole seconds (matches the text) | |
| 2. Notice component + 4 call sites | ✅ | | |
| 3. Checks (check script, tsc, lint) | ✅ 2026-12-08 | | |
| 4. Browser on develop (zz-b2 fixture) | ✅ 2026-12-08 | Wizard W1–W6 and Edit E1–E4 pass. Edit ran on a Scheduled Playlist Program with the Layout staged, unsaved; a Program published as a Layout was not tried (same `content` prop) | Owner review of PR #532, then delete zz-b2 (R0) |

**Goal:** Replace the A-lite split-sync warning box with one neutral line naming the left-out
screens, and add one warning for a Layout whose Zones differ in length on a synchronized Group.

**Spec:** `docs/adr/0135-a-split-synchronized-group-stays-in-phase-on-a-shared-daily-start.md`,
Decision 3 and Acceptance check 1. ClickUp `14ynqxzn61y`. ThunderOne only: no Core, no Player, no
migration.

## Global constraints

- UI follows `AGENTS.md` (thunderone-ui, media profile): tokens only, no raw palette classes, no hex,
  no new `dark:`. Neutral line: `text-muted-foreground`. Warning: the existing
  `rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning`.
- Advisory only: nothing here disables Publish.
- Pure logic lives in `split-sync-groups.ts` (imports with `.ts` extensions, runnable by `node`).
- Exact copy (Thai, as written):
  - split line, one per split Group: `อยู่ในกลุ่มซิงค์ ${groupName} · ไม่รวม ${missing.join(", ")}`
  - unequal-Zone warning:
    `Zone ใน Layout นี้ยาวไม่เท่ากัน (${zones}) บนจอในกลุ่มซิงค์ ${groupNames.join(", ")} ทุก Zone จะวนตามความยาวของ Zone เดียว บาง Zone จะเล่นไม่จบ`
    where `${zones}` is each Zone with seconds > 0 as `${name} ${length}` joined by ` · `, in Zone
    order; `${length}` is `${Math.round(s)} วิ` under 60 s, else `formatDuration(s)` from
    `src/features/media-workspace/playlists/duration.ts`.

## Review focus

1. A whole-Group pick of a synchronized Group with unequal Zones must warn (the old box never did).
2. An inactive member still counts as missing (pass the full Channel list, as today).
3. A Zone with no media (0 s) is ignored: `[30, 0]` does not warn.
4. A Channel only in an independent Group, or a playlist Program, never warns.
5. Edit page: opening the page must not fetch the Layout preview; only the Change Target modal or the
   Publish Changes dialog, when opened, may fetch it (as `ProgramPreviewButton` loads on click).

---

### Task 1: Logic in `split-sync-groups.ts`

**Files:** modify `src/features/media-workspace/publications/split-sync-groups.ts` and
`split-sync-groups.check.mts`.

**Interfaces (produces):**
- `splitSyncGroupText(split: SplitSyncGroup): string` — new copy above.
- delete `SPLIT_SYNC_OBLIGATIONS` (and every import of it).
- `type UnequalZoneWarning = { groupNames: string[]; zones: ZoneDuration[] }`
- `unequalZoneSyncWarning(channels: readonly ChannelListItem[], selection: TargetSelection, zones: readonly ZoneDuration[] | null | undefined): UnequalZoneWarning | null`
  — `zones` filtered to seconds > 0; null when fewer than 2 remain or all equal; else the sorted,
  distinct names of the synchronized Groups of `reachedChannels(channels, selection)`; null when
  there are none. `ZoneDuration` comes from `./content-info.ts`.
- `unequalZoneText(w: UnequalZoneWarning): string` — copy above.

- [ ] Update the check. Keep every existing `splitSyncGroups` assertion. Replace line 48 with
  `assert.equal(splitSyncGroupText(first[0]), "อยู่ในกลุ่มซิงค์ S · ไม่รวม Mid")`; drop the
  `SPLIT_SYNC_OBLIGATIONS` assertion. Add, with `z = (name, seconds) => ({ id: name, name, seconds })`:
  - `unequalZoneSyncWarning(channels, { channelIds: ["c1"], groupIds: [] }, [z("main", 30), z("side", 20)])`
    deep-equals `{ groupNames: ["S"], zones: [main 30, side 20] }` (split pick; c1 is also in independent I)
  - same zones with `{ channelIds: [], groupIds: ["S"] }` → `groupNames: ["S"]` (whole Group warns)
  - `[z("main", 30), z("side", 30)]` → `null`; `[z("main", 30), z("side", 0)]` → `null`; `null` zones → `null`
  - `{ channelIds: ["c6"], groupIds: [] }` with unequal zones → `null` (independent only)
  - `{ channelIds: ["c1", "c4"], groupIds: [] }` → `groupNames: ["S", "T"]`
  - `unequalZoneText(...)` for main 30 / side 20 on S equals
    `"Zone ใน Layout นี้ยาวไม่เท่ากัน (main 30 วิ · side 20 วิ) บนจอในกลุ่มซิงค์ S ทุก Zone จะวนตามความยาวของ Zone เดียว บาง Zone จะเล่นไม่จบ"`
  - a 90 s Zone renders as `formatDuration(90)` (`"00:01:30"`)
- [ ] Run `node src/features/media-workspace/publications/split-sync-groups.check.mts` → fails.
- [ ] Implement the three exports.
- [ ] Run it again → prints `split-sync-groups ok`.

### Task 2: `SplitSyncGroupNotice` and its four call sites

**Files:** `components/SplitSyncGroupNotice.tsx`, `components/WhereToPlayPanel.tsx`,
`components/ProgramStep.tsx`, `components/ReviewStep.tsx`, `components/edit/ChangeTargetModal.tsx`,
`components/edit/ProgramSummaryCards.tsx`, `components/edit/PublishChangesDialog.tsx`,
`components/PublicationEditPage.tsx`, `components/edit/ProgramPreviewButton.tsx` (all under
`src/features/media-workspace/publications/`).

**Interfaces:**
- `SplitSyncGroupNotice({ channels, selection, zones }: { channels; selection; zones?: readonly ZoneDuration[] | null })`
  renders nothing when there is no split and no warning. Otherwise one wrapper with `role="status"`:
  the split lines as `<p className="text-sm text-muted-foreground">`, then the warning box (style in
  Global constraints) when `unequalZoneSyncWarning` is non-null. Update its doc comment to cite
  ADR 0135 Decision 3.
- `loadProgramStage(content: ProgramContent): Promise<{ preview: StagePreview; assets: MediaAsset[] }>`
  — exported from `components/edit/ProgramPreviewButton.tsx` (or a sibling file in `edit/`), made of
  today's `loadPreview` plus the asset fetch in `show`. `ProgramPreviewButton` uses it.
- `useLayoutZoneDurations(content: ProgramContent): ZoneDuration[] | null` — in `edit/`; for a
  `composition` content only, calls `loadProgramStage` once on mount and returns
  `compositionZoneDurations(preview, assetsById)`; null while loading, on error, or for playlists.
  setState only in `.then()` (repo ESLint rule).

- [ ] Notice component as above.
- [ ] Review: pass `zones={layoutZones}` (already computed at `ReviewStep.tsx:76`).
- [ ] Step 3: in `ProgramStep`, call `usePublicationStagePreview(assets, true, contentRevision)` and,
  when `branch === "composition"` and `preview` is set, compute zones the way `ReviewStep.tsx:76`
  does; pass them to `WhereToPlayPanel` as a new optional `zones` prop, which passes them to the
  notice. Comment it `// shortcut: a third preview fetch in step 3, lift one preview into ProgramStep if it is slow`.
- [ ] Edit page: thread `content` (`state.content`) to `ChangeTargetModal` (through `TargetCard` in
  `ProgramSummaryCards.tsx`) and to `PublishChangesDialog`; each calls `useLayoutZoneDurations(content)`
  and passes `zones` to its notice. Both mount fresh when opened, so the fetch happens on open only.

### Task 3: Checks

- [ ] `node src/features/media-workspace/publications/split-sync-groups.check.mts` → `split-sync-groups ok`
- [ ] `node src/design-system/design-system.check.mts` → passes
- [ ] `rm -rf .next/dev/types && npx tsc --noEmit` → no errors
- [ ] `npx eslint src/features/media-workspace/publications` → no errors
- [ ] `grep -rn SPLIT_SYNC_OBLIGATIONS src` → nothing

### Task 4: Browser on develop (main session dispatches it; not for the implementer)

Fixture on develop (tenant Thunder Enterprise Master): synchronized Groups `zz-b2-landscape`
(ch1, ch2) and `zz-b2-portrait` (ch3); Layouts `zz-b2-layout-L` / `-P` (Zones 30 s and 20 s) and
`-L30` / `-P30` (equal). Expected: ADR 0135 Acceptance check 1.
