# 0080 — Published Programs are edited in place, without a draft revision

Status: accepted (2026-09-30, grilling session on the Program redesign mockups in `docs/media-workspace/program/figma-mockup/`, then review round 1). Extends ADR 0053 (republish in place) and ADR 0078 (Publish Changes). Plan: `docs/media-workspace/program/plan-program-redesign.md`.

## Context

The Program redesign adds an Edit page for any Program, including a Live one (mockup 03/04: Save, Publish, "Changes will be applied after publishing"). Today every write RPC (`media_publication_upsert`, `_set_content`, `_set_schedule`) raises `only draft publications can be edited`; the only way to touch a published Program is `media_publication_republish`, which re-snapshots content but keeps name, targets, schedule and priority frozen. The mockup also contradicts itself: mockup 02's "Actions by Status" makes Live view-only, while 03/04 edit a Live Program.

## Decision

1. **Draft** keeps today's behaviour: Save writes the draft, Publish activates it.
2. **Scheduled and Live** have no Save. The Edit page holds the operator's changes in page state and offers one action, **Publish changes**, behind the review/confirm modal (mockup 04 #6). It calls one new RPC, `media_publication_update_published`, built the way `media_publication_republish` already is — no new validation code:
   1. lock the Publication row and check `expected_revision`;
   2. refuse unless stored status is `active` **and** effective status is not `ended` (see 4);
   3. set status to `draft` (never observable outside the transaction);
   4. call the existing `media_publication_upsert` / `_set_content` / `_set_schedule` for the changed parts — they validate and bump `revision`;
   5. call `media_publication_activate`, which snapshots and creates the new Publish Job.
   The old snapshot keeps airing until the transaction commits. Leaving the page with unpublished changes shows the Discard dialog (mockup 04 #1).
3. Because it runs `activate`, every activation guard applies unchanged — tenant ownership, schedule conflicts by priority (ADR 0068), Layout/Channel geometry confirmation (ADR 0079), quarantined assets. A target removed by the edit stops receiving the Program on its next poll; the confirm modal states "will stop playing on N channels". **This depends on the poll fix below.**
4. **Ended is read-only.** `update_published` refuses effective status `ended` (stored `active` with `ends_at` in the past — `republish`'s `v_status <> 'active'` guard alone lets it through). To air an ended Program again, Duplicate it.
5. **Delete** is a real delete only for Draft — `media_publication_delete` already refuses anything else ("cancel the publication instead"), so this is FE button mapping only. Scheduled and Live get **End program** (the existing irreversible `media_publication_cancel`) with a confirm step; Ended has no delete. Hard-deleting an aired Program would destroy its snapshots and Playback Proof.
6. **Playback pattern stays owned by the Playlist** (ADR 0062). The Edit Schedule modal may change the bound Playlist's `play_mode` (sequential/shuffle) only, with a warning naming the Playlist and the number of Programs that use it (the existing `affected-programs` read). The write lands on the Playlist when this page saves or publishes; Publish changes re-snapshots **this Program only** — other affected Programs follow ADR 0078 as before. Repeat single item, item duration, respect item duration and sync to channel time render disabled; the whole section is disabled when the content is a Layout ("set per Zone").

### Prerequisite: the poll must follow the newest Job

`media_job_poll` (live `develop` definition, 2026-09-30) filters `WHERE pjt.device_id = v_asset_id` **before** `DISTINCT ON (pub.id) ORDER BY pj.created_at DESC`, so it picks the newest Job *that still targets this device*. A device dropped from the newest Job falls back to an older Job and keeps playing the old snapshot until the schedule ends or the Program is cancelled; neither `activate` nor `republish` closes older Jobs. The same fault already affects Channel Group membership changes followed by republish (ADR 0074) and Publish Changes (ADR 0078).

Fix: the poll selects the newest Job per Publication first, then requires this device to be among that Job's targets — the definition `media_core.media_asset_on_air` already uses. No new state, no backfill. Ships before `update_published` (plan BE-0).

Companion guard (added 2026-09-30, Thunder_Core #134): `media_publication_activate` refuses when the Targets resolve to no device. Its only check was "at least one `publication_targets` row", so a Channel or Group with no screen produced a Job with no targets; once the poll reads the newest Job only, that empty Job would silently take the Program off every screen. Refusing keeps the previous Job on air, since republish and Publish Changes run activate inside their own transaction. Rejected: accept with a warning the UI must confirm (extra FE flow for a Program that reaches no screen), or leave it (screens go dark without notice). The guard ships with or before the poll fix on prod.

### Display status (UI only)

The list and Edit page show five badges. None of them is stored or used in a guard; stored and derived lifecycle status (ADR 0004) is unchanged.

| Badge | Rule |
|---|---|
| Draft | stored `draft` |
| Publishing | `active`, inside an airing window, and the newest Job still has a target waiting for delivery on an **online** device (failed counts as finished; offline devices are not waited for), **or** no target is `playing` yet while one still waits on any device — due on screen but not there yet |
| Live | `active`, inside an airing window (`recurrence_matches` within `starts_at`–`ends_at`), and nothing waiting — airing right now |
| Scheduled | derived `scheduled` (not started — "Starts in 2 days"), **or** `active` between airings ("Next airing 06:00"); delivery progress does not change it |
| Ended | derived `ended` or stored `cancelled` |

Publishing shows a delivery fact in the lifecycle badge, which CONTEXT.md otherwise keeps apart ("the two status vocabularies never merge"). It is accepted as presentation only; offline and failed targets are shown separately in the Deployment column, never by holding the badge. Because Live and Scheduled depend on the time of day, filtering by badge changes with the clock. Paused is out of scope (no pause/resume exists).

Precise rules (added 2026-09-30, settling BE-1; revised after review the same day):

- **Computed in SQL** by one helper, `media_core.publication_display_status(...)`, next to `publication_effective_status`. The list RPC filters, counts and pages on it; the Edit page reads the same helper later, so the rule lives in one place. Routes stay thin (`zod` + `callMedia`), like every other Core route.
- **Window** comes from `publication_playback_window(...).state`: `open` → Live or Publishing, `before` or `between` → Scheduled, `ended` → Ended. A `NULL` window (no `starts_at`) counts as `open`, matching `publication_effective_status`, which treats a missing start as active. Next airing is its `next_opens_at`.
- **Waiting for delivery** is checked only while the window is `open`: a newest-Job target with status `pending`, `downloading` or `delivered` (not yet `playing`; `failed` counts as finished) on a device where `media_core.channel_device_health(last_heartbeat_at) <> 'offline'` (the existing 5-minute helper; `warning` counts as online).
- **Amendment 2026-11-12 (hotfix, Core migration `20261112113935`)**: waiting is also true when no newest-Job target is `playing` and at least one is still `pending`, `downloading` or `delivered`, whatever its device health. Skipping offline devices was meant to keep one dead screen from holding the badge while the others air; with every target offline it showed Live for a Program that was on no screen (prod `pboss (12 Nov 1.35PM)`, its only target offline). Partly offline still reads Live. All targets `failed` with none playing still reads Live; not settled here.
- **Amendment 2026-12-25 (web, CU-14ynqxzrqya)**: an active Program whose last round is over stays `scheduled` in Core until `ends_at` passes (window `between`, `next_opens_at` null). The web reads it as Ended where it fetches Programs (`withEndedWhenNoRoundLeft`), so the badge, the row actions and read-only Edit follow. The list's badge filter and `counts_by_status` are still Core's and count it as Scheduled until `publication_display_status` covers the case.
- **Precedence**: Draft → Ended → Publishing → Live → Scheduled. ADR 0104 adds Failed between Publishing and Live.

Why the window gate: the player in use today sends no download report, so on prod a target goes straight from `pending` to `playing` (2026-09-30: 29 `playing`, 7 `pending`, no `delivered` or `downloading`). A delivery-only rule would hold every Program activated ahead of its start, or outside its daily window, on Publishing until it airs. Gated on the window, the badge means "due on screen but not there yet" and stays correct once players do report `delivered`, since a delivered target that is not `playing` yet still counts as waiting. Delivery ahead of the start is still visible in the Deployment column.

Rejected for BE-1: computing badges in the route (fetch every row, filter in Node — breaks the thin-route pattern and makes `total`/counts drift from the page) or in the browser (ships every row's delivery on each load; the plan already puts filters on the server); keeping the delivery-only rule and waiting for players to send download reports (`delivered`) first (blocks BE-1 on player work with no date).

## Considered options

- **Live is view-only; edit = Duplicate into a new Draft** (mockup 02). Zero backend work, but the Edit page — the centre of the redesign — would only ever open for Drafts.
- **Draft revision of a Live Program** (Save stores a pending copy, Publish swaps it in). Matches mockup 03 exactly, but every reader of a Program would have to know about two versions. Rejected until someone needs to park unpublished edits on a Live Program.
- **Close older Jobs' targets on activate** instead of fixing the poll. Needs a new column and handling of existing rows. Rejected for the poll-side fix.

## Consequences

- A Live Program can change targets and schedule in place, keeping its id; history of what aired stays in the snapshots, not in the Program row.
- Two operators editing the same Live Program: the second Publish changes is refused on `expected_revision`. `activate`, `republish`, `cancel` and `playlist_publish_changes` do not bump `revision`, so a page left open after the Program was ended is stopped by the status guard (4), not by the revision check.
