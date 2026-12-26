/** Run: node src/features/media-workspace/channels/now-playing.check.mts */
import assert from "node:assert/strict";
import {
  durationLabel,
  indexNowNextByChannel,
  nowPlayingAllNames,
  nowPlayingName,
  nowPlayingRemaining,
  nowPlayingThumbnail,
  nowPlayingUnconfirmed,
  nowPlayingWindow,
  withLiveHealth,
} from "./now-playing.ts";
import type { NowNextOccurrence, NowNextRow } from "../publications/now-next.ts";

const single: NowNextOccurrence = {
  occurrence_id: "occ-1",
  opens_at: "2026-09-14T12:00:00Z",
  closes_at: "2026-09-14T14:00:00Z",
  remaining_seconds: 4800, // 1h 20m
  priority: "normal",
  output_kind: "publication",
  publications: [{ id: "pub-1", name: "Lunch Menu Publication", publication_type: "playlist", content_name: "Lunch Menu", thumbnail_url: "https://cdn/lunch.jpg", content: { kind: "other", id: null, name: null } }],
  scheduled_now: true,
  playback_state: "confirmed",
  suppressed: [],
};

const merged: NowNextOccurrence = {
  ...single,
  occurrence_id: "occ-2",
  output_kind: "merged_loop",
  publications: [
    { id: "pub-1", name: "Lunch Menu Publication", publication_type: "playlist", content_name: "Lunch Menu", thumbnail_url: null, content: { kind: "other", id: null, name: null } },
    { id: "pub-2", name: "Promo Publication", publication_type: "playlist", content_name: "Promo Loop", content: { kind: "other", id: null, name: null } },
    { id: "pub-3", name: "Weather Publication", publication_type: "playlist", content_name: null, content: { kind: "other", id: null, name: null } },
  ],
};

const rows: NowNextRow[] = [
  {
    row_type: "channel",
    channel: { id: "channel-1", name: "Cafe Menu Board", location_name: null, output_kind: "screen", expected_resolution: null },
    device: null,
    devices: [],
    current: single,
    upcoming: [],
    suppressed_count: 0,
  },
  {
    row_type: "channel",
    channel: { id: "channel-2", name: "Idle Channel", location_name: null, output_kind: "screen", expected_resolution: null },
    device: null,
    devices: [],
    current: null,
    upcoming: [],
    suppressed_count: 0,
  },
  {
    row_type: "channel",
    channel: { id: "channel-3", name: "Merged Loop Channel", location_name: null, output_kind: "screen", expected_resolution: null },
    device: null,
    devices: [],
    current: merged,
    upcoming: [],
    suppressed_count: 0,
  },
  {
    row_type: "direct_device",
    channel: null,
    device: { id: "device-1", name: "Bare Screen" },
    devices: [],
    current: single,
    upcoming: [],
    suppressed_count: 0,
  },
];

const index = indexNowNextByChannel(rows);
assert.equal(index.size, 3); // direct_device rows are never indexed by Channel id
assert.equal(index.get("channel-1"), single);
assert.equal(index.get("channel-2"), null);
assert.equal(index.get("channel-3"), merged);
assert.equal(index.has("device-1"), false);
assert.equal(index.get("channel-missing"), undefined); // "not in the response" stays distinct from `null`

assert.equal(nowPlayingName(single), "Lunch Menu");
assert.equal(nowPlayingName(merged), "Lunch Menu +2 more");
assert.equal(nowPlayingName(null), "–");
assert.equal(nowPlayingName(undefined), "–");
assert.equal(nowPlayingName({ ...single, publications: [] }), "–");
assert.equal(
  nowPlayingName({ ...single, publications: [{ id: "p", name: "Fallback Name", publication_type: "image", content_name: null, content: { kind: "other", id: null, name: null } }] }),
  "Fallback Name",
);

assert.equal(nowPlayingThumbnail(single), "https://cdn/lunch.jpg");
assert.equal(nowPlayingThumbnail(merged), null); // first Publication has no thumbnail
assert.equal(nowPlayingThumbnail(null), null);

