# 0142 — A device is managed in a modal on All devices

Status: accepted (2026-12-22, owner; ClickUp `14ynqxzr9me`)
**Workspace:** media
**Builds on:** ADR 0140 (canvas output on All devices)
**Needs:** Thunder_Core ADR 0039 (migration `20261222073618_player_update_device_target.sql`)
**Amended by:** ADR 0145 (2026-12-25): decision 1, the modal becomes a side panel on the one update page

## Context

All devices lists every Media device but shows no detail, and only canvas output can be changed there. Support needs to
rename a device, move it alone to a newer Player, follow that update, and read or replace its token.

## Decision

1. **The device's name opens a modal** with its information, its settings, its update and its token. The canvas output
   dialog of ADR 0140 is folded into it. The page stays super-admin only.
2. **One Save for name, canvas output and version.** They are three Core calls: what succeeds stays saved, and what fails
   stays in the form with its reason.
3. **Only a newer version can be chosen.** Lower ones are listed as not available, because today's Player refuses them.
4. **Each version shows what it supports**, counted from what devices on that version reported. No report reads as "not
   known", never as "cannot".
5. **Progress is by stage, not percent**, because the Player reports stages. While an update moves, the open modal
   refreshes every 30 seconds; the table does not refresh itself.
6. **The token is fetched only when shown or copied**, and dropped when hidden or closed. Revoking issues a new one at once.
7. **A device with its own version leaves the rollout** and reads "Version set on device" on the Rollout page.
8. **The page is in Thai**, including the update-group checklist. The shared canvas picker takes `tr` and stays English on
   the Channel editor.

## Not chosen

- **A device page.** A device has too little of its own for one, and the list has to stay in reach.
- **The token in the page data.** It would put every device's credential in the browser on each visit.
- **Allowing a downgrade with a warning.** Core would accept it and the Player would never install it.

## Consequences

- With a Core older than ADR 0039 the version choice says it is not available, and the token shows an error; the rest works.
- Downgrade and a download percentage wait for the Player team (`docs/media-workspace/player/plan-device-detail-modal.md`).
