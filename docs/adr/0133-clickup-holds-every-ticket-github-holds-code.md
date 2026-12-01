# 0133 — ClickUp holds every ticket; GitHub holds code, PRs and releases

Status: accepted (2026-11-30, owner decision "ClickUp only" after a link audit of ADR 0119; revised the same
day after review). **Takes effect when the ClickUp Bug list and its template exist (transition phase 1);
until then ADR 0119 applies unchanged.**
**Workspace:** all (repo process)

Supersedes [ADR 0119](0119-clickup-holds-product-intake-github-holds-delivery.md) decisions 1–3 and 5
(where a ticket lives, where a bug starts, how a PR carries its ticket) and its rejected option "ClickUp only".
Keeps ADR 0119 decisions 4 (Pace holds no ThunderOne tickets) and 6 (one Workspace list; `ws:*` labels, now on
PRs only); keeps decision 7 (no version labels) but drops its milestone clause, since there are no new issues
to group — ClickUp sprint lists do that job. Amends
[ADR 0118](0118-squash-into-dev-main-takes-merge-commits-only.md) decision 3 (branch names) and every rule
there that relies on `Closes #N`.

Numbered 0133 because 0132 is taken by a Group tombstone ADR prepared in parallel.

## Context

- ADR 0119 (2026-11-20) split tickets: ClickUp space **Product: ThunderOne** (id `90167678266`) up to
  *promoted*, GitHub Issues from there on, linked both ways by hand.
- A link audit on 2026-11-30 (62 issues: thunder_one_prj 49, Thunder_Core 13; 119 open ClickUp tasks) found
  **0** pairs linked both ways and **1** linked one way (#452 → `14ynqxzhd8n`). Since 2026-11-20, 1 of 15 new
  issues links a ClickUp task and 2 of 52 merged PRs carry a `Ticket:` line.
- Delivery already runs in ClickUp for two Workspaces, with no GitHub issue: Asset Workspace (~80 open tasks,
  `qa` / `in progress` / `blocked`, Sprint 1 and Sprint 2 lists) and People (14 tasks). Media runs in GitHub
  Issues. ADR 0119's "ClickUp stops at *promoted*" was never practised. The delivery lists already use the
  statuses `backlog → ready → in progress → blocked → review → qa → done`.
- `thunder_one_prj` is a public repo, so every GitHub issue (customer names, prod probes, tenant data in repro
  steps) is public. ClickUp is not.
- ClickUp's GitHub integration is not connected (#432, needs the repo owner; `rdThunderThailand` is a user
  account, not an organization). Once it is, a task id written as `CU-<id>` in a branch, commit, PR title or
  PR body links that activity to the task. Until then the `Ticket:` URL is the link.

## Decision

1. **ClickUp is the only ticket system** for this repo: ideas, customer requests, product decisions, priority,
   sprints, delivery status, and QA / UAT bugs. All in space **Product: ThunderOne**.
2. **GitHub holds code, PRs and releases only.** No new GitHub issues are opened. Open issues are moved to
   ClickUp and closed (transition phase 2).
3. **Every PR names its task.** The PR body carries `Ticket: <task url>` and `CU-<task id>`. The branch is
   `<type>/CU-<task id>-<slug>` (replaces `<type>/<issue#>-<slug>` in ADR 0118); commits may add `CU-<id>`.
   A change with no task (typo, dependency bump) says `Ticket: N/A`.
4. **Task status follows the code, drafted by an agent, confirmed by a person.** No ClickUp Automations (they
   need the Business plan), and no agent writes to ClickUp on its own (writing outside the repo is R0):

   | Status | When | Batch an agent proposes | Who confirms |
   |---|---|---|---|
   | `review` | the PR opens | the PR's task | the PR author |
   | `qa` | the staging PR (`dev → staging`) that carries the change merges, so QA tests on Staging | the tasks of the PRs in that staging PR | the owner, with the staging PR |
   | `done` + comment "ออกใน vX.Y.Z" | the release reaches production | the tasks of the PRs in the release | the owner, with the tag (`docs/agents/versioning.md`) |

   The agent shows the list of tasks and the exact change once per batch; the person says yes once, then the
   agent applies it. A task that fails QA goes back to `in progress` by hand.
