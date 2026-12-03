# Handoff

> Generated: 2026-12-03 (Asia/Bangkok)
> Project: thunder_one_prj (ThunderOne FE) + ../Thunder_Core (backend, Supabase)
> Session summary: analysed Channel Group sync vs independent and chose an interim "A-lite" rule for ClickUp card 14ynqxzkrdd (Time Sync across Players with different Layouts and media files). Nothing has been implemented yet.

## Goal

Let an operator sync screens that play **different content**, for example screens 1–2 playing a landscape Playlist and screen 3 a portrait render of the same campaign, **without a data-model change**. A-lite works like this:

- **Core:** stop refusing a Program that covers only part of a synchronized Channel Group, and return a warning instead.
- **FE:** show that warning before publish.
- **ADR:** record the rule as interim.

The operator then creates one Program per screen profile:
- Program "Landscape" targets **Channels** 1 and 2 directly, not the Group.
- Program "Portrait" targets **Channel** 3.

Both must have the same start time, priority and loop length. The players are already phase-locked because they sit in a synchronized Group (`sync_enabled` comes from membership). Card: https://app.clickup.com/t/3803720/14ynqxzkrdd (urgent, Sprint 2, assignees Piyapat + Natchapon, creator benyapa).

## Current State

**Decided in conversation:**
- The user chose A-lite as the fast path, and accepted that screen 3 may switch later than screens 1–2 and then catch up in phase.
- **This is a business-rule change, so it needs PO approval before shipping.** Get a yes/no before applying anything to develop.

**Verified facts (read in Core `origin/develop`):**
- `media_job_poll` (latest in `supabase/migrations/20261201100000_sync_barrier_skips_offline_players.sql`) behaves as follows:
  - `sync_enabled` = EXISTS a `channel_group_members` row for the device's reserved Channel with `playback_mode = 'synchronized'`.
  - `loop_anchor_at` = `starts_at` of the Schedule of the first slot, or today's `recurrence.daily_start` in `schedules.timezone`.
  - Only the top priority tier is merged into one timeline.
- The guard to relax lives in the baseline at `supabase/migrations/20261026235959_baseline_from_prod.sql:9038`, which raises `'Invalid input: synchronized group target is incomplete — %'`. **A later migration may redefine `media_publication_activate`**, so find the latest definition first.
- Per ADR 0074 §5, this guard and the "device target in a sync group" refusal apply only to a Program's **first** activation (no `publication_snapshots` row yet). Republish already gets a warning; a channel-level `direct_target_conflicts` field was still returned "until M2". Check whether it still exists after M2.
- The barrier (Core ADR 0017 + amendment 1) is per `(Job, synchronized Group)`. With two Programs there are two Jobs, so each side barriers on its own. A Player whose `activate_at` is already in the past switches when ready and joins in phase.

**Not built:** no branch, no migration, no FE change and no ADR amendment exist yet.

## Files in Play

| File | Why It Matters |
|------|---------------|
| `../Thunder_Core/supabase/migrations/20261026235959_baseline_from_prod.sql` (~l.9038) | Baseline `media_publication_activate` with the incomplete-group refusal |
| `../Thunder_Core/supabase/migrations/20261201100000_sync_barrier_skips_offline_players.sql` | Latest `media_job_poll`: sync_enabled, anchor and barrier logic. Read only, do not change |
| `../Thunder_Core/docs/adr/0017-synchronized-group-activation-barrier.md` | Barrier contract; amendment 1 skips offline Players |
| `docs/adr/0074-channel-one-player-and-channel-group.md` §5–6 | Origin of the guard and grandfathering; amend §5 here |
| `docs/adr/0093-synchronized-playback-ignores-shuffle-and-resume.md` | Under sync, shuffle is forced to sequential and resume to first. Mention it in the FE warning |
| `docs/adr/0126-one-table-turns-core-refusals-into-user-text.md` | FE maps Core refusal text through one table; the old refusal row may need to go |
| `src/features/media-workspace/publications/components/ProgramStep.tsx` | Create wizard step 3, where targets (Channels) are picked |
| `src/features/media-workspace/publications/components/ReviewStep.tsx`, `ReviewChecklist.tsx`, `ProblemTargetsNotice.tsx` | Where the pre-publish warning should appear |
| `src/features/media-workspace/publications/target-picker.ts` (`reachedChannels`) | Resolves targets to Channels; use it to detect partial sync-Group coverage |
| `docs/media-workspace/channels/channel-group-sync-vs-independent.html` | Untracked diagram of today's guards from this session (reference only) |

## What Has Been Tried (and Why It Was Rejected)

### Option B: Time Sync toggle per Player (Aurora style), no Group
- **Why rejected:** the barrier needs a member set to wait on. A per-Player flag gives no "with whom". It would also reverse ADR 0074, which makes the Group the only sync boundary.

### Option C: one Program with a main content plus per-Channel overrides, loop mismatch needs confirmation
- **Why deferred (not rejected):** it keeps every guarantee (one Job, one barrier, one schedule) but changes the Program and snapshot data model and redesigns wizard step 3, Review, Program detail and Publish Changes. The user judged it too big without PO approval. **It remains the long-term proposal to put to the PO.**

