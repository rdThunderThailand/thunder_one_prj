/** Run: node src/features/media-workspace/compositions/zone-bindings.check.mts */
import assert from "node:assert/strict";
import {
  DEFAULT_ZONE_PLAYBACK,
  appendPickedAssets,
  applyPlaybackToAll,
  bindingsFromCompositionZones,
  defaultBinding,
  durationEditKey,
  findUnboundZoneIds,
  isComplete,
  keepStoredIds,
  remapZoneBindings,
  reorderAssetItem,
  toCompositionUpsertPayload,
  toSetZonesPayload,
  playsUntilScheduleEnds,
  totalZoneDurationSeconds,
  withIdempotencyKeys,
  withZonePlayModes,
  type ZoneBindingDraft,
} from "./zone-bindings.ts";
import type { CompositionZone } from "./types/index.ts";

const zones = ["zone-main", "zone-side"];
const bindings: ZoneBindingDraft[] = [
  {
    layoutZoneId: "zone-main",
    source: "playlist",
    playlistId: "playlist-main",
    assetItems: [],
    playback: { playMode: "sequential", repeat: "loop", startFrom: "first", mediaFit: "fit", muted: false },
  },
  {
    layoutZoneId: "zone-side",
    source: "assets",
    playlistId: "playlist-side-implicit",
    assetItems: [
      { media_asset_id: "image-1", duration_seconds: 10, transition: "fade" },
      { media_asset_id: "video-1", duration_seconds: null, transition: "cut" },
    ],
    playback: { playMode: "shuffle", repeat: "once", startFrom: "resume", mediaFit: "fill", muted: true },
  },
];

// --- findUnboundZoneIds / isComplete ---------------------------------------

assert.deepEqual(findUnboundZoneIds(zones, bindings), []);
assert.deepEqual(findUnboundZoneIds(zones, bindings.slice(0, 1)), ["zone-side"]);
assert.equal(isComplete(zones, bindings), true);
assert.equal(isComplete(zones, bindings.slice(0, 1)), false);
assert.equal(isComplete([], []), false, "an empty Layout is never 'complete'");

// Picked assets count as bound in the editor; Save resolves their inline Playlist id before payload.
const unsavedAssetsBinding: ZoneBindingDraft = {
  layoutZoneId: "zone-side",
  source: "assets",
  playlistId: null,
  assetItems: [{ media_asset_id: "image-1", duration_seconds: 10, transition: "cut" }],
  playback: { playMode: "sequential", repeat: "loop", startFrom: "first", mediaFit: "fit", muted: false },
};
assert.deepEqual(findUnboundZoneIds(zones, [bindings[0]!, unsavedAssetsBinding]), []);

// The media drawer appends in selection order, skips an existing asset, and switches source.
assert.deepEqual(
  appendPickedAssets({
    ...bindings[0]!,
    assetItems: [{ media_asset_id: "image-1", duration_seconds: 10, transition: "cut" }],
  }, [
    { id: "image-1", durationSeconds: 10 },
    { id: "image-1", durationSeconds: 10 },
    { id: "video-1", durationSeconds: null },
  ]),
  {
    ...bindings[0],
    source: "assets",
    playlistId: null,
    playlistName: undefined,
    assetItems: [
      { media_asset_id: "image-1", duration_seconds: 10, transition: "cut" },
      { media_asset_id: "video-1", duration_seconds: null, transition: "cut" },
    ],
  },
);

const reordered = reorderAssetItem(bindings[1]!, "video-1", 0);
assert.deepEqual(reordered.assetItems.map((item) => item.media_asset_id), ["video-1", "image-1"]);
assert.equal(reorderAssetItem(reordered, "video-1", 0), reordered, "dropping in place keeps the same draft");

// --- totalZoneDurationSeconds ----------------------------------------------

assert.equal(totalZoneDurationSeconds(bindings[1]!, { "video-1": 42 }, {}), 52);
assert.equal(totalZoneDurationSeconds(bindings[0]!, {}, { "playlist-main": 75 }), 75);
assert.equal(totalZoneDurationSeconds(bindings[0]!, {}, {}), 0, "an unresolved Playlist duration is 0, not undefined");
// #326: an inline Playlist is missing from the library list, so its duration comes from the
// items the editor read on open — item duration first, then the asset's own length.
const inlineItems = { "playlist-main": [
  { media_asset_id: "image-1", position: 0, duration_seconds: 10 },
  { media_asset_id: "video-1", position: 1, duration_seconds: null },
] };
assert.equal(totalZoneDurationSeconds(bindings[0]!, { "video-1": 42 }, {}, inlineItems), 52);
assert.equal(totalZoneDurationSeconds(bindings[0]!, {}, { "playlist-main": 75 }, inlineItems), 75, "the library total wins when present");

