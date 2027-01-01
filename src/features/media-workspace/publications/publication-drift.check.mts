/** Run: node src/features/media-workspace/publications/publication-drift.check.mts */
import assert from "node:assert/strict";
import { newScreenDrift, publicationDrift, type PublicationDriftCheck } from "./publication-drift.ts";

const PUBLISHED_AT = "2026-08-27T09:00:00.000Z";

/** A composition Publication's drift check always has non-null composition/layout objects —
 *  narrower than `PublicationDriftCheck` so the mutation-based tests below don't need null
 *  assertions on every line. */
type SettledDrift = PublicationDriftCheck & {
  composition_revision: NonNullable<PublicationDriftCheck["composition_revision"]>;
  layout_updated_at: NonNullable<PublicationDriftCheck["layout_updated_at"]>;
};

/** What a Publication published a moment ago looks like: every recorded value equals its live one. */
function settled(): SettledDrift {
  return {
    composition_revision: { recorded: 3, live: 3 },
    layout_updated_at: { recorded: PUBLISHED_AT, live: PUBLISHED_AT },
    zones: [
      { zone_name: "Main", playlist_name: "Promos", recorded_revision: 7, live_revision: 7 },
      { zone_name: "Ticker", playlist_name: "Menu", recorded_revision: 2, live_revision: 2 },
    ],
  };
}

// --- no drift ---------------------------------------------------------------

assert.deepEqual(publicationDrift({ status: "active", drift_check: settled() }), []);

// --- each level separately --------------------------------------------------

const compositionEdited = settled();
compositionEdited.composition_revision.live = 4;
assert.deepEqual(publicationDrift({ status: "active", drift_check: compositionEdited }), [
  { level: "composition" },
]);

const layoutEdited = settled();
layoutEdited.layout_updated_at.live = "2026-08-27T10:15:00.000Z";
assert.deepEqual(publicationDrift({ status: "active", drift_check: layoutEdited }), [
  { level: "layout" },
]);

// Level three: an item edited in the Playlist one Zone points at. This is the level a two-level
// check would miss, and the change an operator makes most often (ADR 0049 §11).
const playlistEdited = settled();
playlistEdited.zones[1].live_revision = 3;
assert.deepEqual(publicationDrift({ status: "active", drift_check: playlistEdited }), [
  { level: "playlist", zoneName: "Ticker", playlistName: "Menu" },
]);

// --- all three at once ------------------------------------------------------

const everythingEdited = settled();
everythingEdited.composition_revision.live = 4;
everythingEdited.layout_updated_at.live = "2026-08-27T10:15:00.000Z";
everythingEdited.zones[0].live_revision = 8;
everythingEdited.zones[1].live_revision = 3;
assert.deepEqual(publicationDrift({ status: "active", drift_check: everythingEdited }), [
  { level: "composition" },
  { level: "layout" },
  { level: "playlist", zoneName: "Main", playlistName: "Promos" },
  { level: "playlist", zoneName: "Ticker", playlistName: "Menu" },
]);

// --- a Publication with no drift_check is never flagged ----------------------

assert.deepEqual(publicationDrift({ status: "active", drift_check: null }), []);
assert.deepEqual(publicationDrift({ status: "active" }), []);

// --- a flat Publication on a library Playlist (ADR 0049 amendment 2026-12-09) -

// Its one implicit Zone has no name. `0` is the backfill's "did not match the live Playlist".
function flat(recorded_revision: number | null): PublicationDriftCheck {
  return {
    composition_revision: null,
    layout_updated_at: null,
    zones: [{ zone_name: null, playlist_name: "Promos", recorded_revision, live_revision: 5 }],
  };
}
const flatFinding = [{ level: "playlist", zoneName: null, playlistName: "Promos" }];
assert.deepEqual(publicationDrift({ status: "active", drift_check: flat(4) }), flatFinding);
assert.deepEqual(publicationDrift({ status: "active", drift_check: flat(0) }), flatFinding);
assert.deepEqual(publicationDrift({ status: "active", drift_check: flat(5) }), []);
assert.deepEqual(publicationDrift({ status: "active", drift_check: flat(null) }), []);

// --- a Publication that is not active is not flagged ------------------------

