# 0132 — ClickUp holds every ticket; GitHub holds code, PRs and releases

Status: accepted (2026-11-30, owner decision "ClickUp only" after a link audit of ADR 0119). Takes effect
when phase 1 below is done.
**Workspace:** all (repo process)

Supersedes [ADR 0119](0119-clickup-holds-product-intake-github-holds-delivery.md) decisions 1–3 and 5
(where a ticket lives, where a bug starts, how a PR carries its ticket) and its rejected option "ClickUp only".
Keeps ADR 0119 decisions 4 (Pace holds no ThunderOne tickets), 6 (one Workspace list; `ws:*` labels, now on
PRs) and 7 (no version labels). [ADR 0118](0118-squash-into-dev-main-takes-merge-commits-only.md) is
unchanged except where it relies on `Closes #N`.

## Context

- ADR 0119 (2026-11-20) split tickets: ClickUp space **Product: ThunderOne** (id `90167678266`) up to
  *promoted*, GitHub Issues from there on, linked both ways by hand.
- A link audit on 2026-11-30 (62 issues: thunder_one_prj 49, Thunder_Core 13; 119 open ClickUp tasks) found
  **0** pairs linked both ways and **1** linked one way (#452 → `14ynqxzhd8n`). Since 2026-11-20, 1 of 15 new
  issues links a ClickUp task and 2 of 52 merged PRs carry a `Ticket:` line.
- Delivery already runs in ClickUp for two Workspaces, with no GitHub issue: Asset Workspace (~80 open tasks,
  `qa` / `in progress` / `blocked`, Sprint 1 and Sprint 2 lists) and People (14 tasks). Media runs in GitHub
  Issues. ADR 0119's "ClickUp stops at *promoted*" was never practised.
- `thunder_one_prj` is a public repo, so every GitHub issue (customer names, prod probes, tenant data in repro
  steps) is public. ClickUp is not.
- ClickUp's GitHub integration is still not connected (#432, needs the owner / org admin). Once it is, a task
  id written as `CU-<id>` in a branch, commit, PR title or PR body links that activity to the task.

## Decision

1. **ClickUp is the only ticket system** for this repo: ideas, customer requests, product decisions, priority,
   sprints, delivery status, and QA / UAT bugs. All in space **Product: ThunderOne**.
2. **GitHub holds code, PRs and releases only.** No new GitHub issues are opened. Open issues are moved to
   ClickUp and closed (transition below).
3. **Every PR names its task.** The PR body carries `Ticket: <task url>` and `CU-<task id>`. The branch is
   `<type>/CU-<task id>-<slug>` (replaces `<type>/<issue#>-<slug>` in ADR 0118); commits may add `CU-<id>`.
   A change with no task (typo, dependency bump) says `Ticket: N/A`.
4. **Task status moves by hand, not by Automations.** The PR author (person or agent) sets the task to the
   review status when the PR opens. At release, the agent preparing the release moves the shipped tasks to
   done and comments "ออกใน vX.Y.Z", under the same approval as the tag (`docs/agents/versioning.md`). ClickUp
   Automations are not used (they need the Business plan).
5. **QA files bugs in ClickUp**, in a Bug list with a task template converted from
   `.github/ISSUE_TEMPLATE/bug.md` (environment, steps, expected, actual, evidence, Known-gaps check).

## Not chosen

- **Both systems, permanently (ADR 0119 as written).** The audit shows nobody keeps the two-way link, and each
  Workspace already settled on one system. Keeping the rule would keep documenting a process that does not
  happen.
- **Both systems, temporarily, until the integration is connected.** Means a second migration later and a
  window where a ticket may live in either place. The transition below already starts with the integration.
- **GitHub only.** PO, management and the Asset / People teams work in ClickUp today; the product pipeline
  (Now / Next / Later) and sprints have no home in GitHub, and every ticket would be public.

## Consequences

- **No auto-close.** `Closes #N` stops closing anything. A task reaches done only when someone moves it; the
  release step is where that is guaranteed.
- **Links are manual until #432.** Before the integration is connected, `CU-<id>` is plain text and the
  `Ticket:` URL is the only link.
- **Repro steps live away from the code.** The PR body has to restate the root cause; the task holds the
  report.
- **QA changes tool.** The Bug list and template must exist before QA stops filing GitHub issues.
- **Tickets are private**, which fits a public repo.
- Release notes still group changes by the PR's `ws:*` label; triage labels (`needs-triage`,
  `ready-for-agent`, …) move to ClickUp statuses or tags, chosen in phase 2.

## Transition

Each phase is its own change; this ADR is enforced from the end of phase 1.

1. **Connect** ClickUp's GitHub integration for `thunder_one_prj` (#432, owner / org admin).
2. **Bug list:** create a Bug list and a task template in ClickUp from `.github/ISSUE_TEMPLATE/bug.md`; map
   the triage labels to statuses or tags.
3. **Move open issues:** for each open GitHub issue, create a ClickUp task with the body and a link to the
   issue, then close the issue with a comment linking the task. Closed issues stay where they are.
4. **Point GitHub at ClickUp:** `.github/ISSUE_TEMPLATE/config.yml` sets `blank_issues_enabled: false` and a
   contact link to ClickUp; remove `bug.md` and `from-clickup.md`.
5. **Update the docs** that cite ADR 0119 or `Closes #N`: `docs/agents/issue-tracker.md`,
   `docs/agents/triage-labels.md`, `docs/agents/versioning.md`, `.github/pull_request_template.md`, and also
   `docs/agents/git-workflow.md` (branch name, `Closes #N`) and `CLAUDE.md` (issue tracker pointer).
   Older plans (`plan-v1-p0.md`, `plan-status-badges.md`) are history and stay as written.

## Open

- **Thunder_Core is not covered.** It is another repo with its own issues (13 in the audit) and its own ADRs.
  This ADR applies there only if Thunder_Core adopts it in its own ADR.
