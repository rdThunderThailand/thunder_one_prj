# ADR 0136 amendment: Change Target shows each Channel's Group — Implementation Plan

> **For agentic workers:** execute task by task in the order given. Steps use checkbox (`- [ ]`) syntax.
> Stop and report on any design fork or R0 step (merge, push, `db push`, delete). Never commit or push.

| Phase | Status | Not tested / blocked | Next |
|---|---|---|---|
| 1. Store-free click hook | ✅ | | |
| 2. Shared `GroupPickList` (wizard unchanged) | ✅ | Wizard re-check in the browser pass | |
| 3. Change Target Channels tab | ✅ | Filters held by the modal so they survive a tab switch | |
| 4. Modal shell, Groups tab, Selected panel | ✅ | Panel × on a Channel drops only that direct pick | |
| 5. Checks (check scripts, tsc, lint) | ✅ | | |
| 6. Browser on develop | ✅ | Found: Publish Changes says "Will remove" for Channels a promote folds into a Group | |
| 7. "Will remove" skips Channels a Group still reaches (amendment point 5) | ✅ | | Commit, Draft PR into `dev` |

**Goal:** Program Edit → Change Target (`ChangeTargetModal`) follows ADR 0136 decisions 1–7 inside its own
frame, as the ADR 0136 amendment "Change target" decides.

**Spec:** `docs/adr/0136-where-to-play-shows-each-channels-group-in-two-tabs.md` (Decision 1–7 and the
amendment at the end). ClickUp `14ynqxzn6d4`. Owner-approved mock (owner-only):
https://claude.ai/artifact/Np9jg2uMeKqrd7EYArrWiW. ThunderOne only: no Core, no migration, no stored-data
change.

## Global constraints

- UI follows `AGENTS.md` (thunderone-ui skill, media profile): tokens only, no raw palette classes, no hex,
  no new `dark:`; icons from `src/components/ui/icons.tsx`; Badge/Tag from `src/components/ui/`.
