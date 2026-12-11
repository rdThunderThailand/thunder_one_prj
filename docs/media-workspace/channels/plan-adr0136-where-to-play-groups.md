# ADR 0136: Where to Play shows each Channel's Group, in two tabs — Implementation Plan

> **For agentic workers:** execute task by task in the order given. Steps use checkbox (`- [ ]`) syntax.
> Stop and report on any design fork or R0 step (merge, push, `db push`, delete). Never commit or push.

| Phase | Status | Not tested / blocked | Next |
|---|---|---|---|
| 1. `group-picks` logic + check | ✅ | | |
| 2. Panel, tabs, Channels tab | ✅ | | |
| 3. Channel Groups tab | ✅ | | |
| 4. Checks (check scripts, tsc, lint) | ✅ | | |
| 5. Browser on develop | ✅ | Change Target still uses the old picker (card n6d4) | Owner review of the Draft PR |

**Goal:** In step 3 of the Create wizard, show each Channel's Groups in the Channels tab, let the
Channel Groups tab pick some members of a Group, and turn "every member ticked" into one whole-Group
pick (and back), as ADR 0136 decides.

**Spec:** `docs/adr/0136-where-to-play-shows-each-channels-group-in-two-tabs.md` (Decision 1–8,
Acceptance check). ClickUp `14ynqxzn5yu`. Prototype the owner approved:
https://claude.ai/artifact/XVZoE954c8ejuR2PAn4fLN (owner-only). ThunderOne only: no Core, no
migration, no stored-data change.

## Global constraints

- UI follows `AGENTS.md` (thunderone-ui skill, media profile): tokens only, no raw palette classes, no
  hex, no new `dark:`; icons from `src/components/ui/icons.tsx`; Badge/Tag from `src/components/ui/`.
- One element per line in JSX (`AGENTS.md`). Files ≤ 300 lines. No `any`.
- Do **not** add code to `store/usePublicationDraftStore.ts` (already 313 lines). Use its existing
  `setChannelIds`, `setGroupIds`, `setGroupNamesById`. Whenever a Group id is added to `groupIds`, also
  put its name in `groupNamesById` (chips and saved targets read it).
- Promote and demote run **only on a click** in the picker (Decision 6). No effect, hook or loader
  rewrites a loaded selection.
- Copy below is exact. User-facing Thai stays Thai; English labels stay English.
- Members of a Group = every Channel in the full `channels` list whose `groups` holds the Group id,
  targetable or not (as `splitSyncGroups` counts them). The Channels tab list still hides
  non-targetable Channels (`toChannelItems`).

## Copy

| Where | Text |
|---|---|
| Tab label + count | `Channels` with `channelIds.length`; `Channel Groups` with `groupIds.length` (count hidden at 0) |
| Count `title` | `เลือกแบบรายจอ ${n} จอ` / `เลือกแบบทั้งกลุ่ม ${n} กลุ่ม` |
| Group tag on a Channel row | `${name} · Sync` (synchronized) / `${name}` (independent) |
| Mode `title` (tags, Groups-tab mode tag) | synchronized `กลุ่มซิงค์: จอในกลุ่มเล่นตรงจังหวะกัน`; independent `กลุ่มแยกเล่น: จอในกลุ่มเล่นของใครของมัน` |
| Groups-tab mode tag | `Synchronized` / `Independent` |
| Reached through a whole-Group pick | label `ผ่านกลุ่ม`; `title` `เลือกมาจากทั้งกลุ่ม ${name} · เอาติ๊กออก = แยกจอนี้ออกจากกลุ่ม` (also the row checkbox `title`) |
| Row checkbox `title` otherwise | ticked `เอาจอนี้ออก`; not ticked `เลือกจอนี้` |
| Group filter (beside search, `aria-label="Group"`) | `All groups`, each active Group by name, `Not in a group` |
| Whole-Group chip | `ทั้งกลุ่ม ${name} · ${n} channels` + ×; × `title` `เอากลุ่มนี้ออก`, `aria-label` `Remove ${name}` |
| Fill action after the split line | button `เลือกครบกลุ่ม`; `title` `เพิ่ม ${missing.join(", ")} แล้วนับเป็นทั้งกลุ่ม · จอจะเริ่มเล่นพร้อมกัน` |
| Groups-tab hint | `ติ๊กกลุ่ม = ทุกจอในกลุ่ม · กด ▾ เพื่อเลือกบางจอ` |
| Group checkbox `title` | whole `เอาออกทั้งกลุ่ม`; otherwise `เลือกทั้งกลุ่ม (ทุกจอ)`; `aria-checked` `true` / `mixed` / `false` |
| Expand button `title` | open `ซ่อนจอในกลุ่ม`; closed `ดูจอในกลุ่ม แล้วเลือกบางจอ`; `aria-expanded` |
| Line under a Group name | whole `ทั้งกลุ่ม ${N} จอ` + (synchronized ? ` · เริ่มเล่นพร้อมกัน` : ``); some `เลือกบางจอ (${x} จาก ${N})`; none `${N} channels` |
| Non-targetable member row (Groups tab) | checkbox disabled, `title` `เลือกจอนี้ไม่ได้ (Channel ไม่ได้ active)` |
| Status after a promote (`role="status"`) | `เลือกครบทุกจอ → นับเป็นทั้งกลุ่ม ${name}` + (synchronized ? ` จอจะเริ่มเล่นพร้อมกัน` : ``) |
| Status after `เลือกครบกลุ่ม` | `เลือกครบกลุ่ม ${name} แล้ว จอจะเริ่มเล่นพร้อมกัน` |

