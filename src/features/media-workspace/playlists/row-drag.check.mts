import assert from "node:assert/strict";
import { clampDrag, dropIndex, edgeScroll, rowShift, settleOffset, type RowBox } from "./row-drag.ts";

// Four 50px rows, 4px apart: tops 0, 54, 108, 162.
const boxes: RowBox[] = [0, 54, 108, 162].map((top) => ({ top, height: 50 }));

// Passing half of a neighbour takes its place, in both directions; less does not.
assert.equal(dropIndex(boxes, 0, 0), 0);
assert.equal(dropIndex(boxes, 0, 28), 0);
assert.equal(dropIndex(boxes, 0, 30), 1);
assert.equal(dropIndex(boxes, 0, 162), 3);
assert.equal(dropIndex(boxes, 3, -28), 3);
assert.equal(dropIndex(boxes, 3, -30), 2);
assert.equal(dropIndex(boxes, 3, -162), 0);
assert.equal(dropIndex(boxes, 1, 84), 3);

// Only the rows between the two spots step aside, by the dragged row's height plus the gap.
assert.deepEqual([0, 1, 2, 3].map((i) => rowShift(boxes, i, 0, 2)), [0, -54, -54, 0]);
assert.deepEqual([0, 1, 2, 3].map((i) => rowShift(boxes, i, 3, 1)), [0, 54, 54, 0]);
assert.deepEqual([0, 1, 2, 3].map((i) => rowShift(boxes, i, 1, 1)), [0, 0, 0, 0]);

// It settles exactly where its row ends up, and cannot leave the list.
assert.equal(settleOffset(boxes, 0, 2), 108);
assert.equal(settleOffset(boxes, 3, 1), -108);
assert.equal(settleOffset(boxes, 2, 2), 0);
assert.equal(clampDrag(boxes, 1, -999), -54);
assert.equal(clampDrag(boxes, 1, 999), 108);

// Rows of different heights: the tall one moving down lines its bottom up with the row it passed.
const mixed: RowBox[] = [{ top: 0, height: 80 }, { top: 84, height: 40 }];
assert.equal(settleOffset(mixed, 0, 1), 44);
assert.equal(rowShift(mixed, 1, 0, 1), -84);

// Near an edge the list scrolls, harder when closer; in the middle it does not.
assert.equal(edgeScroll(300, 100, 500), 0);
assert.ok(edgeScroll(110, 100, 500) < edgeScroll(140, 100, 500) && edgeScroll(140, 100, 500) < 0);
assert.ok(edgeScroll(490, 100, 500) > edgeScroll(460, 100, 500) && edgeScroll(460, 100, 500) > 0);
assert.equal(edgeScroll(900, 100, 500), 14);

console.log("row-drag.check.mts OK");