assert.deepEqual(publicationDrift({ status: "draft", drift_check: everythingEdited }), []);
assert.deepEqual(publicationDrift({ status: "cancelled", drift_check: everythingEdited }), []);

// --- a snapshot predating the drift columns never flags ---------------------

const legacySnapshot = settled();
legacySnapshot.composition_revision.recorded = null;
legacySnapshot.layout_updated_at.recorded = null;
legacySnapshot.zones = [
  { zone_name: "Main", playlist_name: "Promos", recorded_revision: null, live_revision: 7 },
];
assert.deepEqual(publicationDrift({ status: "active", drift_check: legacySnapshot }), []);

// --- group membership drift (ADR 0074 §6) ------------------------------------

// The backend only lists a Group here when it actually changed — every entry is drift.
const groupAdded = settled();
groupAdded.groups = [
  { group_id: "g1", name: "All Restaurant Screens", added: [{ channel_id: "c3", name: "CH-003" }], removed: [] },
];
assert.deepEqual(publicationDrift({ status: "active", drift_check: groupAdded }), [
  { level: "group", groupName: "All Restaurant Screens", added: ["CH-003"], removed: [] },
]);

const groupRemoved = settled();
groupRemoved.groups = [
  { group_id: "g1", name: "All Restaurant Screens", added: [], removed: [{ channel_id: "c1", name: "CH-001" }] },
];
assert.deepEqual(publicationDrift({ status: "active", drift_check: groupRemoved }), [
  { level: "group", groupName: "All Restaurant Screens", added: [], removed: ["CH-001"] },
]);

// A flat Publication's snapshot carries `composition_revision`/`layout_updated_at` as `null`
// outright (not `{recorded: null, live: null}` — the SQL only builds that object when the
// Publication has a Composition), but can still drift on Group membership alone (ADR 0074 §6 —
// `drift_check` is non-null when the snapshot has Group provenance rows even with no
// Composition). A prior version of this function crashed here reading `.recorded` off `null`
// (caught by browser verification of ticket 12, not by a stale test using the wrong shape).
const flatWithGroupDrift: PublicationDriftCheck = {
  composition_revision: null,
  layout_updated_at: null,
  zones: [],
  groups: [
    { group_id: "g2", name: "Bangkok F&B", added: [{ channel_id: "c9", name: "CH-009" }], removed: [] },
  ],
};
assert.deepEqual(publicationDrift({ status: "active", drift_check: flatWithGroupDrift }), [
  { level: "group", groupName: "Bangkok F&B", added: ["CH-009"], removed: [] },
]);

// No `groups` key at all (a Publication with no Group intent) is not drift.
assert.deepEqual(publicationDrift({ status: "active", drift_check: settled() }), []);

// --- a Channel whose deleted screen was replaced after publishing -----------

const channelOn = (id: string, groupIds: string[] = [], isActive = true) => [{ id, channel: id, player: "P", isActive, groupIds }];
const boundLater = new Map([
  ["sent", channelOn("c-sent")],
  ["new-direct", channelOn("c-direct")],
  ["new-group", channelOn("c-group", ["g1"])],
  ["added", channelOn("c-added", ["g1"])],
  ["draft", channelOn("c-draft", ["g1"], false)],
  ["other", channelOn("c-other")],
]);
const live = {
  status: "active",
  targets: [{ device_id: "sent" }],
  publication_targets: [
    { target_type: "channel", channel_id: "c-sent" },
    { target_type: "channel", channel_id: "c-direct" },
    { target_type: "group", group_id: "g1" },
  ],
  drift_check: {
    ...flatWithGroupDrift,
    groups: [{ group_id: "g1", name: "G", added: [{ channel_id: "c-added", name: "c-added" }], removed: [] }],
  },
} as unknown as Parameters<typeof newScreenDrift>[0];
assert.deepEqual(newScreenDrift(live, boundLater), [
  { level: "screen", channelName: "c-direct" },
  { level: "screen", channelName: "c-group" },
]);
assert.deepEqual(newScreenDrift(live, null), [], "not loaded yet");
assert.deepEqual(newScreenDrift({ ...live, status: "cancelled" }, boundLater), []);

console.log("publication-drift.check.mts OK");
