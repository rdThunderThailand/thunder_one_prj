# Group Tombstone — Implementation Plan (ADR 0132)

> **For agentic workers:** one `sonnet` subagent per part (Core, FE). The main session reads `git diff`
> before reporting. Steps use `- [ ]`. **Never commit, push, or apply a migration** (dry-run only).
> Stop and report on a design fork, a fact below that turns out wrong, or anything irreversible.

**Goal:** an operator can delete a Channel Group that only Ended or Cancelled Programs used. The Group
leaves every live screen, its Channels are released, its name can be reused, and finished Programs still
show it as `<name> (deleted)`.

**Spec:** [ADR 0132](../../adr/0132-deleting-a-group-with-only-finished-programs-tombstones-it.md). Read
it whole before starting. Pattern to copy: ADR 0122 phase 2 and
[plan-channel-tombstone.md](plan-channel-tombstone.md).

**Two parts, independent, can run in parallel:**

- **Core** — worktree `/Users/arty/Desktop/Thunder/project/Thunder_Core-group-tombstone`, branch
  `feat/group-tombstone` from `origin/develop`. One migration plus one SQL test.
- **FE** — worktree `/Users/arty/Desktop/Thunder/project/thunder_one_prj-group-tombstone`, branch
  `feat/group-tombstone` from `origin/dev`. Every new Core field is optional, so the FE works against
  today's Core too.

## Confirmed facts — do not re-derive

Read on 2026-11-30 (develop `ftfmokgphewzyxzwjitv`, prod `sfiefevtxalqjizdkcsw`, both read-only).

- `media_core.channel_groups`: `id, tenant_id, name, description, playback_mode, status (active|disabled),
  created_at, updated_at`. Constraints `channel_groups_tenant_id_name_key UNIQUE (tenant_id, name)` and
  `channel_groups_id_playback_mode_key UNIQUE (id, playback_mode)`. No `deleted_at`.
- `publication_targets.group_id → channel_groups(id) ON DELETE RESTRICT`. `channel_group_members` has a
  composite FK `(group_id, playback_mode) → channel_groups ON UPDATE CASCADE ON DELETE CASCADE`.
- `media_channel_groups_delete(p_tenant_id, p_group_id, p_actor_id)`: refuses with
  `Already in use: remove this group from these publications first: <names>` when any
  `publication_targets` row names the Group (any status), otherwise `DELETE`s it and returns
  `{id, deleted: true}`. Grants: `service_role` only.
- `media_core.publication_effective_status(p_status, p_starts_at, p_ends_at, p_at DEFAULT now())` returns
  `p_status` when not `active`, else `scheduled` / `ended` / `active`. Dates come from
  `media_core.schedules s ON s.publication_id = p.id` (LEFT JOIN). Nothing writes `expired`.
- `media_publication_delete` deletes Drafts only. `media_publication_update_published` refuses an ended
  Program. So a finished Program's targets never change.
- `media_publication_upsert` checks a Group target with `PERFORM 1 FROM media_core.channel_groups WHERE id
  = v_group_id AND tenant_id = p_tenant_id` and raises `not found: channel group % not found for this
  tenant`.
- `media_publication_duplicate(p_tenant_id, p_source_publication_id, p_created_by)` copies every
  `publication_targets` row with one `INSERT … SELECT` and returns
  `{publication_id, playlist_id, composition_id}`.
- `media_channel_set_groups` raises `not found: channel group not found: <ids>` for unknown ids.
- `media_channel_groups_create` catches `unique_violation` without naming the constraint;
  `media_channel_groups_update` reaches its `ELSE` branch. No repo uses `ON CONFLICT` on `channel_groups`.
- Playback Proof rows carry no Group column; its Group scope reads **current** `channel_group_members`.
- Core routes pass RPC results through unchanged: `src/app/api/core/v1/media/channel-groups/[id]/route.ts`
  (DELETE) and `src/app/api/core/v1/media/publications/[id]/duplicate/route.ts`.
- **`CREATE FUNCTION` grants EXECUTE to PUBLIC.** A new function needs
  `REVOKE ALL … FROM PUBLIC, anon, authenticated`. `CREATE OR REPLACE` on an existing signature keeps its
  ACL. If a signature must change, `DROP FUNCTION IF EXISTS <old signature>` first, then re-apply the
  original REVOKE/GRANT. Nothing in this plan should change a signature.
- **Source of truth for a function body is develop**, not the migration files:
  `SELECT pg_get_functiondef('public.<name>'::regproc)` with `psql "$DEVELOP_DB_URL"` (load
  `set -a; . ./.env.local; set +a` in the Core worktree). Start every `CREATE OR REPLACE` from that body.
