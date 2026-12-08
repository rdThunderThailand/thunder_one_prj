# 0136 — Where to Play shows each Channel's Group, in two tabs

Status: accepted (2026-12-08, owner decisions on a clickable prototype and review of #530; ClickUp
`14ynqxzn5yu`, a subtask of the ADR 0135 card `14ynqxzmc74`)
**Workspace:** media
**Relates to:** ADR 0074 §5 amendment 1 and §6 (Group intent), ADR 0135 Part 1 (the split line).
No Core or data change.

## Context

Step 3 of the Create Publication wizard picks targets in Where to Play (`WhereToPlayPanel`): a
disabled Screens tab, a Channels tab (`ChannelsStep`) and a Channel Groups tab (`GroupsStep`). The
Channels tab lists Channels without their Groups; the Channel Groups tab ticks whole Groups only. To
play a Program on part of a synchronized Group (A-lite), the operator picks members in the Channels
tab without seeing that they form a Group; the A-lite notice is the only clue.

The draft keeps what the operator picked, as typed (ADR 0074 §6): `channelIds` (channel intent)
and `groupIds` (group intent). They behave differently:

- A whole-Group pick freezes the Group's members at activation and gives a synchronized Group the
  start barrier, so its screens switch together.
- Channel picks get no barrier (ADR 0074 §5 amendment 1): each member switches on its own poll, up
  to about a minute apart, and then falls into phase.

Ticking every member of a Group one by one today saves channel picks, so the operator loses the
barrier while meaning "the whole Group".

On 2026-12-08 the owner tried a prototype with one list and Channels under their Groups, chose to
keep the two tabs instead, and removed the Screens tab.

## Decision

1. **Tabs.** Where to Play has two tabs, Channels and Channel Groups; the disabled Screens tab is
   removed. Each tab shows how many picks it holds: channel picks on Channels, whole-Group picks on
   Channel Groups.
2. **Channels tab.**
   - Each row shows its Groups as tags before its Player summary: "<Group> · Sync" for a
     synchronized Group, "<Group>" for an independent one.
   - A filter beside the search: All groups, each active Group, Not in a group.
   - A Channel reached through a whole-Group pick shows ticked, with "ผ่านกลุ่ม".
   - Whole-Group picks keep their chips above the list, worded "ทั้งกลุ่ม <name> · N channels ×".
   - The ADR 0135 Part 1 line sits above the list, with a "เลือกครบกลุ่ม" action that turns the
     split into a whole-Group pick.
3. **Channel Groups tab.**
   - A hint: "ติ๊กกลุ่ม = ทุกจอในกลุ่ม · กด ▾ เพื่อเลือกบางจอ".
   - Each Group expands (▾) to its members, each with a checkbox.
   - The Group checkbox has three states: whole Group, some members, none. The line under the name
     says which: "ทั้งกลุ่ม N จอ · เริ่มเล่นพร้อมกัน" (synchronized) or "ทั้งกลุ่ม N จอ"
     (independent), "เลือกบางจอ (x จาก N)", or "N channels".
   - The Part 1 line sits under a split synchronized Group.
4. **Promote.** When the operator ticks the last missing member of a Group, the member picks become
   one whole-Group pick, and a status line says so ("เลือกครบทุกจอ → นับเป็นทั้งกลุ่ม …"). This
   holds for independent Groups too, so one checkbox has one rule. Every member counts, including
   one the Channels list hides (as `splitSyncGroups` counts them); the Group checkbox stays the way
   to pick such a Group.
5. **Demote.** Unticking one member of a whole-Group pick replaces it with channel picks of the
   other members, in either tab. The Part 1 line shows the result; ticking the member again
   promotes it back.
6. **Only on a click.** Promote and demote run only when the operator ticks in the picker. A draft
   or Publication loaded with channel picks that cover a whole Group shows as it was saved.
