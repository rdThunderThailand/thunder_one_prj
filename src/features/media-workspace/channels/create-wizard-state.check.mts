/** Run: node src/features/media-workspace/channels/create-wizard-state.check.mts */
import assert from "node:assert/strict";
import {
  DEFAULT_CREATE_CHANNEL_DRAFT,
  canvasResolutionFor,
  draftFromChannel,
  geometryMismatch,
  resolutionError,
  step1Valid,
  toCreateChannelPayload,
  toUpdateChannelPayload,
  withAutoMappedScreens,
  withoutPlayer,
  withPlayer,
} from "./create-wizard-state.ts";
import type { ChannelDetail } from "./types/index.ts";

assert.equal(step1Valid(DEFAULT_CREATE_CHANNEL_DRAFT), false);
assert.equal(step1Valid({ ...DEFAULT_CREATE_CHANNEL_DRAFT, name: "  " }), false);
assert.equal(step1Valid({ ...DEFAULT_CREATE_CHANNEL_DRAFT, name: "Cafe Menu Board" }), true);

// Single mode: no screens, canvas = the picked resolution directly.
assert.deepEqual(withAutoMappedScreens(DEFAULT_CREATE_CHANNEL_DRAFT).screens, []);
assert.equal(canvasResolutionFor(DEFAULT_CREATE_CHANNEL_DRAFT), "1920x1080");

// Multi mode: Auto Map seeds 1×3 = 3 screens; canvas is the derived total.
const multiDraft = withAutoMappedScreens({
  ...DEFAULT_CREATE_CHANNEL_DRAFT,
  displayMode: "multi",
  arrangementKey: "1x3",
});
assert.equal(multiDraft.screens.length, 3);
assert.equal(canvasResolutionFor(multiDraft), "5760x1080");

// Payload: single sends expected_resolution, no display_config.
const singlePayload = toCreateChannelPayload({ ...DEFAULT_CREATE_CHANNEL_DRAFT, playerId: "player-1", name: "Cafe" });
assert.equal(singlePayload.expected_resolution, "1920x1080");
assert.equal(singlePayload.display_config, null);
assert.equal(singlePayload.player_id, "player-1");

// Payload: multi sends display_config, no expected_resolution (server derives it).
const multiPayload = toCreateChannelPayload({ ...multiDraft, playerId: "player-1", name: "Cafe" });
assert.equal(multiPayload.expected_resolution, null);
assert.equal(multiPayload.display_config?.screens.length, 3);
assert.equal(multiPayload.display_config?.arrangement.cols, 3);

// Empty description trims to null, not "".
assert.equal(
  toCreateChannelPayload({ ...DEFAULT_CREATE_CHANNEL_DRAFT, playerId: "player-1", name: "Cafe", description: "  " })
    .description,
  null,
);

// ADR 0122 rule 4: a Channel may be saved with no Player yet (a Draft).
assert.equal(toCreateChannelPayload(DEFAULT_CREATE_CHANNEL_DRAFT).player_id, null);
assert.equal(withoutPlayer(withPlayer(DEFAULT_CREATE_CHANNEL_DRAFT, { id: "player-1", resolution: null })).playerId, null);