- Dry-run: `scripts/db-dry-run.sh <migration> <test>` runs everything in one transaction that always
  rolls back (`docs/database/migration-workflow.md`). Tests follow
  `supabase/tests/channel_tombstone_test.sql`: `pg_temp` helpers, one `DO` block, ends with
  `RAISE EXCEPTION '<NAME>_RESULT: PASS|FAIL …'`.

## Part 1 — Core

Files: `supabase/migrations/<UTC yyyymmddHHMMSS>_group_tombstone.sql` (`date -u +%Y%m%d%H%M%S`),
`supabase/tests/group_tombstone_test.sql`, plus any Core API doc that lists these two routes' responses
(search `docs/` for `channel-groups` and `duplicate`; update it if one exists).

- [ ] **C1 Schema** (ADR rule 4).
  - `ALTER TABLE media_core.channel_groups ADD COLUMN deleted_at timestamptz;` with a `COMMENT` citing
    ADR 0132.
  - `ALTER TABLE … DROP CONSTRAINT channel_groups_tenant_id_name_key;`
    `CREATE UNIQUE INDEX channel_groups_tenant_id_name_live_key ON media_core.channel_groups (tenant_id,
    name) WHERE deleted_at IS NULL;`
- [ ] **C2 Helpers** (rules 1 and 5). Both `SET search_path = ''`, both `REVOKE ALL … FROM PUBLIC, anon,
  authenticated`.
  - `media_core.channel_group_lock(p_tenant_id uuid, p_group_id uuid) RETURNS media_core.channel_groups`:
    `SELECT * … WHERE id = p_group_id AND tenant_id = p_tenant_id AND deleted_at IS NULL FOR UPDATE`;
    not found → `RAISE EXCEPTION 'not found: channel group not found'`.
  - `media_core.group_blocking_publication_rows(p_tenant_id uuid, p_group_id uuid) RETURNS TABLE (id uuid,
    name text)`, `STABLE`: `DISTINCT` Programs of the tenant with a `publication_targets` row
    `target_type = 'group' AND group_id = p_group_id`, LEFT JOIN `schedules`, where
    `p.status = 'draft' OR publication_effective_status(p.status, s.starts_at, s.ends_at) IN ('active',
    'scheduled')`.
- [ ] **C3 `media_channel_groups_delete`** (rule 2). Lock through `channel_group_lock`. Blockers from the
  helper → raise the **existing** message unchanged (`string_agg(name, ', ' ORDER BY name, id)`). Then:
  no `publication_targets` row names the Group → `DELETE`, return `{id, deleted: true, mode: 'removed'}`;
  otherwise `UPDATE … SET deleted_at = now(), updated_at = now()`, `DELETE FROM
  media_core.channel_group_members WHERE group_id = p_group_id`, return `{id, deleted: true, mode:
  'tombstoned'}`.
- [ ] **C4 Writers refuse a Tombstone** (rule 5). Replace each one's own Group read with
  `channel_group_lock`: `media_channel_groups_update`, `media_channel_groups_set_members`,
  `media_channel_set_groups` (each Group it adds, `ORDER BY id`; it loses the ids in its message —
  accepted by the ADR). Keep everything else in those bodies as it is.
- [ ] **C5 `media_publication_upsert`** (rule 5): the Group target check becomes
  `… AND deleted_at IS NULL FOR SHARE`; same error text.
- [ ] **C6 `media_publication_duplicate`** (rule 6).
  - First statement: lock the source's Groups —
    `PERFORM 1 FROM media_core.channel_groups g JOIN media_core.publication_targets pt ON pt.group_id = g.id
    WHERE pt.publication_id = <source> AND pt.target_type = 'group' ORDER BY g.id FOR SHARE OF g;`
    (`FOR SHARE` is not allowed on the nullable side of an outer join, so it must be its own statement.)
  - Later statements see the committed `deleted_at` (READ COMMITTED takes a new snapshot per statement).
    Build `dropped_groups` = `[{id, name}]` of the source's Group targets with `deleted_at IS NOT NULL`,
    ordered by name, id (`'[]'::jsonb` when none).
  - The target copy skips those rows. Add `'dropped_groups'` to the returned object; keep the other keys.
