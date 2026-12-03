# Handoff

> Generated: 2026-11-26 (Asia/Bangkok, ~17:15)
> Project: thunder_one_prj (ThunderOne frontend) + ../Thunder_Core (backend)
> Session summary: released ThunderOne v1.2.0 and Thunder_Core v0.30.0 (Media-only) to prod, seeded the staging DB, and cleaned up. Release work is DONE; this file lists what is left.

## Goal

No release is in flight. The next session picks up the follow-ups below, in the order the owner prefers. The next one waiting is the card "Core: test design ADR + fix stale tombstone test", or planning the next Core release (People + Help, which are blocked on a help-seed decision).

## Current State

**Done and verified (2026-11-26):**
- FE **v1.2.0 (#31)**: #490, #491 → #492 `dev→staging` → #493 `staging→main` (`351e98f5`), Vercel prod success, tag `v1.2.0`, GitHub Release, ClickUp "ออกใน v1.2.0" on `14ynqxzhd8n` and `14ynqxzhv7m`. No back-merge needed (trees identical). Staging check 12/12 and prod read-only smoke in `thunder_qa` 7/7 PASS.
- Core **v0.30.0 (#28)**, Media-only: Thunder_Core #444 (bump + ADR 0025 rule 6 exception), #445 (migrations), #446 (#431 route). Four migrations pushed to prod with `db push --include-all`: `20261122090652`, `20261122191715`, `20261125070000`, `20261125080525`. md5 + ACL of the 12 changed functions match develop. Prod returns `display_status`. Tag `v0.30.0` on `02baa3d`. #447 back-merge merged into develop (`4b4ecc7`).
- Core release worktrees `../Thunder_Core-v030-*` and their local branches were deleted. Remote branches were left alone.
- MEMORY.md compacted to ~19KB.

**Known open items (nothing is broken in prod):**
- `supabase/tests/channel_tombstone_guards_test.sql` case `S1.1 delete refuses history` (~lines 103-105) is stale since S3 (#430). Prod rehearsal output: `CHANNEL_TOMBSTONE_GUARDS_TEST_RESULT: FAIL … !FAIL S1.1 delete refuses history <null>`. It PASSes when `20261125080525_channel_tombstone.sql` is left out.
- Core CI `db-staging` fails with `password authentication failed for user "postgres" (SQLSTATE 28P01)` because the GitHub secret is wrong. The owner must fix it in GitHub settings.
- Unreleased on Core develop: `20261126041916_people_changes_offboarding_p4_p5.sql`, `20261126041917_help_seed_media_workspace_manual.sql`, `20261126082003_help_guide_media_details.sql`, plus Asset WS v2 code.
- Pre-existing: `src/app/api/auth/login/login.check.mts` fails on dev (`Unexpected runtime dependency: @/components/ui/TextField`).

## Files in Play

| File | Why It Matters |
|------|---------------|
| `docs/agents/versioning.md` | FE release steps `dev → staging → main`; promotion count; back-merge only after hotfix |
| `docs/agents/git-workflow.md` | Fixed in #490: staging now has its release role |
| `.docs/SESSIONLOG-release-v120-staging-2026-11-26.md` | Full log of this session (gitignored) |
| `.docs/release-note-v1.2.0.md` | Text of the v1.2.0 GitHub Release |
| `../Thunder_Core/docs/database/migration-workflow.md` | Core release / db push procedure (on develop; main lacks the scripts) |
| `../Thunder_Core/docs/adr/0025-team-pushes-migrations-to-develop.md` | Rule 6 exceptions v0.19.0 and v0.30.0 |
| `../Thunder_Core/docs/agents/versioning.md` | Release table, row 28 = v0.30.0 |
| `../Thunder_Core/supabase/migrations/20261126041917_help_seed_media_workspace_manual.sql` | DESTRUCTIVE on prod: deletes `GDE-0001..0014` and re-inserts them all as DRAFT |
| `../Thunder_Core/.env-staging-seed` | Staging api keys + 5 device tokens (gitignored; never print) |
| `../Thunder_Core/.env-poc` | `MAIN_DB_URL`, `STAGING_DB_URL` (direct hosts; rewrite to session pooler aws-1). Line 4 is a stray value with no key |

## What Has Been Tried (and Why It Failed)

### First Staging verification
- **What:** a subagent checked v1.2.0 on https://thunderone-staging.vercel.app.
- **Why it failed:** after changing `CORE_API_KEY`, the owner's Vercel "Redeploy" picked an old deployment (`22159b1a` = v1.1.0), so the run tested old code. Caught because the Create chunk lacked "Discard and leave". **After any Vercel env change, confirm the served bundle before verifying.**

### Staging login
- `AUTH_SERVICE_UNAVAILABLE`: FE sent a `CORE_API_KEY` that did not match `applications.api_key` on the staging DB. Core `requireAppKey` returns 401, which the FE maps to that code. Fixed by setting `STAGING_API_KEY_THUNDERONE`. Diagnose with staging Supabase edge logs (MCP `query_logs`, project `qzyomslmrlduvwqqjnuc`).

### Core release order
- The owner merged #446 (code) right after #445, before `db push`. It was harmless because the old RPC did `COALESCE(p_metadata,'{}')`. Next time state the gate on the PR more loudly.

### Running Core scripts from main
- `scripts/migration-guards.sh` and `scripts/db-dry-run.sh` exist only on `origin/develop`. Extract them with `git show origin/develop:scripts/<x>`.

## Current Best Theory

- **Test design (owner asked for it):** root cause is that CI runs only a PR's own test files and tests are written per migration. Recommended: (A) CI runs every `supabase/tests/*.sql` separately via `db-dry-run.sh` on PRs touching migrations/tests, and later (B) tests per contract/RPC. This is a design fork → grill → owner decides → ADR in Thunder_Core `docs/adr/`.
- **Next Core release:** blocked on the help seed. The Help owner must choose between rewriting the seed so it does not unpublish prod guides, and publishing again right after the push. People P4/P5 waits for the People FE.

## Next Steps

1. Ask the owner which follow-up to take. The card "Core: test design ADR + fix stale tombstone test" (task `task_56fbd6d1`) has the full brief. Start it, or do part 1 here: fix S1.1 in `channel_tombstone_guards_test.sql`, prove it with `scripts/db-dry-run.sh` against develop, then open a Draft PR into develop when told.
2. Remind the owner to fix the Core `db-staging` GitHub secret (password of Supabase branch `staging`).
3. Optional cleanup, each R0 (list first, then ask): staging test objects `zz-v120-playlist`, `zz-v120b-playlist`, `zz-v120-comp` (Trash) and `zz-v120-layout` (archived); develop `zz-*` fixtures from earlier waves (see memory `issue-waves-2026-11-25.md`); FE worktrees `.claude/worktrees/*`, `../thunder_one_prj-*`, branches `verify/round1..4`.
4. Delete this HANDOFF.md once the new session has read it (deleting is R0: ask).

## Key Constraints

- Reply in **Thai**. Code, commits, ADRs and PR titles are in English. Ask Thai vs English for PR bodies each time (the owner picked Thai all session).
- R0 = stop and ask with the concrete effect: merges into `main`, `db push` to prod, tag push, deletions, posting to GitHub/ClickUp. No `Co-Authored-By`/AI mention in commits.
- Never use Supabase MCP `apply_migration` or write SQL on prod. Core migrations reach prod via `db push` from `origin/main`, owner-approved.
- Never type passwords on prod (`app.thunderone.asia`). The owner logs in through the browser pane, then subagents check read-only.
- Before every browser verification point, ask the owner. Delegate the walking to a Sonnet subagent with zz-only / read-only rules.
- Help Center and People stay out of Core releases until the owner decides otherwise.
- Supabase staging was seeded from prod, a second exception to Core ADR 0011. It holds 16 real users (owner's choice). Deleting the seed is R0.

## Memory Pointers

- Auto-memory: `one-v120-released-prod.md`, `core-v0300-released-prod.md`, `staging-seed-thunder-enterprise-2026-11-26.md`, `thunder-core-migration-cli-drift.md`, `issue-waves-2026-11-25.md`.
- Searches worth re-running: `Core v0.30.0 Media-only db push`, `staging seed Thunder Enterprise`, `channel_tombstone_guards_test S1.1`.