7. **Hover.** Rows, Group headers, tabs and buttons follow the design system's hover states. There
   is no Tooltip component, so tooltips use `title`, as the Screens tab did. They cover the Group
   mode tags, "ผ่านกลุ่ม", the Group checkbox, the expand button, "เลือกครบกลุ่ม", the chip's ×
   and the tab counts.
8. **Scope.** The create wizard's step 3 only. Change target (`ChangeTargetModal`) follows in its
   own change. Search stays a name substring match (`filterBySearch`). Members and tags come from
   `channels[].groups`, which the panel already loads.

## Rejected alternatives

- **One list, Channels under their Groups, no tabs** (first prototype, 2026-12-08). The owner kept
  the two tabs.
- **Keep member picks as channel picks when every member is ticked.** It plays on the same screens
  without the barrier, and the operator cannot tell the two apart.
- **Ask before demoting.** The Part 1 line already shows the result, and ticking back undoes it.
- **Promote synchronized Groups only.** That puts two rules behind one checkbox. Promoting
  independent Groups too has a cost: such a Group, picked member by member, also gives the Program
  to Channels added to it later, on the next republish (ADR 0074 §6 drift). That matches "the whole
  Group".

## Consequences

- No Core, migration or stored-data change. The store keeps `channelIds` and `groupIds`, and what
  gets saved depends on the operator's last click (decisions 4–6).
- Channel rows in the Channels tab are taller, because of the tags; long Group names truncate.
- Once this ships, the ADR 0135 Part 1 line moves from below the tabs to inside them. Part 1 ships
  first, in today's spot.
- Change target keeps the old picker until its own change.

## Acceptance check (develop)

1. There is no Screens tab. Tab counts follow the picks.
2. Channels tab: Group tags, the Group filter, "ผ่านกลุ่ม" on Channels reached through a whole-Group
   pick, the "ทั้งกลุ่ม" chips, and the Part 1 line with "เลือกครบกลุ่ม".
3. Channel Groups tab: expand, three-state checkbox, the line under each Group, the Part 1 line.
4. Promote and demote in both tabs. Review shows the matching targets, and after Save draft the
   draft's `publication_targets` rows hold `target_type = 'group'` or `'channel'` as decided.
5. A draft saved with channel picks covering a whole Group reopens unchanged.
6. Hover states and tooltips are present.

## Amendment — Change target (2026-12-08, ClickUp `14ynqxzn6d4`)

Decision 8 left `ChangeTargetModal` (Program Edit → Change Target) on the old picker. The owner
decided, on a before/after mock, how it takes decisions 1–7:

1. **Keep the modal's own frame.** The Type / Location / Status filters, the Selected Target panel and
   the Target Summary stay. The rules (promote, demote, "ผ่านกลุ่ม", the Part 1 line with
   "เลือกครบกลุ่ม", the three-state Group checkbox with ▾ members) and their copy are the wizard's.
   The Selected Target panel stands in for the chips: a whole-Group row reads
   "ทั้งกลุ่ม X · N channels".
2. **The Group filter is a fourth filter group**, beside Type / Location / Status: All Groups, each
   active Group, Not in a group, each with its count. It is not the wizard's drop-down, because this
   modal already filters in that column.
3. **Two tabs**, Channels and Channel Groups, with the wizard's counts and their tooltips. The disabled
   Locations tab goes; the Location filter covers it.
4. Device targets still pass through untouched, and a Program's saved targets open as saved: no
   promote on load.
5. **Publish Changes lists only Targets the Program stops reaching.** A saved Channel that a promote
   folds into a Group is still reached through that Group, so "Will remove" leaves it out. If the
   Channel list fails to load, the dialog lists it anyway: over-reporting beats hiding a removal.

Rejected: putting the wizard's `ChannelsStep` / `GroupsStep` into the modal as they are. They read the
draft store, so they would need decoupling first, and the modal would lose its filters and the
Selected Target panel.

Acceptance: the six checks above, run in Change Target; after Publish Changes the Program's
`publication_targets` hold `target_type = 'group'` for a Group ticked whole.
