@AGENTS.md

## Agent skills

### Issue tracker

ClickUp (space *Product: ThunderOne*) holds every ticket; GitHub holds code, PRs and releases (ADR 0133). See `docs/agents/issue-tracker.md`.

### Triage labels

Retired with GitHub issues; `ws:*` Workspace labels on PRs. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Versioning & release

One SemVer for the whole app in `package.json` (`1.0.0` onward per ADR 0115); MAJOR only for Stable Workspaces; annotated tag + GitHub Release per release. See `docs/agents/versioning.md`.

### Git workflow

Squash into `dev`; `main` (release, hotfix) and back-merges take merge commits only; branch `<type>/CU-<task id>-<slug>` (ADR 0118, 0133). See `docs/agents/git-workflow.md`.

### Docs SOP

Which doc to update per PR, per release, per session. See `docs/agents/docs-sop.md`.
