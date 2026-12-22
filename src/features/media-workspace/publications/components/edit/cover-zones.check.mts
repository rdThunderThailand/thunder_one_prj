import assert from "node:assert/strict";
import { zonesByCoverOrder } from "./cover-zones.ts";

const zone = (name: string, width: number, height: number, position: number, playlist_id: string | null = name) => ({ name, width, height, position, playlist_id });
const names = (zones: ReturnType<typeof zone>[]) => zonesByCoverOrder(zones).map((z) => z.name);

// A strip on top comes first in the Layout but is not the cover.
assert.deepEqual(names([zone("header", 100, 15, 0), zone("main", 70, 85, 1), zone("side", 30, 85, 2)]), ["main", "side", "header"]);
// Equal sizes keep the Layout's order, whatever order the rows arrive in.
assert.deepEqual(names([zone("right", 50, 100, 1), zone("left", 50, 100, 0)]), ["left", "right"]);
// An empty Zone has no picture to give.
assert.deepEqual(names([zone("main", 70, 85, 0, null), zone("side", 30, 85, 1)]), ["side"]);
