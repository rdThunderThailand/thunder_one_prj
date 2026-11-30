# 0132 — Deleting a Group that only finished Programs used tombstones it

Status: accepted (2026-11-30, owner decisions in a grilling session on a Group that could not be deleted
because an Ended Program had used it; scrutiny round 1 applied the same day, and the owner chose that
Duplicate names the Groups it leaves out).
**Workspace:** media
**Amends:** ADR 0074 §5 ("Deleting a Group … blocked while any Publication row still references it") and
ADR 0130 (the Channel Group delete row and its lead line).
**Follows:** ADR 0122 phase 2 (Channel Tombstone): same shape, fewer moving parts.

## Context

`media_channel_groups_delete` refuses while **any** `publication_targets` row names the Group, and the
FK `publication_targets.group_id → channel_groups(id) ON DELETE RESTRICT` backs it. ADR 0074 §5 told the
operator to remove the Group from every such Program first. That only works for a Draft:

- A Program that has ended keeps stored `status = 'active'`. Nothing writes `expired`. Ended is computed
  by `media_core.publication_effective_status` from the schedule.
- Ended and Cancelled Programs cannot be edited, and `media_publication_delete` deletes Drafts only.

So once a Group has aired, nobody can ever delete it. ADR 0130 only labels the problem: the refusal says
"(Program ที่ Ended แล้วจะยังนับอยู่)" and links to Programs the operator cannot change.

Measured read-only on 2026-11-30 (Groups by what Delete does today vs. under this ADR):

| DB | Groups | No Program at all | Only Ended/Cancelled Programs (stuck) | A Draft, Active or Scheduled Program |
|---|---|---|---|---|
| main (prod) | 9 | 4 | 3 | 2 |
| develop | 2 | 0 | 1 | 1 |

Other facts that shape the decision:

- `channel_groups.status` is `active | disabled`. `disabled` only hides the Group from the picker. No
  Group writer and no Publish check tests it.
- `channel_groups` has `UNIQUE (tenant_id, name)`.
- `media_publication_duplicate` copies every target row, Group targets included.
- `publication_snapshot_group_members` keeps who was in the Group when a Program aired, with no FK to
  the Group. History does not need the live member rows.

## Decision

1. **What still blocks Delete.** A Program blocks when its stored `status = 'draft'`, or its effective
   status is `active` or `scheduled` (the same `publication_effective_status` test that
   `channel_blocking_publication_rows` uses, ADR 0122 rule 1; that helper does not count Drafts and also
   follows snapshots, this one does neither). Ended and Cancelled Programs no longer block.
   - A Draft blocks because the operator can fix it: remove the Group from the Draft or delete the
     Draft. The refusal already links to it (ADR 0130).
   - One helper, `media_core.group_blocking_publication_rows(p_tenant_id, p_group_id)`, returns
     `(id, name)` for the blockers. Delete and the refusal text both use it.
2. **Delete has one button, and Core chooses what it does** (as ADR 0122 rule 11).
   - No `publication_targets` row names the Group: hard delete, exactly as today.
   - Only non-blocking Programs name it: the Group becomes a **Tombstone** in one transaction. Core sets
     `deleted_at = now()` and deletes its `channel_group_members` rows. The Group row stays, so
     `publication_targets` and the FK still resolve it, and Program detail keeps the name.
   - The result names the mode: `{id, deleted: true, mode: 'removed' | 'tombstoned'}`.
   - There is no undo.
3. **Members are released.** A Tombstone has no members. Its Channels can then be deactivated or deleted
   (ADR 0122 rule 2) and can join another synchronized Group (`channel_group_members_one_sync`). The
   snapshot tables keep who aired.
