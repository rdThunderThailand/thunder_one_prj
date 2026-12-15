# 0133 — ClickUp holds every ticket; GitHub holds code, PRs and releases

Status: accepted (2026-11-30, owner decision "ClickUp only" after a link audit of ADR 0119; revised the same
day after review; amended 2026-12-01 and 2026-12-13, see the end). **Takes effect when PR #510 (the amendment with transition
phases 3 and 4) merges into `dev` (amendment item 2); until then ADR 0119 applies unchanged.**
**Workspace:** all (repo process)

Supersedes [ADR 0119](0119-clickup-holds-product-intake-github-holds-delivery.md) decisions 1–3 and 5
(where a ticket lives, where a bug starts, how a PR carries its ticket) and its rejected option "ClickUp only".
*(The amendment adds the rejected option "Every bug through ClickUp first" and the Consequences on done at
promoted and the release comment.)* Keeps ADR 0119 decisions 4 (Pace holds no ThunderOne tickets) and 6 (one
Workspace list; `ws:*` labels, now on PRs only; *the ClickUp-field half dropped: amendment item 4*); keeps
decision 7 (no version labels) but drops its milestone clause, since there are no new issues to group —
ClickUp sprint lists do that job. Amends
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
   A change with no task (typo, dependency bump) says `Ticket: N/A`. *(Branch and interim rules: amendment items
   2 and 5.)*
4. *(Table replaced: amendment item 3.)* **Task status follows the code, drafted by an agent, confirmed by a
   person.** No ClickUp Automations (they need the Business plan), and no agent writes to ClickUp on its own
   (writing outside the repo is R0):

   | Status | When | Batch an agent proposes | Who confirms |
   |---|---|---|---|
   | ~~`review`~~ | ~~the PR opens~~ | ~~the PR's task~~ | ~~the PR author~~ |
   | ~~`qa`~~ | ~~the staging PR (`dev → staging`) that carries the change merges, so QA tests on Staging~~ | ~~the tasks of the PRs in that staging PR~~ | ~~the owner, with the staging PR~~ |
   | ~~`done` + comment "ออกใน vX.Y.Z"~~ | ~~the release reaches production~~ | ~~the tasks of the PRs in the release~~ | ~~the owner, with the tag (`docs/agents/versioning.md`)~~ |

   The agent shows the list of tasks and the exact change once per batch; the person says yes once, then the
   agent applies it. A task that fails QA goes back to `in progress` by hand.
5. *(Replaced: amendment item 1.)* ~~**QA files bugs in ClickUp**, in a **Bug** list in the
   folder **03 — Quality & Release**, using a task template converted from `.github/ISSUE_TEMPLATE/bug.md`
   (environment, steps, expected, actual, evidence, Known-gaps check).~~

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

- **No auto-close.** `Closes #N` stops closing anything. ~~A task reaches `done` only through the release batch
  in decision 4.~~ *(This second sentence replaced: amendment item 3.)*
- **One confirmation per batch.** ~~The PR author confirms `review`; the owner confirms `qa` with the staging PR
  and `done` with the tag.~~ *(Replaced by the table in amendment item 3.)*
- **Links are manual until #432.** Before the integration is connected, `CU-<id>` is plain text and the
  `Ticket:` URL is the only link.
- **Repro steps live away from the code.** The PR body has to restate the root cause; the task holds the
  report.
- ~~**QA changes tool.** That is why this ADR takes effect only when the Bug list exists.~~ *(Replaced: QA files
  bugs in ClickUp per Bug / Issue Reporting; amendment item 1.)*
- **Tickets are private**, which fits a public repo.
- **Issue-based skills stop working as written.** `/triage` and `/wayfinder` (hooks in
  `docs/agents/issue-tracker.md`) create, list and close GitHub issues; ~~they move to ClickUp or are retired in
  phase 4.~~ *(Retired: amendment item 2.)*
- Release notes still group changes by the PR's `ws:*` label; ~~triage labels (`needs-triage`,
  `ready-for-agent`, …) move to ClickUp statuses or tags, chosen in phase 1.~~ *(Retired: amendment
  item 2.)*

## Transition