const portraitPlayer = {
  id: "player-1",
  name: "Lobby Player",
  orientation: "portrait" as const,
  resolution: "1080x1920",
};
const mismatchDraft = { ...DEFAULT_CREATE_CHANNEL_DRAFT, playerId: portraitPlayer.id, name: "Lobby" };
assert.match(geometryMismatch(mismatchDraft, portraitPlayer, "en") ?? "", /portrait/);
assert.match(
  geometryMismatch(mismatchDraft, { ...portraitPlayer, orientation: "landscape", resolution: "1920x1200" }, "en") ?? "",
  /1920x1200/,
);
assert.equal(geometryMismatch(mismatchDraft, { ...portraitPlayer, orientation: "landscape", resolution: "1920x1080" }, "en"), null);
assert.equal(geometryMismatch(mismatchDraft, { ...portraitPlayer, orientation: null, resolution: null }, "en"), null);
assert.equal(geometryMismatch({ ...mismatchDraft, displayMode: "multi" }, portraitPlayer, "en"), null);
// withPlayer: a single-screen Channel takes the Player's reported size, so there is nothing to confirm.
const picked = withPlayer(DEFAULT_CREATE_CHANNEL_DRAFT, portraitPlayer);
assert.equal(picked.screenResolution, "1080x1920");
assert.equal(geometryMismatch(picked, portraitPlayer, "en"), null);
assert.equal(withPlayer(DEFAULT_CREATE_CHANNEL_DRAFT, { ...portraitPlayer, resolution: null }).screenResolution, "1920x1080");
assert.equal(withPlayer({ ...DEFAULT_CREATE_CHANNEL_DRAFT, displayMode: "multi" }, portraitPlayer).screenResolution, "1920x1080");
assert.equal(toCreateChannelPayload(mismatchDraft, true).confirm_mismatch, true);
assert.equal(toCreateChannelPayload(mismatchDraft, false).confirm_mismatch, false);
assert.equal(toUpdateChannelPayload(mismatchDraft, 4, true).confirm_mismatch, true);

// toUpdateChannelPayload: same shape plus revision/overwrite.
const updatePayload = toUpdateChannelPayload({ ...DEFAULT_CREATE_CHANNEL_DRAFT, playerId: "player-1", name: "Cafe" }, 4);
assert.equal(updatePayload.expected_revision, 4);
assert.equal(updatePayload.overwrite, false);
assert.equal(updatePayload.player_id, "player-1");

function channelDetail(over: Partial<ChannelDetail> = {}): ChannelDetail {
  return {
    id: "ch-1",
    name: "Cafe Menu Board",
    description: "Menu display",
    lifecycle: "active",
    category: "dooh",
    channel_type: null,
    location: { id: "loc-1", name: "Main Restaurant" },
    player: { id: "player-1", name: "Player 01", code: "PLY-001", health: "online", last_heartbeat_at: null, orientation: "landscape", resolution: "1920x1080", sync_phase_error_ms: null, sync_loop_duration_seconds: null },
    health: "online",
    output_kind: "screen",
    display_config: null,
    groups: [],
    expected_orientation: "landscape",
    expected_resolution: "1920x1080",
    default_playlist: null,
    revision: 2,
    updated_at: "2026-09-14T00:00:00Z",
    created_at: "2026-08-01T00:00:00Z",
    blocking_programs: [],
    draft_programs: [],
    has_history: false,
    ...over,
  };
}

// draftFromChannel: single-screen.
const singleDraft = draftFromChannel(channelDetail());
assert.equal(singleDraft.displayMode, "single");
assert.equal(singleDraft.playerId, "player-1");
assert.equal(singleDraft.locationId, "loc-1");
assert.equal(singleDraft.screenResolution, "1920x1080");

for (const resolution of ["6912x700", "1440x900"]) {
  const customChannel = channelDetail({ expected_resolution: resolution });
  const customDraft = draftFromChannel(customChannel);
  assert.equal(customDraft.screenResolution, resolution);
  const renamedPayload = toUpdateChannelPayload({ ...customDraft, name: "Renamed Channel" }, customChannel.revision);
  assert.equal(renamedPayload.name, "Renamed Channel");
  assert.equal(renamedPayload.expected_resolution, resolution);
  assert.equal(renamedPayload.expected_revision, customChannel.revision);
  assert.equal(renamedPayload.display_config, null);
}