4. **Schema.**
   - Add `channel_groups.deleted_at timestamptz` only. Do not add a status CHECK: Group writers never test
     `status`, so a CHECK would guard nothing.
   - Replace `UNIQUE (tenant_id, name)` with a partial unique index on `(tenant_id, name) WHERE deleted_at
     IS NULL`. A deleted Group's name can be reused.
   - Checked on develop 2026-11-30: `media_channel_groups_create` catches `unique_violation` without
     naming the constraint, `media_channel_groups_update` reaches its `ELSE` branch, and no repo uses
     `ON CONFLICT` on `channel_groups`. Both keep their duplicate-name error after the swap.
5. **A Tombstone cannot be written to or targeted.** Each Group writer reads the Group through one lock
   helper, `media_core.channel_group_lock(p_tenant_id, p_group_id)`. It takes `FOR UPDATE`, and it refuses
   `deleted_at IS NOT NULL` with the existing `not found: channel group not found`. The writers are
   `media_channel_groups_update`, `media_channel_groups_set_members`, `media_channel_set_groups` (per
   Group it adds) and `media_channel_groups_delete`. `media_channel_set_groups` today appends the
   missing ids (`not found: channel group not found: <ids>`); it loses the ids and uses the helper's
   message, which the FE maps by prefix anyway.
   - `media_publication_upsert` reads a Group target with `FOR SHARE` and refuses a Tombstone with its
     existing `not found: channel group % not found for this tenant`. The lock closes the race with Delete
     in both orders: Delete holds `FOR UPDATE` while it checks for blockers and writes the Tombstone.
6. **No Draft ever names a Tombstone.**
   - Rule 1 refuses Delete while a Draft names the Group.
   - Rule 5 refuses a new Group target on a Tombstone.
   - `media_publication_duplicate` skips Group targets whose Group has `deleted_at` set, and says so: its
     result gains `dropped_groups: [{id, name}]` (empty when nothing was skipped). The FE's Duplicate
     success toast (ADR 0123 rule 1, it survives the navigation to the wizard) names them: "Group <names>
     ถูกลบแล้ว จึงไม่ได้ copy ไปด้วย — เลือกปลายทางใหม่ใน Program นี้". The copy opens in the wizard
     without those targets, and the operator picks again.
   - Duplicate reads each Group with `FOR SHARE OF g … WHERE g.deleted_at IS NULL`. Without the lock, a
     Duplicate whose `INSERT … SELECT` started before Delete committed still sees `deleted_at IS NULL`,
     and the FK's `KEY SHARE` passes once Delete commits because the row still exists. With it, the
     row is re-checked after the wait and the Tombstone is skipped.

   So `media_publication_activate` needs no new check.
7. **Readers change only where a Tombstone can reach them** (ADR 0122 rule 13 method).
   - **Scope:** every function that reads `media_core.channel_groups`, plus every function that passes on
     a Group id read from `publication_targets` or the snapshot tables.
   - **The 16 functions that read `channel_groups` directly on develop and prod, 2026-11-30:**
     `channel_group_rows`, `channel_rows`, `playback_proof_check_args`, `publication_group_warnings`,
     `media_calendar_get`, `media_channel_deactivate`, `media_channel_delete`,
     `media_channel_groups_create`, `media_channel_groups_delete`, `media_channel_groups_set_members`,
     `media_channel_groups_update`, `media_channel_set_groups`, `media_now_next_get`,
     `media_publication_activate`, `media_publication_get`, `media_publication_upsert`.
     `media_channel_get`, `media_channel_groups_get` and `media_channel_groups_list` read through
     `channel_group_rows` or `channel_rows`.
   - **Examples of the second kind:** `media_publication_duplicate`, `media_publications_list` (its
     `group_id` filter), `publication_channel_ids`, `playback_proof_rows`, `media_playback_proof_list`,
     `media_playback_proof_export`. The plan re-lists both kinds from the DB before writing the
     migration.
   - **Each gets a written verdict** in the plan: "changed" or "unchanged because …". Valid reasons: a
     Tombstone has no members; it is never named by a Draft, Active or Scheduled Program (rules 1 and 6);
     the function reads only ids or existence; it resolves history, where a Tombstone must still
     resolve.
   - **Live surfaces** (Group list, Group detail, pickers) filter `deleted_at IS NULL`. The **history
     reader** is `media_publication_get`: its Group targets return a `deleted` boolean.
   - **Playback Proof shows no Group name.** Its rows carry Channel, Device, Program, source and media,
     and its Group scope resolves the Group's **current** members, so a Tombstone would return 0 rows.
     `playback_proof_check_args` refuses a Tombstone with `not found`, and the page's existing 404
     handling covers a bookmarked `group_id`.