- [ ] **C7 Readers** (rule 7). Re-list both kinds from develop:
  `SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname IN
  ('public','media_core') AND p.prosrc ILIKE '%channel_groups%' ORDER BY 1;` and the same for
  `publication_targets`/`group_id`. Fill the verdict table below for **every** function. Expected changes:
  - `media_core.channel_group_rows`: filter `deleted_at IS NULL` (this hides the Tombstone from
    `media_channel_groups_list` / `_get`; `_get` of a Tombstone becomes `not found`).
  - `media_publication_get`: each Group target gains `deleted` (`g.deleted_at IS NOT NULL`); name kept.
  - `media_core.playback_proof_check_args`: a `p_group_id` that is a Tombstone → `not found` (use the
    message it already raises for an unknown Group).
  - Anything else: "unchanged because …" with one of the ADR's valid reasons.
- [ ] **C8 Test** `supabase/tests/group_tombstone_test.sql` (result tag `GROUP_TOMBSTONE_RESULT`). Make
  every row inside the test; reuse a develop tenant + campaign as `channel_tombstone_test.sql` does.
  Cases:
  1. Group no Program named → delete returns `mode = removed`, row gone.
  2. Group named only by a Cancelled Program → `tombstoned`, `deleted_at` set, row kept, members gone.
  3. Group named only by an `active` Program whose schedule `ends_at` is past → `tombstoned`.
  4. Named by a Draft → refused, message names the Draft.
  5. Named by an active-now Program, and by one whose `starts_at` is future → refused.
  6. After (2): `media_channel_groups_update`, `_set_members`, `media_channel_set_groups`, `_get`, a second
     `_delete` → each `not found`; `media_channel_groups_list` omits it.
  7. `media_publication_upsert` of a Draft targeting the Tombstone → `not found`.
  8. `media_publication_duplicate` of the Program in (2), which also targets a live Channel → copy has the
     Channel target, no Group target; `dropped_groups` = that Group.
  9. Create a Group with the Tombstone's name → ok; create a second one with that same live name → the
     existing duplicate-name error.
  10. `media_publication_get` of the Program in (2) → Group target `deleted = true`, name kept.
  11. `playback_proof_check_args` with the Tombstone id → `not found`.

  The duplicate-vs-delete race (rule 6) cannot be shown in one transaction; say so in the test header.
- [ ] **C9 Run** in the Core worktree and paste the output lines into the report:
  - `scripts/migration-guards.sh` on the new migration (see the script for usage).
  - `scripts/db-dry-run.sh supabase/migrations/<new>.sql supabase/tests/group_tombstone_test.sql` → PASS.
  - Every existing test that calls a function you changed: `git grep -l` the function names under
    `supabase/tests/`, then dry-run the new migration followed by each such test on its own. Report each
    result; a FAIL that also fails without the migration is pre-existing — say so, do not fix it.

### Reader verdicts (C7, filled by the Core worker)

| Function | Verdict |
|---|---|
| `media_core.channel_group_rows` | changed: `deleted_at IS NULL`. Hides a Tombstone from `_list` / `_get`, and from the results of create / update / set_members. |
| `public.media_channel_groups_get / _list` | unchanged code (read through `channel_group_rows`): a Tombstone is `not found` / omitted. Tested. |
| `public.media_channel_groups_delete` | changed (C3). |
| `public.media_channel_groups_update` | changed (C4): `channel_group_lock`. |
| `public.media_channel_groups_set_members` | changed (C4): `channel_group_lock`. |
| `public.media_channel_set_groups` | changed (C4): locks each Group in id order via `channel_group_lock`; loses the ids in its message. |
| `public.media_channel_groups_create` | unchanged because it only inserts and catches `unique_violation` without naming the constraint; the partial index still raises it. Tested. |
| `public.media_publication_upsert` | changed (C5): `deleted_at IS NULL FOR SHARE`, same error text. |
| `public.media_publication_duplicate` | changed (C6): locks the source's Groups first, skips Tombstones, returns `dropped_groups`. |
| `public.media_publication_get` | changed: each Group target gains `deleted`; `drift_check.groups` skips Tombstones (only finished Programs name one, its empty member set would read as "every member removed", and nothing can be republished). The FE shows drift whenever stored `status = 'active'`, which includes clock-ended Programs. |
| `media_core.playback_proof_check_args` | changed: a Tombstone `p_group_id` is `not found: channel group not found for this tenant`. |
| `media_core.playback_proof_rows` | unchanged because it only reads the Group's current members and a Tombstone has none; `check_args` refuses the id first. |
| `public.media_playback_proof_list / _export` | unchanged because they pass the Group id to `playback_proof_check_args` (changed) and `playback_proof_rows`. |
| `media_core.channel_rows / public.media_channel_get` | unchanged because the Group join goes through `channel_group_members`, and a Tombstone has no members. |
| `media_core.publication_group_warnings` | unchanged because a Group is only considered when it has members (`EXISTS … channel_group_members`); a Tombstone has none. |
| `public.media_calendar_get, public.media_now_next_get` | unchanged because the `p_group_id` filter resolves current members; a Tombstone has none, so the result is empty (not `not found`). No page can pick a Tombstone (the list hides it). Flagged in the report. |
| `public.media_channel_deactivate / _delete` | unchanged because they list Groups through `channel_group_members`; a Tombstone has no members. |
| `public.media_publication_activate` | unchanged because only a Draft activates and no Draft names a Tombstone (rules 1, 5, 6); the snapshot insert joins `channel_groups` for those Draft targets. |
| `public.media_publications_list` | unchanged because its `group_id` filter reads ids from `publication_targets`, and it resolves history where a Tombstone must still match. |
| `media_core.publication_channel_ids` | unchanged because it expands Groups through `channel_group_members` (none for a Tombstone). |
| `media_core.channel_blocking_publication_rows` | unchanged because it joins `channel_group_members` (none for a Tombstone) and the snapshot tables, which are history. |
| `media_core.channel_has_history, media_core.now_next_candidates, public.media_job_poll` | unchanged because they read only `publication_snapshot_group_members` or `channel_group_members`, not `channel_groups`; snapshots are history. |