~~Each phase is its own change. ADR 0119 applies until phase 1 is done; this ADR applies from then on.~~
*(Replaced: phases 3 and 4 land with the amendment, and phase 1 is dropped; amendment item 2.)*

1. *(Dropped: amendment items 1–2.)* ~~**Bug list:** create the Bug list in **03 — Quality & Release** and its
   task template from `.github/ISSUE_TEMPLATE/bug.md`; map the triage labels to statuses or tags. *This ADR
   takes effect here.*~~
2. *(Done 2026-12-01: six of the eight open issues moved; #236 and #464 were already done and closed as
   completed, with no task.)* **Move open issues:** the agent lists every open GitHub issue with the ClickUp
   task it would create; after the owner approves that list once, it creates each task (body plus a link to
   the issue) and closes the issue with a comment linking the task. Closed issues stay in GitHub.
3. *(Done in PR #510, with the amendment.)* **Point GitHub at ClickUp:**
   `.github/ISSUE_TEMPLATE/config.yml` sets `blank_issues_enabled: false` and a contact link to ClickUp; remove
   `bug.md` and `from-clickup.md`.
4. *(Done in PR #510, with the amendment.)* **Update the docs and tools** that cite ADR 0119,
   `Closes #N` or `gh issue`:
   `docs/agents/issue-tracker.md` (including the `/triage` and `/wayfinder` hooks),
   `docs/agents/triage-labels.md`, `docs/agents/versioning.md`, `docs/agents/git-workflow.md` (branch name,
   `Closes #N`), `.github/pull_request_template.md` and `CLAUDE.md` (issue tracker pointer). Older plans
   (`plan-v1-p0.md`, `plan-status-badges.md`) are history and stay as written.

Any time, independent of the phases: **connect** ClickUp's GitHub integration for `thunder_one_prj` (#432,
repo owner).

## Open

- **Thunder_Core is not covered.** It is another repo with its own issues (13 in the audit) and its own ADRs.
  This ADR applies there only if Thunder_Core adopts it in its own ADR.
- ~~**Where `/triage` and `/wayfinder` go** (ClickUp connector under the decision 4 confirmation rule, or
  retired) is decided in phase 4.~~ *(Decided: retired, amendment item 2.)*

## Amendment — follow the approved ClickUp Development Standards (2026-12-01)

Owner decisions after comparing this ADR with the space. The space keeps its process in the ClickUp Doc
*ThunderOne Development Standards* (doc `3m2j8-160256`, list of the same name), the master copy for how cards
move. As of 2026-12-01: its page **Bug / Issue Reporting** (page `3m2j8-242376`) is marked approved on 2026-11-24
in its own header (the Doc's Changelog has no entry for it), six days before this ADR, and places bugs in
lists that already exist; **Workflow & Status** and **DoR / DoD**
are drafts; **Naming Conventions** leaves its branch section empty ("รอเติม"). QA files bugs in ClickUp (three
Bug tasks in Sprint 2) and has opened no GitHub issue since #422 (2026-11-19). No Bug list exists in **03 —
Quality & Release**.

1. **Decision 5 is replaced: bugs follow Bug / Issue Reporting.** In short, the page being authoritative: a
   bug found while testing a Sprint card is a subtask `BUG — <symptom>` under that card; a bug found on prod,
   or not from a Sprint card, is a task of type **Bug** in its Product's list under **01 — Product Backlog**.
   No Bug list is created. What a bug task must carry is defined by that page. A PR that fixes a `BUG —`
   subtask names the subtask in `Ticket:`; no batch moves the parent card, which moves by hand per the Doc.
   This also reverses ADR 0119's rejected option "Every bug through ClickUp first".
2. **Phases 3 and 4 land with this amendment; phase 1 is dropped.** This ADR takes effect when the change
   carrying the amendment (PR #510) merges into `dev`. That change also updates `docs/agents/issue-tracker.md`,
   `triage-labels.md`, `git-workflow.md`, `versioning.md` and `docs-sop.md`, `.github/pull_request_template.md`
   and `CLAUDE.md`, and points GitHub at ClickUp: `.github/ISSUE_TEMPLATE/config.yml` sets
   `blank_issues_enabled: false` (which GitHub ignores, see Consequences) and links to the space, and `bug.md` and `from-clickup.md` are removed. `/triage`, `/wayfinder` and the triage
   labels are retired: the skill hooks leave `issue-tracker.md`, and a skill that needs a GitHub tracker stops
   and asks. Phase 2 follows as its own change. ~~Until phase 2, a PR for a still-open GitHub issue keeps
   `Closes #N` and the `<type>/<issue#>-<slug>` branch, and says `Ticket: #N (GitHub, until phase 2)`.~~
   *(Ended: phase 2 done 2026-12-01, no GitHub issue is open.)* Plans
   are history in general, not only the two that phase 4 names.
3. **Decision 4's table is replaced by this one.**

   | When | Batch an agent proposes | Who confirms |
   |---|---|---|
   | the staging PR (`dev → staging`) merges, or a hotfix's `main → staging` back-merge merges | the tasks of the PRs it carries → `qa`, each with a comment: its PR links and how to check the change on Staging | the owner, with that PR |
   | the release reaches production (publish step in `docs/agents/versioning.md`) | the release card in **03 — Quality & Release → Releases** → `released`, with one comment listing each shipped PR and its task; a comment "ออกใน vX.Y.Z" on each shipped task | the owner, with the tag |

   - No batch sets `review`: the person who marks a PR ready moves its task to `review` by hand, per the Doc.
   - A batch moves a task only forward: `qa` from `backlog`, `ready`, `in progress` or `review`. A task in
     `blocked`, or already further on, is listed, not moved.
   - `done` is set by a person as the Doc says; for a bug, by QA after the retest on Staging (Bug / Issue
     Reporting §4–5). No agent moves a task to `done`, and the release batch changes no work task's status.
     *(Second half replaced: amendment of 2026-12-13.)*
   - So a `done` task may not be in production yet, and a hotfix task may reach production before it reaches
     `qa` (publish comes before the back-merge); the release card and the comment say what shipped.
4. **Card rules live in the ClickUp Doc.** Statuses, DoR / DoD, owner fields and bug content belong to the
   Doc; repo docs link to it instead of restating it. ADR 0119 decision 6 keeps only the `ws:*` labels on PRs;
   the ClickUp Product field belongs to the Doc and need not match them. This ADR keeps what touches the repo:
   the `Ticket:` / `CU-<id>` link, branch names, which repo events move a task, and the release step. When
   the Doc sets a branch format, the owner amends this ADR and `docs/agents/git-workflow.md` in one change;
   until it merges, the repo rule applies. The same goes for the other repo-touching items.
5. **A change with no task** keeps the branch `<type>/<slug>` (as ADR 0118 decision 3 allowed) and says
   `Ticket: N/A`.

### Not chosen

- **Keep the Bug list (decision 5 as written).** Needs the approved Bug / Issue Reporting page rewritten and QA
  to move, for a list that duplicates the Product lists.
- **Keep `done` at release (decision 4 as written).** The Doc's approved bug rule closes a bug card after the
  Staging retest, and its draft Workflow & Status page has no released status for cards ("ไม่มี Released
  แยก"); the release card already says what shipped. Cards would otherwise wait in `qa` until the next
  release.
- **Phases 3 and 4 as later changes.** They have no date, so ADR 0119 would apply for as long as they wait,
  the issue templates would keep inviting new issues, and `docs/agents/docs-sop.md` puts a changed process rule
  in the same PR as the decision.
- **A `review` batch.** When a Draft PR opens, the board would say "waiting for review" (the Doc's meaning of
  Review) before the work is ready, since every PR opens as a Draft until verified
  (`docs/agents/git-workflow.md`). When the PR leaves Draft, no agent is there: the owner marks PRs ready in
  GitHub and agents never do, so the batch would rarely run and tasks would skip from `in progress` to `qa`.
- **Bug rule at once, the rest later.** Agents open bug issues too (#454–#458 and #500, all after QA's last,
  #422), and `docs/agents/issue-tracker.md` sends them to GitHub, so a split date needs a third rule set for
  the interim and carve-outs in ADRs 0118, 0119 and 0133.
- **Fold phase 2 in too.** Needs an approved move of the open issues into ClickUp (writes outside the repo)
  before the docs can merge.
- **One subtask per shipped PR on the release card.** Several ClickUp writes per release that repeat the
  comment on each task; it can come once the Doc settles the Release field and traceability.
- **Turn off Issues in the repo settings** (owner decision after PR #510 merged). It is the only real block on
  new issues, but it hides every closed issue that ADRs, PRs and commits link to as `#N`.

### Consequences

- **There is no "Release" field yet.** The Releases list description and DoD item 5 refer to one; none exists
  on the space, the **02 — Sprints** folder or the Sprint 2 list (2026-12-01; workspace-level fields not
  checked). Until it exists, the release card's listing comment stands in for it. (`Media v1.2.0` used one
  subtask per feature instead.)
- **Bug fields the repo template required are not in the Doc's minimum:** app version (`vX.Y.Z`), tenant,
  browser / OS / device, time (ICT), URL and the Known-gaps check (`.github/ISSUE_TEMPLATE/bug.md`, removed by
  PR #510). The owner files a change task for these fields in the **ThunderOne Development Standards**
  list. Until the Doc adds them, a bug task an agent files also carries the app version, tenant, time (ICT)
  and URL (`docs/agents/issue-tracker.md`).
- **The draft DoD's item 1 ("PR ถูกลิงก์ผ่าน GitHub") needs the integration (#432).** Until it is connected, the
  `Ticket:` line is the link.
- **GitHub still accepts new issues.** With no issue template left, GitHub ignores `blank_issues_enabled:
  false`: after PR #510 merged, GraphQL `isBlankIssuesEnabled` stays `true` while the contact link is live
  (2026-12-01). `gh issue create` never went through the templates either. "No new GitHub issues" is a rule in
  the repo docs, not a block; the contact link only points people to ClickUp.

### Open

- **Release card names.** Releases tasks are named per Workspace (`Media v1.3.0`, `Asset v0.1.0`), but ADR
  0115's amendment gives the app one version for every Workspace. The owner settles this with the Doc's
  approver. Until then, at each release the agent lists the shipped PRs with their tasks and the owner names
  the release card.
- **`done` for tasks that are not bugs.** The DoD page is a draft. The owner proposes, through the Doc's change
  process, that such tasks follow the bug rule (QA passes on Staging).

## Amendment — shipped tasks move under the release card (2026-12-13)

Owner decision after the v1.5.0 release. Media v1.4.0 (`14ynqxzp0m4`), Media v1.5.0 (`14ynqxzp84u`) and Core
v0.39.0 in space **Platform: Thunder** (`14ynqxzp892`) each moved their shipped work tasks under the release card
as `released`, against item 3 of the first amendment and its two rejected options ("Keep `done` at release" in
part, and "One subtask per shipped PR on the release card"). The repo docs follow what the team does.

1. **The release batch also moves each shipped work task** to the release card: `ready to release` in its Sprint
   list first, then into **Releases**, `released`, and made a subtask of the release card, with the comment
   "ออกใน vX.Y.Z". `ready to release` bridges the move because the Sprint lists have no `released` and Releases
   has none of their statuses, so a straight move is refused. The owner confirms it with the tag, as before.
2. **`released` is not `done`.** No agent sets `done`; a bug still closes after QA's Staging retest, per Bug /
   Issue Reporting.
3. **One subtask per shipped task, not per PR.** Several PRs of one task make one subtask.

### Not chosen

- **Keep item 3 as written (listing comment only).** The release card's comment says what shipped, but the
  tasks stay in Sprint lists in `qa` or `done` with no link to the release, and the team has stopped working
  that way.

### Consequences

- More ClickUp writes per release (one status change, one move and one parent change per task), all in the one
  batch the owner confirms.
- In space **Platform: Thunder** the Sprint statuses (`Open`, `in progress`, `review`, `Closed`) share none with
  Releases and have no `ready to release`; after the parent change the status is set through a bulk update
  (2026-12-13, Core v0.39.0).
- `docs/agents/issue-tracker.md` and `docs/agents/versioning.md` carry this rule (PR #571).

### Open

- **The ClickUp Doc's Workflow & Status page** (draft) has no released status for cards. Item 4 of the first
  amendment makes the Doc the master copy for card rules, so the owner brings this change to the Doc's
  approver.