8. **History keeps the name.** Program detail shows `<name> (deleted)` with no link, as ADR 0122 rule 18
   does for Channels.
9. **The frontend follows the new rule** (amends ADR 0130).
   - `IN_USE_LEAD.groupDelete` drops "(Program ที่ Ended แล้วจะยังนับอยู่)" and names what to do:
     End the Active Program, wait for the Scheduled one or cancel it, and remove the Group from the
     Draft or delete the Draft.
   - `groupDeleteLinks` lists only blocking Programs (rule 1): it keeps rows whose `effective_status` is
     `draft`, `active` or `scheduled`, the same test as Core's helper. It does not use the
     `display_status: "not_ended"` read that ADR 0130 planned: that one follows recurrence-aware playback
     windows and can disagree with Core.
   - Delete gains a success toast (today `handleGroupDeleted` only drops the row). It follows `mode`:
     `tombstoned` says the Group was removed from the list and old Programs still show its name.
   - The confirm dialog keeps one text for both modes. Core decides at the click.
10. **Delivery order.**
    - One Core release: rules 1–7 and the Core parts of rule 8.
    - Then the FE: rules 8 and 9, and the Duplicate toast in rule 6.

    Core first is safe. An FE that does not know `mode` drops the row as it does today, and its blocker
    list over-counts until the FE ships. Develop first, prod by `supabase db push` with owner approval.

## Not chosen

- **Hard delete, and drop the Group targets of finished Programs.** Less code, but Program detail could
  no longer show which Group a finished Program targeted, and the Program list's `group_id` filter would
  lose it. `SET NULL` is not possible: `publication_targets_one_ref` requires `group_id` on a Group row.
- **Use `status = 'disabled'` as "deleted".** Disabled is reversible and still listed. Deleted is
  neither, and the operator asked for Delete.
- **Let a Draft not block, and refuse at Publish instead** (ADR 0122 rules 16–17 for Channels). It needs
  a Publish check, a new mapping in `publish-cause.ts` and a "deleted" state in the wizard. A Draft is
  editable, so blocking costs the operator one edit and needs none of that.
- **Duplicate drops a deleted Group silently.** No extra field, but a copy of a Program with other
  targets would publish to fewer screens with nothing to say so. ADR 0122 rule 17 holds that nothing
  removes a pick without telling the operator; the toast keeps that promise.
- **Duplicate keeps the deleted Group in the Draft, and Publish refuses it** (ADR 0122 rules 16–17). It
  breaks rule 6's guarantee and brings back the Publish check and wizard state rejected above.
- **Always tombstone, even an unused Group.** It keeps rows nobody can see, for no history.
- **Tell the operator in the confirm dialog which mode will happen.** That needs a read before the click.
  The toast after the click says it, which is enough for an action with the same visible result.

## Consequences

- The 3 stuck Groups on prod (1 on develop) can be deleted once Core ships. The 2 on prod with a live or
  Draft Program still refuse, now with links the operator can act on.
- Every new function that reads `channel_groups` must choose between live (filter `deleted_at IS NULL`)
  and history (return `deleted`).
- Playback Proof can no longer be scoped to a deleted Group. Proof for what it aired is reached by
  Program or by Channel instead.
- `channel_groups` rows are never removed once a Program has named them. With 9 Groups on prod this costs
  nothing.
