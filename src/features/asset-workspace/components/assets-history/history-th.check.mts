import assert from "node:assert/strict";
import { historyErrorStatus, thCustodianFilter, thEventTime, thRange } from "./history-th.ts";

// Bangkok time, Buddhist year, two-digit day; 17:30 UTC is already the next day there.
assert.equal(thEventTime("2026-10-02T03:20:00Z"), "02 ต.ค. 2569 10:20");
assert.equal(thEventTime("2026-12-17T17:30:00+00:00"), "18 ธ.ค. 2569 00:30");

assert.equal(thRange("", ""), "ทั้งหมด");
assert.equal(thRange("2026-12-01", "2026-12-24"), "1 ธ.ค. 2569 – 24 ธ.ค. 2569");
assert.equal(thRange("2026-12-01", "2026-12-01"), "1 ธ.ค. 2569");
assert.equal(thRange("2026-12-01", ""), "ตั้งแต่ 1 ธ.ค. 2569");
assert.equal(thRange("", "2026-12-24"), "ถึง 24 ธ.ค. 2569");
assert.equal(thRange("abc", ""), "ตั้งแต่ abc", "an invalid URL must not crash the page");

const person = { id: "p1", type: "person" as const, name: "พิมพ์ชนก ส.", avatarUrl: null };
const unit = { id: "u1", type: "org_unit" as const, name: null };
const none = thCustodianFilter(undefined, undefined, [person, unit], []);
assert.equal(none.value, "");
assert.deepEqual(none.options.map((option) => option.label), ["พิมพ์ชนก ส. (บุคคล)", "ไม่มีชื่อ (หน่วยงาน)"]);
const listed = thCustodianFilter("person", "p1", [person, unit], []);
assert.equal(listed.options.find((option) => option.value === listed.value)?.label, "ผู้ถือครอง: พิมพ์ชนก ส.");
// Not in the list: still selected, named by the events when they have the name.
const past = thCustodianFilter("person", "p1", [unit], [{ from: null, to: null }, { from: person, to: null }]);
assert.equal(past.value, "person:p1");
assert.equal(past.currentLabel, "ผู้ถือครอง: พิมพ์ชนก ส.");
assert.equal(thCustodianFilter("person", "p1", [], []).currentLabel, "ผู้ถือครอง: ตัวเลือกปัจจุบัน");
assert.equal(thCustodianFilter("org_unit", "p1", [], [{ from: person, to: null }]).currentLabel, "ผู้ถือครอง: ตัวเลือกปัจจุบัน", "same id, other type");
assert.equal(thCustodianFilter("org_unit", undefined, [], []).currentLabel, "ผู้ถือครอง: หน่วยงาน");
assert.notEqual(thCustodianFilter(undefined, "p1", [], []).value, "", "an invalid URL does not look unfiltered");

assert.equal(historyErrorStatus("VALIDATION"), 400);
assert.equal(historyErrorStatus("PERMISSION_DENIED"), 403);
assert.equal(historyErrorStatus("CONNECTION_FAILED"), 500);
console.log("Assignment history Thai dates, range, custodian and error checks passed");
