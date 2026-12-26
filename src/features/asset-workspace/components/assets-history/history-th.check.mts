import assert from "node:assert/strict";
import { historyErrorStatus, thEventTime, thRange } from "./history-th.ts";

// Bangkok time, Buddhist year, two-digit day; 17:30 UTC is already the next day there.
assert.equal(thEventTime("2026-10-02T03:20:00Z"), "02 ต.ค. 2569 10:20");
assert.equal(thEventTime("2026-12-17T17:30:00+00:00"), "18 ธ.ค. 2569 00:30");

assert.equal(thRange("", ""), "ทั้งหมด");
assert.equal(thRange("2026-12-01", "2026-12-24"), "1 ธ.ค. 2569 – 24 ธ.ค. 2569");
assert.equal(thRange("2026-12-01", "2026-12-01"), "1 ธ.ค. 2569");
assert.equal(thRange("2026-12-01", ""), "ตั้งแต่ 1 ธ.ค. 2569");
assert.equal(thRange("", "2026-12-24"), "ถึง 24 ธ.ค. 2569");
assert.equal(thRange("abc", ""), "ตั้งแต่ abc", "an invalid URL must not crash the page");

assert.equal(historyErrorStatus("VALIDATION"), 400);
assert.equal(historyErrorStatus("PERMISSION_DENIED"), 403);
assert.equal(historyErrorStatus("CONNECTION_FAILED"), 500);
console.log("Assignment history Thai dates, range and error checks passed");