// --- playsUntilScheduleEnds (ADR 0020) --------------------------------------

const live = { media_asset_id: "live-1", duration_seconds: 120 };
const image = { media_asset_id: "image-1", duration_seconds: 10 };
const kinds = { "live-1": "web", "image-1": "image" } as const;
const zoneWith = (assetItems: ZoneBindingDraft["assetItems"]) => ({ ...bindings[1]!, assetItems });
assert.equal(playsUntilScheduleEnds(zoneWith([live]), kinds), true, "an edited duration does not bound a lone live");
assert.equal(playsUntilScheduleEnds(zoneWith([live, image]), kinds), false, "next to another item it plays its duration");
assert.equal(playsUntilScheduleEnds(zoneWith([image]), kinds), false);
assert.equal(playsUntilScheduleEnds(bindings[0]!, kinds, { "playlist-main": [live] }), true, "a saved Zone reopens bound to a Playlist");
assert.equal(playsUntilScheduleEnds(bindings[0]!, kinds), false, "items not read yet");

// --- toSetZonesPayload -------------------------------------------------------

assert.deepEqual(toSetZonesPayload(zones, bindings), {
  zones: [
    {
      layout_zone_id: "zone-main",
      playlist_id: "playlist-main",
      playback: { play_mode: "sequential", repeat: "loop", start_from: "first", media_fit: "fit", muted: false },
    },
    {
      layout_zone_id: "zone-side",
      playlist_id: "playlist-side-implicit",
      playback: { play_mode: "shuffle", repeat: "once", start_from: "resume", media_fit: "fill", muted: true },
    },
  ],
});

// An unbound Zone is simply absent — draft may be saved incomplete (ADR 0049 §6), never throws.
assert.deepEqual(toSetZonesPayload(zones, bindings.slice(0, 1)), {
  zones: [
    {
      layout_zone_id: "zone-main",
      playlist_id: "playlist-main",
      playback: { play_mode: "sequential", repeat: "loop", start_from: "first", media_fit: "fit", muted: false },
    },
  ],
});
assert.deepEqual(toSetZonesPayload(zones, []), { zones: [] });

// --- toCompositionUpsertPayload ----------------------------------------------

assert.deepEqual(toCompositionUpsertPayload("  My Composition  ", "layout-1"), {
  name: "My Composition",
  layout_id: "layout-1",
});

// --- bindingsFromCompositionZones --------------------------------------------

const serverZones: CompositionZone[] = [
  {
    layout_zone_id: "zone-main",
    position: 0,
    name: "Main",
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    playlist_id: "playlist-main",
    // ADR 0064 §6: saved before the migration — no media_fit/muted key at all.
    playback: { play_mode: "shuffle", repeat: "once", start_from: "resume" },
  },
  {
    layout_zone_id: "zone-side",
    position: 1,
    name: "Ticker",
    x: 0,
    y: 0,
    width: 20,
    height: 20,
    playlist_id: null,
    playback: null,
  },
];

// A pre-ADR-0064 row hydrates media_fit "fit" and — deliberately unlike a brand-new Zone's
// `true` — muted false, so opening and re-saving an old Composition never silences it.
assert.deepEqual(bindingsFromCompositionZones(serverZones), [
  {
    layoutZoneId: "zone-main",
    source: "playlist",
    playlistId: "playlist-main",
    assetItems: [],
    playback: { playMode: "shuffle", repeat: "once", startFrom: "resume", mediaFit: "fit", muted: false },
  },
]);
assert.deepEqual(findUnboundZoneIds(["zone-main", "zone-side"], bindingsFromCompositionZones(serverZones)), ["zone-side"]);

// A row saved after the migration hydrates its own explicit media_fit/muted instead of the legacy default.
const serverZoneWithFit: CompositionZone[] = [{
  ...serverZones[0]!,
  playback: { play_mode: "shuffle", repeat: "once", start_from: "resume", media_fit: "fill", muted: true },
}];
assert.deepEqual(bindingsFromCompositionZones(serverZoneWithFit)[0]!.playback, {
  playMode: "shuffle", repeat: "once", startFrom: "resume", mediaFit: "fill", muted: true,
});

