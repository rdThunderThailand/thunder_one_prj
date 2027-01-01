# Git workflow

How a change gets from a branch into `dev` and `main`. Why: ADR 0118. Releases and hotfixes:
`docs/agents/versioning.md`. Written for people and agents; an agent follows it literally.

## Branches

| Branch | What it is | Who writes to it |
|---|---|---|
| `main` | what production runs (Vercel deploys on merge) | release PRs from `staging`, hotfix PRs |
| `staging` | the release being checked (Vercel **Staging** deploys on merge) | staging PRs from `dev`, back-merges from `main` |
| `dev` | default branch, next release | everything else, through PRs |
| `<type>/CU-<task id>-<slug>` | one change | one person or one agent run |
| `hotfix/vX.Y.Z-<slug>` | a fix for `main`, cut from `origin/main` | one person or one agent run |
| `release/vX.Y.Z` | the version bump before a release | the person or agent preparing the release |

- `<type>` is a conventional-commit type: `feat fix refactor test docs chore build ci perf style`.
- Leave out `CU-<task id>-` when there is no ClickUp task (`Ticket: N/A`). No tool or agent name in a branch
  name (`codex/`, `claude/`).
- A release goes `dev → staging → main` (ENV-01, decision ข, 2026-11-24); the steps are in `docs/agents/versioning.md`.
- Check the current branch before every commit; the checkout may have moved.

## Opening a PR

1. Branch from `origin/dev` (or `origin/main` for a hotfix).
2. PR title = conventional commit: `fix(media-workspace): open Publish menu on first click`. Into `dev` it
   becomes the squash commit, so write it as one. A hotfix adds its version: `fix(media-workspace): … (v1.0.1)`.
   Release PRs keep their own title (`docs/agents/versioning.md`).
3. Body from `.github/pull_request_template.md`, carrying `Ticket: <task url>` and `CU-<id>`, or `Ticket: N/A`
   for a change with no task. Whoever marks it ready moves its task to `review` by hand
   (`docs/agents/issue-tracker.md`).
4. No `Closes #N`: tickets live in ClickUp (ADR 0133).
5. Add the `ws:*` label of each Workspace it touches.
6. Draft until verified on the layer the user uses.

## Keeping a branch current

Default: the **Update branch** button on the PR, or

```bash
git fetch origin && git merge origin/dev && git push
```

The extra merge commit disappears when the PR is squashed, and nothing is force-pushed.

Rebase only on a branch you own alone, and push with both guards:

```bash
git fetch origin && git rebase origin/dev && git push --force-with-lease --force-if-includes
```

(`git fetch` moves `origin/<branch>`, so `--force-with-lease` alone no longer protects commits someone else
pushed.) Never rebase, force-push or delete `dev` or `main`.

## Merging

| PR | Button |
|---|---|
| any branch → `dev` | **Squash and merge** |
| `main → staging`, `main → dev` (back-merge) | **Create a merge commit** |
| hotfix → `main` | **Create a merge commit** |
| `dev → staging` (staging PR) | **Create a merge commit** |
| `staging → main` (release) | **Create a merge commit** |

Exception for `dev`: Vercel deploys a commit only when its author is a member of the Vercel team. A squash carries the
PR author's name, a merge commit carries the name of whoever presses the button. When the PR's author is not a member,
`rdThunderThailand` presses **Create a merge commit**. `piyapathongron-art` is a member since 2026-12-24, so their PRs
are squashed as usual. `Purachaet-Ng` is not yet: the merge commit of #673 was refused.

`main` and `staging` only ever take merge commits, so there is one button to press there. The owner merges
release, hotfix and back-merge PRs.

## Repo settings this file assumes

Pending #432 (needs an org admin; until then, follow the table above by hand and delete the head branch after
merging):

- Merge commit and squash on; rebase-merge off.
- Squash commit title = PR title, message = blank.
- Automatically delete head branches on.
- Rulesets: `main` — PR required, no force-push, no deletion, merge commits only. `dev` — PR required, no
  force-push, no deletion.
- Required status check `check` on both rulesets. It is the `CI` workflow (`.github/workflows/ci.yml`, #431):
  `pnpm install --frozen-lockfile`, `tsc --noEmit`, `eslint .`, `next build` on every PR into `dev` or `main`.
  Until the rulesets require it, a red `check` is not enforced; do not merge on red. `*.check.mts` are not
  in CI; run the ones your change touches locally.