assert.equal(nowPlayingRemaining(single), "1h 20m left");
assert.equal(nowPlayingRemaining({ ...single, remaining_seconds: 90 }), "2m left");
assert.equal(nowPlayingRemaining({ ...single, remaining_seconds: 3600 }), "1h left");
assert.equal(nowPlayingRemaining({ ...single, remaining_seconds: 0 }), "0m left");
assert.equal(nowPlayingRemaining({ ...single, remaining_seconds: null }), null);
assert.equal(nowPlayingRemaining(null), null);

assert.deepEqual(nowPlayingAllNames(single), ["Lunch Menu"]);
assert.deepEqual(nowPlayingAllNames(merged), ["Lunch Menu", "Promo Loop", "Weather Publication"]);
assert.deepEqual(nowPlayingAllNames(null), []);
assert.deepEqual(nowPlayingAllNames(undefined), []);

assert.equal(nowPlayingWindow(single, "Asia/Bangkok"), "19:00 – 21:00");
assert.equal(nowPlayingWindow({ ...single, closes_at: null }, "Asia/Bangkok"), "19:00");
assert.equal(nowPlayingWindow(null, "Asia/Bangkok"), null);

// An end at midnight reads "24:00", a whole day "All day" (CU-14ynqxzrqyq). Bangkok midnight is 17:00Z.
const hours = (opens_at: string, closes_at: string | null, tr?: (th: string, en: string) => string) =>
  nowPlayingWindow({ ...single, opens_at, closes_at }, "Asia/Bangkok", tr);
assert.equal(hours("2026-09-13T17:00:00Z", "2026-09-14T17:00:00Z"), "All day");
assert.equal(hours("2026-09-13T17:00:00Z", "2026-09-14T17:00:00Z", (th) => th), "ทั้งวัน");
assert.equal(hours("2026-09-13T17:00:00Z", "2026-09-16T17:00:00Z"), "All day", "several whole days");
assert.equal(hours("2026-09-14T11:00:00Z", "2026-09-14T17:00:00Z"), "18:00 – 24:00");
assert.equal(hours("2026-09-14T03:00:00Z", "2026-09-16T17:00:00Z"), "10:00 – 24:00", "started mid-day");
assert.equal(hours("2026-09-14T15:00:00Z", "2026-09-14T19:00:00Z"), "22:00 – 02:00", "past midnight is left as it is");
assert.equal(hours("2026-09-13T17:00:00Z", "2026-09-14T01:00:00Z"), "00:00 – 08:00");
assert.equal(hours("2026-09-13T17:00:00Z", null), "00:00", "no end: only the start");

// Nothing confirms it plays, e.g. the screen is offline: the row says so (QA 2026-12-17).
assert.equal(nowPlayingUnconfirmed(single), null);
assert.equal(nowPlayingUnconfirmed({ ...single, playback_state: "not_confirmed" }), "Scheduled");
assert.equal(nowPlayingUnconfirmed({ ...single, playback_state: "stale" }), "Playback stale");
assert.equal(nowPlayingUnconfirmed(null), null);

const thai = (th: string) => th;
assert.equal(nowPlayingRemaining(single, thai), "เหลือ 1 ชม. 20 นาที");
assert.equal(durationLabel(3600, thai), "1 ชม.");
assert.equal(durationLabel(-5), "0m");

// The list follows the Player status Now & Next read, but only for the Player the Channel has.
const listed = [
  { id: "ch-1", health: "online", player: { id: "dev-1", health: "online", last_heartbeat_at: "2026-09-14T11:00:00Z" } },
  { id: "ch-2", health: "online", player: { id: "dev-2", health: "online", last_heartbeat_at: null } },
  { id: "ch-3", health: null, player: null },
] as unknown as Parameters<typeof withLiveHealth>[0];
const liveRow = (channelId: string, deviceId: string) =>
  ({
    row_type: "channel",
    channel: { id: channelId },
    devices: [{ id: deviceId, status_level: "offline", last_heartbeat_at: "2026-09-14T12:00:00Z" }],
  }) as unknown as NowNextRow;
const live = withLiveHealth(listed, [liveRow("ch-1", "dev-1"), liveRow("ch-2", "dev-old"), liveRow("ch-3", "dev-3")]);
assert.equal(live[0]!.health, "offline");
assert.equal(live[0]!.player!.last_heartbeat_at, "2026-09-14T12:00:00Z");
assert.equal(live[1]!.health, "online");
assert.equal(live[2]!.health, null);

console.log("now-playing.check.mts — all assertions passed");
