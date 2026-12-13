import assert from "node:assert/strict";
import { MAX_ADD_QUANTITY, parseCount, parsePlacement } from "./add-placement.ts";

assert.equal(parseCount("1", 6), 1);
assert.equal(parseCount("6", 6), 6);
for (const bad of ["", "0", "7", "-1", "1.5", "1e1", " 2", "สอง"]) assert.equal(parseCount(bad, 6), null, bad);

assert.deepEqual(parsePlacement({ position: "6", quantity: "3" }, 5), { position: 6, quantity: 3 });
assert.deepEqual(parsePlacement({ position: "1", quantity: "1" }, 0), { position: 1, quantity: 1 });
assert.equal(parsePlacement({ position: "7", quantity: "3" }, 5), null);
assert.equal(parsePlacement({ position: "2", quantity: String(MAX_ADD_QUANTITY + 1) }, 5), null);

console.log("add-placement.check.mts OK");