### Full A: separate Programs plus every replacement guard (pairing check, cross-Job barrier)
- **Why cut down to A-lite:**
  - The first Program activated is always incomplete, so the guard can only ever warn.
  - A cross-Job barrier is a large Core change.
  - A-lite takes only the policy part.

## Current Best Theory

A-lite is about one Core function and one FE warning. It is reversible because it adds no schema: re-tightening later only affects first activations, and aired Programs are already grandfathered by their snapshot.

**What A-lite gives up: every sync guarantee moves to operator discipline.**
- Both Programs need an **identical start date-time** or `daily_start`. "Start now" on each gives different anchors and a permanent offset.
- Both Programs need the **same priority**.
- Loop length must be equal. **No server check** exists in v1; a 60 s vs 58 s loop drifts 2 s per loop.
- Any other Program aimed at one member of the Group now breaks sync silently.
- Cancelling one side leaves the other airing.

**Player-side risks, which apply to A and C alike and should be asked before building:**
1. How accurately can a Player start mid-video at the computed phase (seek)?
2. When a file's real length differs from `duration_seconds`, does the Player cut at the server duration or play the file length? If it plays the file length, screens drift every loop whatever the server does.

## Next Steps

1. **Ask the user** for the PO's answer on A-lite and whether the Player-team questions above were sent. Do not apply anything to develop without the PO's yes.
2. In `../Thunder_Core`, check the branch first (it was on `feat/aurora-selection-copies`), then branch from `origin/develop`, following `docs/agents/git-workflow.md` and the Core repo's own conventions.
3. Find the latest `media_publication_activate`:
   `git grep -n "synchronized group target is incomplete" origin/develop -- supabase/migrations ':!supabase/migrations/_archive'`
   Then read the whole function: the resolved-Channel expansion, the sync-Group completeness check, the first-activation snapshot test, and how warnings are returned (`direct_target_conflicts` or group warnings).
4. Write a new migration (`supabase migration new ...`) that turns **only** the incomplete-sync-Group refusal into a warning in the function's existing warning shape.
   - **Keep the "device target whose Channel is in a synchronized Group" refusal.**
   - Keep the ADR 0099 active-Channel refusal.
   - If the signature is unchanged, use `CREATE OR REPLACE`. If it changes, `DROP FUNCTION IF EXISTS <old signature>` first and re-apply the original GRANT/REVOKE, because DROP+CREATE re-grants EXECUTE to PUBLIC.
5. Write the ADR amendment:
   - add "Amendment (interim A-lite)" to `docs/adr/0074-channel-one-player-and-channel-group.md` §5, stating the operator obligations above and that option C is the long-term path;
   - add a pointer note in Core `docs/adr/0017-…`, since the barrier now runs per Program for a split Group.
6. FE, in `thunder_one_prj` on a branch named like `fix/CU-14ynqxzkrdd-<slug>` (ADR 0118/0133):
   - In the Review step, warn when the resolved Channels include some but not all members of a synchronized Group, using `reachedChannels` plus Group membership data. The text must name the Group, the missing Channels, and the three obligations (same start time, same priority, same loop length).
   - Remove or adjust the refusal-table row for the old message.
   - Add a `.check.mts` for the detection logic.
7. Apply to the **develop** DB with `supabase db push` only, never MCP `apply_migration`. **This is R0: get the user's approval first.** Then dump `prosrc` and compare it with the file.
8. Verify on develop through the real HTTP/UI path, not by calling the RPC directly:
   - two Programs with the same start and the same loop length on Channels 1–2 and 3 of a sync Group; both activate with a warning and no refusal;
   - ideally test with real portrait and landscape Players to confirm they stay in phase over several loops.
   Ask the user before any browser verification (CLAUDE.md §3) and offer a Sonnet subagent.
9. Write `.docs/SESSIONLOG-a-lite-sync-group-<date>.md`. Commit or push only when told. A PR stays Draft if verification is incomplete, and ask whether the PR is in Thai or English.

## Key Constraints

- **Reply to the user in Thai.** Code, commits, ADRs and specs are in English. No AI or Claude mention or `Co-Authored-By` in commits.
- **Every `.env` points at a real DB.** Core `.env` is the develop branch project. Migrations are applied via `supabase db push`, and each apply is R0 (stop and ask with the exact change). Prod is not part of this task.
- The deployed FE calls the deployed Core (`thundercoredev.vercel.app` = develop). A local Core change is not visible in the UI until deployed or until `CORE_API_URL` points at a local Core.
- Tenant isolation lives inside RPCs, not RLS.
- **Scope is A-lite only.**
  - No content-variant or override model, and no loop-length server guard in v1. Mention them as follow-ups, do not build them.
  - Do not relax the device-target refusal or the ADR 0099 active-Channel rule.
- Option C (main content plus per-Channel overrides, confirm on unequal loops in a sync Group) is the agreed long-term proposal for the PO. Do not discard it.

## Memory Pointers

- Searches worth re-running: `synchronized group target is incomplete`, `ADR 0017 barrier offline amendment`, `14ynqxzkrdd`.
- Auto-memory files relevant: `adr0017-amend1-offline-barrier.md`, `create-function-grants-public.md`, `thunder-core-env-points-at-production.md`, `automode-blocks-supabase-mcp-writes.md`.