console.log("zone-bindings.check.mts — all assertions passed");

// remapZoneBindings — ticket 25. A blank canvas or a copied preset holds client-minted Zone
// ids until media_layout_upsert has run; losing this remap silently unbinds every Zone the
// operator just filled, and nothing else in the save path would notice.
const lz = (id: string | undefined, position: number) =>
  ({ id, position, name: `Zone ${position}`, x: 0, y: position * 10, width: 100, height: 10 });
const draft = (layoutZoneId: string): ZoneBindingDraft => ({
  layoutZoneId, source: "assets", playlistId: null, assetItems: [], playback: { ...DEFAULT_ZONE_PLAYBACK },
});
const clientZones = [lz("client-a", 0), lz("client-b", 1)];
const savedZones = [lz("db-a", 0), lz("db-b", 1)];

assert.deepEqual(
  remapZoneBindings([draft("client-a"), draft("client-b")], clientZones, savedZones).map((b) => b.layoutZoneId),
  ["db-a", "db-b"],
);
// An id with no positional counterpart is left alone, not dropped or blanked.
assert.deepEqual(
  remapZoneBindings([draft("unknown")], clientZones, savedZones).map((b) => b.layoutZoneId),
  ["unknown"],
);
// Fewer targets than sources: the unmatched binding must not steal a neighbour's id.
assert.deepEqual(
  remapZoneBindings([draft("client-a"), draft("client-b")], clientZones, [lz("db-a", 0)]).map((b) => b.layoutZoneId),
  ["db-a", "client-b"],
);
// A source Zone with no id of its own contributes no mapping.
assert.deepEqual(
  remapZoneBindings([draft("db-b")], [lz(undefined, 0), lz("client-b", 1)], savedZones).map((b) => b.layoutZoneId),
  ["db-b"],
);
// Everything except layoutZoneId survives untouched.
const bound: ZoneBindingDraft = { ...draft("client-a"), source: "playlist", playlistId: "p1", playlistName: "News" };
assert.deepEqual(remapZoneBindings([bound], clientZones, savedZones)[0], { ...bound, layoutZoneId: "db-a" });

console.log("zone-bindings.check.mts — remap assertions passed");

// --- applyPlaybackToAll — ticket 27's "Apply to All Zones" -------------------

const newPlayback = { playMode: "shuffle", repeat: "once", startFrom: "resume", mediaFit: "stretch", muted: true } as const;

// An already-bound Zone keeps its content, only playback changes.
const applied = applyPlaybackToAll(zones, bindings, newPlayback);
assert.deepEqual(
  applied.find((b) => b.layoutZoneId === "zone-main"),
  { ...bindings[0], playback: newPlayback },
);
assert.deepEqual(
  applied.find((b) => b.layoutZoneId === "zone-side"),
  { ...bindings[1], playback: newPlayback },
);

// A Zone with no binding yet gets a placeholder carrying the playback and no content —
// `toSetZonesPayload` must still drop it, so applying does not fabricate a bound Zone.
const withUnbound = applyPlaybackToAll(["zone-main", "zone-unbound"], [bindings[0]!], newPlayback);
const placeholder = withUnbound.find((b) => b.layoutZoneId === "zone-unbound")!;
assert.deepEqual(placeholder, { ...defaultBinding("zone-unbound"), playback: newPlayback });
assert.deepEqual(toSetZonesPayload(["zone-main", "zone-unbound"], withUnbound).zones.map((z) => z.layout_zone_id), ["zone-main"]);

console.log("zone-bindings.check.mts — applyPlaybackToAll assertions passed");

// --- withIdempotencyKeys — ticket 28's retry safety -------------------------

const picked: ZoneBindingDraft = {
  ...defaultBinding("zone-main"), source: "assets",
  assetItems: [{ media_asset_id: "a1", duration_seconds: 10, transition: "cut" }],
};
const alreadySaved: ZoneBindingDraft = { ...picked, playlistId: "p1" };
const empty: ZoneBindingDraft = { ...defaultBinding("zone-side"), source: "assets" };