## Part 2 — FE

Checks: `node src/features/media-workspace/in-use/in-use-links.check.mts`, `npx tsc --noEmit`,
`npx eslint <changed files>`, `node src/design-system/design-system.check.mts`. Follow `AGENTS.md`
(tokens only, JSX one element per line) and read nearby code before writing.

- [ ] **F1 Blocker links** (rule 9) — `src/features/media-workspace/in-use/in-use-links.ts`.
  - `IN_USE_LEAD.groupDelete` →
    `"ลบ Group นี้ไม่ได้ เพราะยังมี Program ด้านล่างใช้อยู่ — End Program ที่ Active หรือ Scheduled และเอา Group ออกจาก Draft หรือลบ Draft ก่อน"` (the list's
    End action calls `cancelPublication`, which also ends a Scheduled Program).
  - `groupDeleteLinks` keeps only rows with `status === "draft"` or `effective_status` `"active"` /
    `"scheduled"` (check the real field values in the publications list type and its Core payload; stop
    and report if the list has no `effective_status`). Drop the `(Cancelled)` / `(Ended)` suffixes: those
    rows no longer appear.
  - Update `in-use-links.check.mts` to match.
- [ ] **F2 Delete toast** (rule 9).
  - `deleteChannelGroup` (`channel-groups/services/channel-groups-api.ts`) returns
    `{ mode?: "removed" | "tombstoned" }` from the response data.
  - `ChannelGroupInspector.tsx` `confirmDelete`: after success,
    `toast.success(mode === "tombstoned" ? "ลบ Group แล้ว — Program เก่าที่เคยใช้ Group นี้ยังแสดงชื่อไว้" : "ลบ Group แล้ว")`
    (import `toast` from `sonner` as other Media files do).
- [ ] **F3 Program detail label** (rule 8) — `PublicationDetailPage.tsx:524` passes
  `target.target_type === "channel" && target.deleted`; let Group targets through too (Channel and Group
  only; Device targets have no `deleted`). Rename `deletedChannelLabel` → `deletedTargetLabel` in
  `channels/channel-logic.ts` and its callers only if the name would now mislead; update its doc comment
  to cite ADR 0132 rule 8.
- [ ] **F4 Duplicate notice** (rule 6).
  - `duplicatePublication` return type gains `dropped_groups?: { id: string; name: string }[]`.
  - Both callers (`PublicationsListPage.tsx` ~176, `PublicationEditPage.tsx` ~127): when the list is
    non-empty, before `router.push`, `toast.warning("Group " + names.join(", ") + " ถูกลบแล้ว จึงไม่ได้ copy ไปด้วย — เลือกปลายทางใหม่ใน Program นี้")`.
    Build the text once in a small exported function next to `duplicatePublication`; do not duplicate it.
- [ ] **F5 Run** the checks above and paste their output.

## Done means

- Core: dry-run PASS for the new test, related tests reported, verdict table filled.
- FE: checks pass.
- Not done here, owner decides later: GitHub issue + branch rename (`<type>/<issue#>-<slug>`), commit,
  PR, `db push` to develop and prod (R0), browser verification on develop (asked before running).
