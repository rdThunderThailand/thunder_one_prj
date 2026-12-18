# 0140 — Canvas Output is set on the Channel editor and shown on All devices

Status: accepted (2026-12-18, owner; ClickUp `14ynqxzq8at`)
**Workspace:** media
**Builds on:** ADR 0074 (one Channel = one Player), ADR 0028 §11 (All devices page)
**Needs:** Thunder_Core migration `20261218093000_device_canvas_output.sql` (PR #598)

## Context

A customer's Windows Player drives two displays and must draw the Canvas on the second one, from a chosen
corner. The Windows Player team built the Player side (`layout.output = {display_device_name, x_px, y_px}`)
and waits for Core to send it. Core stores the setting **per Player device**, never per Channel or Program,
and returns it as a `canvas` block on `GET /media/screens/{id}` and on each All devices row:
`{ output | null, supported, local_override, displays[] }`. `PUT` / `DELETE
/media/screens/{id}/canvas-output` set and clear it. Android does not support it.

Media Workspace has no screen or device detail page; under ADR 0074 the Channel is where an operator meets
its one Player.

## Decision

1. **Set it on the Channel editor** (`/media-workspace/channels/{id}/edit`), as section 4 *Canvas Output*,
   for the Player the editor has picked. Choices: Automatic (clears the setting), a display the Player
   reported, Primary display, a saved name the Player no longer reports, or Whole desktop (absolute X/Y).
   X/Y are whole int32 pixels and may be negative.
2. **Save changes saves it**, after the Channel PATCH, as a second call, because the setting belongs to the
   Player and not the Channel. When the Channel saves and the canvas call fails, the editor stays open and
   says so; nothing is rolled back.
3. **The Channel rail shows one read-only line** (`Canvas output`), and **All devices shows a read-only
   column** for the super admin, with the same summary and whether the Player supports it.
4. The section hides itself when Core sends no `canvas` block (an older Core). It warns, never blocks, when
   the Player has not declared support, when a technician overrides it at the device, and when the Canvas
   would start or run off the chosen display; Core does not check the display inventory either.
5. The create wizard does not offer it: a new Channel's Player reports its displays only after it runs.

## Options not chosen

- **Edit it in the Channel rail.** The rail is read-only everywhere else; one form there needs its own Save,
  state and errors.
- **Edit it on All devices.** That page is super-admin only and across tenants; the customer's own operator
  could not set it.
- **Store it on the Channel.** The Player is what has displays; moving a Player to another Channel would
  otherwise lose or misapply it.

## Consequences

- A Player moved to another Channel keeps its canvas output.
- The OutputMappingTable still shows placeholder output names; it could later use the reported display names.
