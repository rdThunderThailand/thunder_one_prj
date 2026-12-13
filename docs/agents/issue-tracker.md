# Issue tracker: ClickUp holds every ticket

Why: ADR 0133 (amended 2026-12-01), which supersedes most of ADR 0119. Card rules (statuses, DoR / DoD, owner
fields, what a bug must carry) live in the ClickUp Doc *ThunderOne Development Standards* (doc `3m2j8-160256`);
this file covers only what touches the repo. Labels: `docs/agents/triage-labels.md`.

## Where a ticket lives

Every ticket is a task in ClickUp space **Product: ThunderOne**: ideas, customer requests, product decisions,
priority, sprints, delivery status and bugs. GitHub holds code, PRs and releases only; no new GitHub issues are
opened, and GitHub's New issue page links to ClickUp. GitHub does not block new issues (ADR 0133), so this
rule holds only because agents follow it. Pace holds no ThunderOne tickets.

Where things go (the space layout and the Doc as of 2026-12-01; the Doc wins):

| Kind of work | Where |
|---|---|
| Idea, customer request, product decision | **00 — Idea Inbox** (Raw Capture, Idea Backlog, Customer Requests) |
| Planned work | the Product's list in **01 — Product Backlog**, pulled into a Sprint list in **02 — Sprints** |
| Bug found while testing a Sprint card | a subtask `BUG — <symptom>` under that card |
| Bug found on prod, or not from a Sprint card | a task of type **Bug** in its Product's list, status `backlog` |
| Release | a task per release in **03 — Quality & Release → Releases** (names open, ADR 0133) |

What a bug task must carry: the Doc's page **Bug / Issue Reporting** (page `3m2j8-242376`). Until the Doc adds
them, a bug task an agent files also carries the app version (`vX.Y.Z`), tenant, time (ICT) and URL (ADR 0133).

## Linking a PR to its task

- The PR body carries `Ticket: <task url>` and `CU-<task id>`; the branch is `<type>/CU-<task id>-<slug>`
  (`docs/agents/git-workflow.md`). A PR that fixes a `BUG —` subtask names the subtask.
- A change with no task (typo, dependency bump) says `Ticket: N/A` and uses `<type>/<slug>`.
- ClickUp's GitHub integration is not connected (#432). Until it is, the `Ticket:` URL is the link; `CU-<id>`
  starts linking automatically once the owner connects it.

## Moving a task

An agent never writes to ClickUp on its own. At each event below it shows the batch (the tasks and the exact
change) once; the person named confirms once, then the agent applies it.

| When | Batch an agent proposes | Who confirms |
|---|---|---|
| the staging PR (`dev → staging`) merges, or a hotfix's `main → staging` back-merge merges | the tasks of the PRs it carries → `qa`, each with a comment: its PR links and how to check the change on Staging | the owner, with that PR |
| the release reaches production (publish step in `docs/agents/versioning.md`) | the release card → `released`, with one comment listing each shipped PR and its task; each shipped task → `ready to release`, moved to Releases, → `released` and made a subtask of the release card, with a comment "ออกใน vX.Y.Z" | the owner, with the tag |

- No batch sets `review`: the person who marks a PR ready moves its task to `review` by hand, per the Doc.
- A batch moves a task only forward: `qa` from `backlog`, `ready`, `in progress` or `review`. A task in
  `blocked`, or already further on, is listed, not moved.
- `done` is set by a person as the Doc says (its DoD page is a draft; ADR 0133 Open); for a bug, by QA after
  the retest on Staging. No agent moves a task to `done`; the release batch takes shipped tasks to `released`,
  never to `done`.
  A task that fails QA goes back to `in progress` by hand.
- `ready to release` bridges the move: the Sprint lists have no `released` and Releases has none of their
  statuses, so a task moved straight across is refused.
- Which release card: the agent lists the shipped PRs with their tasks and the owner names the card (release
  card names are open in ADR 0133).

## Tools

- ClickUp: the ClickUp connector, only through the batches above or for a change a person asks for by name.
  Reading a task is fine at any time.
- GitHub: the `gh` CLI for PRs and releases. Closed issues stay readable as history.

## Skills that expect a GitHub issue tracker

`/triage`, `/wayfinder`, triage labels and any skill step that says "publish to the issue tracker" are retired
for this repo (ADR 0133 amendment). Such a skill stops and asks the user instead of creating, labelling or
closing a GitHub issue. When a skill says "fetch the relevant ticket", take the task from the PR's `Ticket:` line,
or ask for the link, and read it with the connector.