// Only a Zone whose picked assets still have to become a Playlist gets a key.
const keyed = withIdempotencyKeys([picked, alreadySaved, empty]);
assert.equal(typeof keyed[0]!.idempotencyKey, "string");
assert.equal(keyed[1]!.idempotencyKey, undefined);
assert.equal(keyed[2]!.idempotencyKey, undefined);

// The key survives a second pass, which is the whole point: a re-clicked Save after a partial
// failure must re-send the key the failed attempt used, not a fresh one.
const again = withIdempotencyKeys(keyed);
assert.equal(again, keyed, "nothing left to mint — the same array comes back, so no state churn");
assert.equal(again[0]!.idempotencyKey, keyed[0]!.idempotencyKey);

// Nothing to do at all is also identity.
const nothingToMint = [alreadySaved, empty];
assert.equal(withIdempotencyKeys(nothingToMint), nothingToMint);

// withZonePlayModes (#199): only the named Zones change, and only their play mode.
{
  const custom = {
    ...DEFAULT_ZONE_PLAYBACK,
    repeat: "once" as const,
    startFrom: "resume" as const,
    mediaFit: "fill" as const,
    muted: true,
  };
  const before: ZoneBindingDraft[] = [
    { layoutZoneId: "zone-main", source: "playlist", playlistId: "pl-1", assetItems: [], playback: custom },
    { layoutZoneId: "zone-side", source: "playlist", playlistId: "pl-2", assetItems: [], playback: { ...custom, playMode: "shuffle" } },
  ];
  const after = withZonePlayModes(before, { "zone-main": "shuffle", "zone-gone": "shuffle" });
  assert.deepEqual(after[0].playback, { ...custom, playMode: "shuffle" }); // mode changed, nothing else
  assert.deepEqual(after[1], before[1]); // untouched Zone is deep-equal
  assert.equal(after.length, 2); // a key with no binding is ignored, not appended
  assert.equal(before[0].playback.playMode, "sequential"); // input not mutated
}

// ADR 0087 §1: an undo keeps the ids a save stored, but never binds an empty Zone to a Playlist.
{
  const item = { media_asset_id: "a1", duration_seconds: null, transition: "cut" as const };
  const stored: ZoneBindingDraft = { layoutZoneId: "z", source: "assets", playlistId: "pl-inline", idempotencyKey: "key-1", assetItems: [item], playback: DEFAULT_ZONE_PLAYBACK };
  const older: ZoneBindingDraft = { ...stored, playlistId: null, idempotencyKey: undefined, assetItems: [item, { ...item, media_asset_id: "a2" }] };
  const [kept] = keepStoredIds([older], [stored]);
  assert.equal(kept.playlistId, "pl-inline");
  assert.equal(kept.idempotencyKey, "key-1");
  assert.equal(kept.assetItems.length, 2); // content itself is restored
  const [empty] = keepStoredIds([{ ...older, assetItems: [] }], [stored]);
  assert.equal(empty.playlistId, null); // an empty Zone is not bound to the stored Playlist
  assert.equal(empty.idempotencyKey, "key-1");
  const picked: ZoneBindingDraft = { ...stored, source: "playlist", playlistId: "pl-picked", idempotencyKey: undefined, assetItems: [] };
  assert.deepEqual(keepStoredIds([picked], [stored]), [picked]); // a picked Playlist is restored as it was
  assert.deepEqual(keepStoredIds([older], []), [older]); // no current binding, nothing to keep
}

// ADR 0087 §2: typing a duration is one continuous edit; any other binding change is not.
{
  const img = (id: string, seconds: number) => ({ media_asset_id: id, duration_seconds: seconds, transition: "cut" as const });
  const base: ZoneBindingDraft = { layoutZoneId: "z", source: "assets", playlistId: null, assetItems: [img("a", 10), img("b", 5)], playback: DEFAULT_ZONE_PLAYBACK };
  assert.equal(durationEditKey(base, { ...base, assetItems: [img("a", 12), img("b", 5)] }), "duration:z:a");
  assert.equal(durationEditKey(base, { ...base, assetItems: [img("b", 5), img("a", 10)] }), null); // reorder
  assert.equal(durationEditKey(base, { ...base, assetItems: [img("a", 10)] }), null); // remove
  assert.equal(durationEditKey(base, { ...base, playback: { ...base.playback, muted: false } }), null); // setting
  assert.equal(durationEditKey(undefined, base), null);
}

console.log("zone-bindings.check.mts — withIdempotencyKeys assertions passed");