// A Channel with no stored resolution saves back as null unless the user picks one.
const unsetChannel = channelDetail({ expected_resolution: null, expected_orientation: null });
const unsetDraft = draftFromChannel(unsetChannel);
assert.equal(canvasResolutionFor(unsetDraft), "");
assert.equal(toUpdateChannelPayload({ ...unsetDraft, name: "Renamed" }, 2).expected_resolution, null);
assert.equal(toUpdateChannelPayload({ ...unsetDraft, screenResolution: "3840x2160" }, 2).expected_resolution, "3840x2160");
assert.equal(geometryMismatch(unsetDraft, portraitPlayer, "en"), null);
// Multi-screen needs a size, so it takes the default; going back to single-screen is still "not set".
const unsetMulti = withAutoMappedScreens({ ...unsetDraft, displayMode: "multi" });
assert.equal(unsetMulti.screens[0]?.resolution, "1920x1080");
assert.equal(canvasResolutionFor(unsetMulti), "5760x1080");
assert.equal(toUpdateChannelPayload(withAutoMappedScreens({ ...unsetMulti, displayMode: "single" }), 2).expected_resolution, null);

// Custom size: Core's limits, 10–99999 per side; an unfinished size is neither shown nor compared.
const sized = (screenResolution: string) => ({ ...DEFAULT_CREATE_CHANNEL_DRAFT, screenResolution });
for (const ok of ["", "256x78", "10x99999", "1920x1080"]) assert.equal(resolutionError(sized(ok)), null, ok);
for (const bad of ["256x7", "9x100", "0100x78", "0x"]) assert.equal(resolutionError(sized(bad)), "range", bad);
for (const partial of ["x", "256x", "x78"]) assert.equal(resolutionError(sized(partial)), "incomplete", partial);
assert.equal(canvasResolutionFor(sized("256x")), "");
assert.equal(geometryMismatch(sized("256x"), portraitPlayer, "en"), null);
assert.equal(toCreateChannelPayload(sized("256x78")).expected_resolution, "256x78");
const wide = withAutoMappedScreens({ ...sized("50000x128"), displayMode: "multi", arrangementKey: "1x3" });
assert.equal(resolutionError(wide), "total");
assert.equal(resolutionError({ ...wide, screenResolution: "256x128" }), null);
assert.match(geometryMismatch(mismatchDraft, portraitPlayer, "th") ?? "", /1920x1080 แนวนอน แต่ Lobby Player รายงานว่าเป็น 1080x1920 แนวตั้ง/);

// draftFromChannel: multi-screen, arrangement round-trips to the matching preset key.
const multiChannel = channelDetail({
  display_config: {
    mode: "multi",
    arrangement: { rows: 1, cols: 3 },
    screens: [
      { index: 1, resolution: "1920x1080", output: "Output 1" },
      { index: 2, resolution: "1920x1080", output: "Output 2" },
      { index: 3, resolution: "1920x1080", output: "Output 3" },
    ],
  },
  expected_resolution: "5760x1080",
});
const multiDraftFromChannel = draftFromChannel(multiChannel);
assert.equal(multiDraftFromChannel.displayMode, "multi");
assert.equal(multiDraftFromChannel.arrangementKey, "1x3");
assert.equal(multiDraftFromChannel.screens.length, 3);
const multiUpdate = toUpdateChannelPayload({ ...multiDraftFromChannel, name: "Renamed Multi Channel" }, multiChannel.revision);
assert.equal(multiUpdate.name, "Renamed Multi Channel");
assert.equal(multiUpdate.display_config?.mode, multiChannel.display_config?.mode);
assert.equal(multiUpdate.display_config?.arrangement.rows, multiChannel.display_config?.arrangement.rows);
assert.equal(multiUpdate.display_config?.arrangement.cols, multiChannel.display_config?.arrangement.cols);
assert.deepEqual(multiUpdate.display_config?.screens, multiChannel.display_config?.screens);
assert.equal(multiUpdate.expected_resolution, null);
assert.equal(multiUpdate.expected_revision, multiChannel.revision);

// draftFromChannel: Player-less Draft.
const draftChannel = channelDetail({ player: null, health: null });
assert.equal(draftFromChannel(draftChannel).playerId, null);

console.log("create-wizard-state.check.mts — all assertions passed");