5. **QA files bugs in ClickUp**, in a **Bug** list in the folder **03 — Quality & Release**, using a task
   template converted from `.github/ISSUE_TEMPLATE/bug.md` (environment, steps, expected, actual, evidence,
   Known-gaps check).

## Not chosen

- **Both systems, permanently (ADR 0119 as written).** The audit shows nobody keeps the two-way link, and each
  Workspace already settled on one system. Keeping the rule would keep documenting a process that does not
  happen.
- **Both systems, temporarily, until the integration is connected.** Ties the switch to #432, which has no
  date, and the integration is not needed: the `Ticket:` URL already links a PR to its task. The integration
  is an extra, connected whenever the owner can.
- **GitHub only.** PO, management and the Asset / People teams work in ClickUp today; the product pipeline
  (Now / Next / Later) and sprints have no home in GitHub, and every ticket would be public.
- **Agents move task statuses on their own.** Saves a confirmation per batch, but writes outside the repo
  without approval.

## Consequences

- **No auto-close.** `Closes #N` stops closing anything. A task reaches `done` only through the release batch
  in decision 4.
- **One confirmation per batch.** The PR author confirms `review`; the owner confirms `qa` with the staging PR
  and `done` with the tag.
- **Links are manual until #432.** Before the integration is connected, `CU-<id>` is plain text and the
  `Ticket:` URL is the only link.
- **Repro steps live away from the code.** The PR body has to restate the root cause; the task holds the
  report.
- **QA changes tool.** That is why this ADR takes effect only when the Bug list exists.
- **Tickets are private**, which fits a public repo.
- **Issue-based skills stop working as written.** `/triage` and `/wayfinder` (hooks in
  `docs/agents/issue-tracker.md`) create, list and close GitHub issues; they move to ClickUp or are retired in
  phase 4.
- Release notes still group changes by the PR's `ws:*` label; triage labels (`needs-triage`,
  `ready-for-agent`, …) move to ClickUp statuses or tags, chosen in phase 1.

## Transition

Each phase is its own change. ADR 0119 applies until phase 1 is done; this ADR applies from then on.

1. **Bug list:** create the Bug list in **03 — Quality & Release** and its task template from
   `.github/ISSUE_TEMPLATE/bug.md`; map the triage labels to statuses or tags. *This ADR takes effect here.*
2. **Move open issues:** the agent lists every open GitHub issue with the ClickUp task it would create; after
   the owner approves that list once, it creates each task (body plus a link to the issue) and closes the
   issue with a comment linking the task. Closed issues stay in GitHub.
3. **Point GitHub at ClickUp:** `.github/ISSUE_TEMPLATE/config.yml` sets `blank_issues_enabled: false` and a
   contact link to ClickUp; remove `bug.md` and `from-clickup.md`.
4. **Update the docs and tools** that cite ADR 0119, `Closes #N` or `gh issue`:
   `docs/agents/issue-tracker.md` (including the `/triage` and `/wayfinder` hooks),
   `docs/agents/triage-labels.md`, `docs/agents/versioning.md`, `docs/agents/git-workflow.md` (branch name,
   `Closes #N`), `.github/pull_request_template.md` and `CLAUDE.md` (issue tracker pointer). Older plans
   (`plan-v1-p0.md`, `plan-status-badges.md`) are history and stay as written.

Any time, independent of the phases: **connect** ClickUp's GitHub integration for `thunder_one_prj` (#432,
repo owner).

## Open

- **Thunder_Core is not covered.** It is another repo with its own issues (13 in the audit) and its own ADRs.
  This ADR applies there only if Thunder_Core adopts it in its own ADR.
- **Where `/triage` and `/wayfinder` go** (ClickUp connector under the decision 4 confirmation rule, or
  retired) is decided in phase 4.
