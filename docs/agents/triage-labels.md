# Labels

The triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) are retired with
GitHub issues (ADR 0133); a ticket's state is its ClickUp status. A skill that asks for a triage label stops and
asks instead (`docs/agents/issue-tracker.md`).

## Workspace labels

One label per Workspace in the `APPS` registry (`src/config/apps.tsx`), plus the shell. PRs carry them, and
release notes group changes by them. ClickUp's Product field belongs to the ClickUp Doc and need not match them
(ADR 0133).

| Label | Workspace | `APPS` id / docs folder |
|---|---|---|
| `ws:media` | Media Workspace | `media-workspace` |
| `ws:asset` | Asset Workspace | `asset-workspace` |
| `ws:asset-intelligence` | Asset Intelligence | `asset-intelligence` |
| `ws:thunder-care` | ThunderCare | `thunder-care` |
| `ws:people` | People | `people` |
| `ws:customer` | Customer | `customer-workspace` |
| `ws:lead-approval` | Lead Approval | `lead-approval` |
| `ws:shell` | Thunder One shell (launcher, Mission Control, My Work, auth, settings) | `shell` |

`repo:core` on a PR marks work that needs a Thunder_Core change. When a PR adds a Workspace to `APPS`, create its
label with `gh label create ws:<short name>` and add a row here in the same PR. First-time setup: #432.

## Release targets

No version labels; the old `v1` label is not reused. No milestones: ClickUp Sprint lists group the work, and the
version is chosen at release-prep (`docs/agents/versioning.md`).