A status line shows until the next click in the picker.

## Review focus

- A Channel in two whole-Group picks: one untick must demote both, so the row really unticks.
- A Group with a non-targetable member: ticking every visible member must **not** promote; the Part 1
  line names the hidden member; the Group checkbox still picks it whole.
- Promote only into Groups the Channel Groups tab lists (status `active`); a disabled Group never
  becomes a pick.
- A draft saved with channel picks covering a whole Group reopens unchanged (no promote on load).
- After Save draft, `media_core.publication_targets` (or the draft's targets as the API returns them)
  hold `group` for a promoted Group and `channel` for a demoted one.

---

### Task 1: `group-picks` logic

**Files:**
- Create: `src/features/media-workspace/publications/group-picks.ts`
- Create: `src/features/media-workspace/publications/group-picks.check.mts`

**Interfaces (produces):**
```ts
export type GroupPickState = { state: "whole" | "some" | "none"; picked: number; total: number };
export function groupMemberIds(channels: readonly ChannelListItem[], groupId: string): string[];
export function viaGroupIds(channels: readonly ChannelListItem[], selection: TargetSelection, channelId: string): string[];
export function tickChannel(
  channels: readonly ChannelListItem[],
  selection: TargetSelection,
  channelId: string,
  pickableGroupIds: ReadonlySet<string>,
): { selection: TargetSelection; promoted: ChannelGroupSummary[] };
export function tickGroup(channels: readonly ChannelListItem[], selection: TargetSelection, groupId: string): TargetSelection;
export function groupPickState(channels: readonly ChannelListItem[], selection: TargetSelection, groupId: string): GroupPickState;
```

Rules (port of the prototype's `toggleChannel` / `toggleGroup`):
- `tickChannel`, in order:
  1. If whole-Group picks reach the Channel (`viaGroupIds` non-empty): **demote** every one of them —
     drop them from `groupIds`; `channelIds` = old `channelIds` without those Groups' members, plus
     those members except `channelId` (no duplicates). `promoted: []`.
  2. Else if `channelId` is in `channelIds`: remove it.
  3. Else add it, then **promote** each Group of that Channel (from `channel.groups`) whose id is in
     `pickableGroupIds`, not already whole, and whose every member is now reached (directly or through
     another whole pick): add it to `groupIds`, remove its members from `channelIds`, push it to
     `promoted`. Independent Groups promote too.
- `tickGroup`: whole → drop the Group and its members' channel picks; otherwise → add the Group and
  drop its members' channel picks. Other picks stay.
- `groupPickState`: `whole` if in `groupIds`; else `picked` = members reached; `some` if > 0, else
  `none`. `total` = all members.

- [ ] **Step 1: Write the check** with the fixture shape of `split-sync-groups.check.mts` (S sync
  c1–c3, T sync c4–c5, I independent c1+c6) plus one Group `H` (sync) with `h1` active and `h2`
  `lifecycle: "inactive"`. `pickable = new Set(["S","T","I","H"])`. Assert:
  - `[]` → tick c2, c3: `{channelIds:["c2","c3"], groupIds:[]}`, `promoted` empty.
  - then tick c1: `groupIds` contains `S`; `channelIds` has none of c1–c3; `promoted` ids `["S"]`.
    (c1 is also in I; I is not complete — c6 missing — so I is not promoted.)
  - `{groupIds:["S"]}` tick c2 → `{channelIds:["c1","c3"], groupIds:[]}` (order-insensitive compare).
  - `{channelIds:["c4"]}` tick c4 → `{channelIds:[], groupIds:[]}`.
  - pickable without `T`: `{channelIds:["c4"]}` tick c5 → no promote.
  - `{groupIds:["S","I"]}` tick c1 → both demoted: `groupIds` `[]`, `channelIds` ⊇ c2, c3, c6, no c1.
  - independent promote: `{channelIds:["c6"]}` tick c1 → `{channelIds:[], groupIds:["I"]}`,
    `promoted` ids `["I"]` (S reaches 1 of 3, no S promote).
  - H: tick h1 → no promote (h2 missing); `tickGroup(H)` → `groupIds` `["H"]`.
  - `tickGroup` whole S with `channelIds:["c2","c4"]` + `groupIds:["S"]` → `{channelIds:["c4"], groupIds:[]}`.
  - `groupPickState`: whole / `{some, picked:2, total:3}` / `{none, 0, 3}`; H with h1 picked → some 1 of 2.
- [ ] **Step 2:** run `node src/features/media-workspace/publications/group-picks.check.mts` → fails
  (no module).
- [ ] **Step 3:** implement `group-picks.ts` (reuse `reachedChannels` / `TargetSelection` from
  `target-picker.ts`).
- [ ] **Step 4:** run it → prints `group-picks ok`.

### Task 2: Panel, tabs and Channels tab

**Files:**
- Modify: `components/WhereToPlayPanel.tsx` — remove the Screens tab; tab counts + `title`; fetch the
  active Groups once here (move `fetchChannelGroups` + error handling out of `GroupsStep`) and pass
  `groups` to both tabs; pass `zones` and the full `channels` to both tabs; stop rendering
  `SplitSyncGroupNotice` below the tabs (each tab renders it now).
- Modify: `components/ChannelsStep.tsx` — Group filter beside the search (a native `<select>` styled
  like `PlaylistPickerModal`'s filters); chips worded per Copy; `SplitSyncGroupNotice` above the list
  with `onPickWholeGroup`; row clicks go through `tickChannel` (write `channelIds`, `groupIds`,
  `groupNamesById` back to the store); show the promote/fill status line.
- Modify: `components/ChannelCard.tsx` — Group tags before the Player summary, `ผ่านกลุ่ม`, checkbox
  `title`s, hover state. Long Group names truncate.
- Modify: `channels-logic.ts` (`toChannelItems` carries `groups`) and `mock-data.ts` (`ChannelItem`
  gets `groups?: ChannelGroupSummary[]`).
- Modify: `components/SplitSyncGroupNotice.tsx` — optional `onPickWholeGroup?: (groupId: string) => void`
  renders the `เลือกครบกลุ่ม` button after each split line; optional `showSplits?: boolean` (default
  `true`) so the Groups tab can render only the Zone warning. Review and the Edit page keep calling it
  unchanged.

A row is ticked when reached (directly or through a whole pick). Filter `Not in a group` = Channels
with no Groups; a Group id = Channels listing it.

- [ ] **Step 1:** implement. **Step 2:** `npx tsc --noEmit` clean for these files.

### Task 3: Channel Groups tab

**Files:**
- Modify: `components/GroupsStep.tsx` — props `groups`, `channels`, `zones`; hint line; each Group row:
  tri-state checkbox (`groupPickState` → `aria-checked`), name, mode tag, the line under the name, ▾
  expand listing every member (targetable ones with a checkbox through `tickChannel`, others disabled
  per Copy); under a split synchronized Group, its `splitSyncGroupText` line; the Zone warning via
  `<SplitSyncGroupNotice showSplits={false} … />` above the list; promote/fill status line; hover
  states. Group checkbox click → `tickGroup` (+ name into `groupNamesById`).

- [ ] **Step 1:** implement. **Step 2:** tsc clean.

### Task 4: Checks

- [ ] `node src/features/media-workspace/publications/group-picks.check.mts` → `group-picks ok`
- [ ] `node src/features/media-workspace/publications/split-sync-groups.check.mts` → `split-sync-groups ok`
- [ ] `node src/design-system/design-system.check.mts` → passes
- [ ] `rm -rf .next/dev/types && npx tsc --noEmit` → exit 0
- [ ] `npx eslint src/features/media-workspace/publications` → exit 0
- [ ] `wc -l` every touched file ≤ 300

### Task 5: Browser on develop (main session dispatches; not the implementer)

ADR 0136 Acceptance check 1–6 on a dev server from this branch, signed in by the owner. Needs a
synchronized Group with ≥ 3 active Channels and one independent Group on develop; create them as
`zz-c-*` test data if none fits (deleting them later is R0).