- One element per line in JSX (`AGENTS.md`). Files ≤ 300 lines. No `any`.
- Do not touch `store/usePublicationDraftStore.ts`.
- The wizard (Create → step 3) must behave exactly as today after tasks 1–2 (ADR 0136, PR #533).
- Copy is the wizard's, word for word. Reuse, don't retype: `GroupModeTag`, `PickBox`
  (`components/GroupPickParts.tsx`), `SplitSyncGroupNotice`, `group-picks.ts`.
- Pure logic lives in `group-picks.ts` / `target-picker.ts` / `channels-logic.ts`; components only wire it.

## Facts (don't re-derive)

- `group-picks.ts` is store-free and takes `ChannelListItem[]` + `TargetSelection`. Pass it the **full**
  channel list (`allChannels` in the modal): Group members include Channels that are not targetable;
  `tickChannel` already skips those.
- `ChangeTargetModal` keeps its selection in local `useState`; `targetsFromSelection` names Groups from the
  fetched `groups` list, so the modal needs no `groupNamesById`.
- Only active Groups are pickable (`groups.filter((g) => g.status === "active")`).
- The wizard's tab badge markup is in `components/WhereToPlayPanel.tsx` (tabs array + `TabsTrigger`).
- The wizard's row tag label: `synchronized` → `` `${name} · Sync` ``, else `name`
  (`components/ChannelCard.tsx`).
- `filterByGroup` in `channels-logic.ts`: `""` = all, `"none"` = no Group, else a Group id.

### Task 1: Store-free click hook

**Files:** Modify `src/features/media-workspace/publications/hooks/useGroupPicks.ts`

**Interfaces:**
- Produces: `useGroupPickClicks(channels: readonly ChannelListItem[], groups: readonly ChannelGroup[],
  selection: TargetSelection, apply: (selection: TargetSelection, names: Record<string, string>) => void,
  onStatus: (status: string | null) => void)` returning `{ pickableGroupIds, onTickChannel, onTickGroup,
  onFillGroup, onClearGroup }` — the same object `useGroupPicks` returns today.
- `useGroupPicks(channels, groups, onStatus)` keeps its signature and becomes the store adapter: it reads
  `channelIds` / `groupIds` / `groupNamesById` and calls `useGroupPickClicks` with an `apply` that writes
  the store exactly as today. `onClearGroup` goes through `apply` too.

- [ ] Move the click bodies and status copy into `useGroupPickClicks`; `useGroupPicks` only adapts.
- [ ] `node src/features/media-workspace/publications/group-picks.check.mts` → `group-picks ok`.

### Task 2: Shared `GroupPickList`

**Files:** Create `src/features/media-workspace/publications/components/GroupPickList.tsx`;
Modify `components/GroupsStep.tsx`

**Interfaces:**
- Produces: `GroupPickList({ channels, groups, groupsError, selection, onTickGroup, onTickChannel, notice })`
  with `channels: readonly ChannelListItem[]`, `groups: readonly ChannelGroup[] | null`,
  `groupsError: string | null`, `selection: TargetSelection`, `onTickGroup(groupId: string)`,
  `onTickChannel(channelId: string)`, `notice?: ReactNode` (rendered right after the hint line).
- It holds what `GroupsStep` renders today from the search box down: search, hint, the loading / error /
  empty / no-match lines, the Group rows (three-state checkbox, expand, line under the name, `n/N`, member
  rows, split line) and `MemberRow`. Search and open state stay local to it.
- `GroupsStep` keeps its props and becomes: store selection + `useGroupPicks` + `<GroupPickList … notice=
  {status line + SplitSyncGroupNotice showSplits={false}} />`.

- [ ] Move, don't rewrite: the JSX, classes, titles and copy stay identical.
- [ ] `node …/split-sync-groups.check.mts` and `node …/target-picker.check.mts` still pass.

### Task 3: Change Target Channels tab

**Files:** Create `src/features/media-workspace/publications/components/edit/ChangeTargetChannels.tsx`;
Modify `channels-logic.ts`, `target-picker.ts`, `target-picker.check.mts`

**Interfaces:**
- `filterByGroup` becomes generic: `<T extends { groups?: readonly { id: string }[] }>(channels: readonly T[],
  groupFilter: string) => T[]`, same behaviour. The wizard's call keeps compiling.
- New in `target-picker.ts`: `groupFacetOptions(channels: readonly ChannelListItem[], groups: readonly
  { id: string; name: string }[]): { key: string; label: string; count: number }[]` — one option per given
  Group (count = how many of `channels` list it, 0 allowed), then `{ key: "none", label: "Not in a group",
  count }`. Called with the targetable channels and the active Groups.
- `ChangeTargetChannels` props: `{ channels (targetable), allChannels, groups (active, or null while
  loading), selection, zones, status, picks }` where `picks` is `useGroupPickClicks`' return.
- Renders, in the left column: four `TargetFacet`s — **Group** first (`allLabel` "All Groups"), then Type,
  Location, Status as today. Right of it: search (as today), `Channels (n)`, the status line (`role="status"`,
  as in `GroupsStep`), `SplitSyncGroupNotice` with `channels={allChannels}`, `selection`, `zones`,
  `onPickWholeGroup={picks.onFillGroup}`, `pickableGroupIds={picks.pickableGroupIds}`, then the rows.
- A row: a `button role="checkbox"` with `PickBox` (ticked = reached: `reachedChannels`), titles
  `เอาจอนี้ออก` / `เลือกจอนี้`, or, when reached through a whole-Group pick, the "ผ่านกลุ่ม" label with
  title `` `เลือกมาจากทั้งกลุ่ม ${name} · เอาติ๊กออก = แยกจอนี้ออกจากกลุ่ม` `` (as `ChannelCard`); name,
  location · type line, one `GroupModeTag` per Group (wizard label), status dot. Click →
  `picks.onTickChannel(id)`. `hover:bg-muted` as today.

- [ ] Tests in `target-picker.check.mts`: `groupFacetOptions` counts a Channel in two Groups once per Group,
  lists a Group with 0, and ends with `none`; `filterByGroup` on `ChannelListItem`s for `""`, `"none"`, an id.
- [ ] `node …/target-picker.check.mts` → `target-picker ok`; `node …/channels-logic.check.mts` passes.

### Task 4: Modal shell, Groups tab, Selected panel

**Files:** Modify `components/edit/ChangeTargetModal.tsx`, `components/edit/SelectedTargetPanel.tsx`

- [ ] Modal state: `selection` (as today), `status: string | null`, `picks = useGroupPickClicks(allChannels,
  activeGroups, selection, (next) => setSelection(next), setStatus)`. Group search state moves into
  `GroupPickList`.
- [ ] Tabs: `Channels` and `Channel Groups` with the wizard's count badges and `title`s
  (`เลือกแบบรายจอ ${n} จอ` / `เลือกแบบทั้งกลุ่ม ${n} กลุ่ม`, hidden at 0). No Locations tab.
- [ ] Channels tab = `ChangeTargetChannels`. Groups tab = `GroupPickList` with `allChannels`, active Groups,
  `notice` = status line + `SplitSyncGroupNotice showSplits={false}` (zones only).
- [ ] Remove the notice under the grid (it now lives in the tabs).
- [ ] `SelectedTargetPanel`: a Group row reads `` `ทั้งกลุ่ม ${name} · ${n} channels` `` with
  n = `groupMemberIds(allChannels, id).length` (pass the counts in; the panel stays dumb). Remove on a
  Group → `picks.onClearGroup`; on a Channel → `picks.onTickChannel`; Clear all → empty selection and
  `status` null.
- [ ] Apply, Cancel, Target Summary, device pass-through unchanged.

### Task 5: Checks

- [ ] Every `*.check.mts` under `publications/` passes; `node src/design-system/design-system.check.mts`.
- [ ] `pnpm exec tsc --noEmit` exit 0 (run `rm -rf .next/dev/types` first); `pnpm exec eslint` on the
  touched files exit 0; every touched file ≤ 300 lines.

## Review focus

1. A Group with members that are not targetable: promote must still need only the targetable ones
   (`tickChannel` handles it — the modal must pass `allChannels`, not the targetable list).
2. A Program saved with channel picks covering a whole Group opens unchanged (no promote on open).
3. Device targets survive Apply.
4. A tombstoned channel target (not in the list) still shows in the Selected panel and can be removed.
5. The wizard's step 3 is unchanged after tasks 1–2.
