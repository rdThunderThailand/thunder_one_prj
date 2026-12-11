import assert from "node:assert/strict";
import { permanentDeleteRefusalMessage } from "./trash-refusal.ts";

const ok = (value: unknown) => ({ status: "fulfilled" as const, value: value as never });

assert.equal(permanentDeleteRefusalMessage([ok({ deleted: true })]), null);

assert.equal(
  permanentDeleteRefusalMessage([ok({ deleted: true }), ok({ deleted: false, reason: "in_use", programs: [{ id: "p", name: "Breakfast" }] })]),
  "ลบถาวรไม่ได้ 1 playlist เพราะยังถูกใช้ใน Program: Breakfast",
);

// A Layout's refusal has no reason; the same Program is named once.
assert.equal(
  permanentDeleteRefusalMessage(
    [
      ok({ deleted: false, programs: [{ id: "p", name: "Breakfast" }] }),
      ok({ deleted: false, programs: [{ id: "p", name: "Breakfast" }, { id: "q", name: "Lunch" }] }),
    ],
    "layout",
  ),
  "ลบถาวรไม่ได้ 2 layout เพราะยังถูกใช้ใน Program: Breakfast, Lunch",
);

assert.equal(
  permanentDeleteRefusalMessage([
    ok({ deleted: false, reason: "in_layout", layouts: [{ id: "a", name: "Lobby", in_trash: false }] }),
    ok({ deleted: false, reason: "in_layout", layouts: [{ id: "a", name: "Lobby", in_trash: false }] }),
    { status: "rejected", reason: new Error("network") },
    ok({ deleted: false }),
  ]),
  "ลบถาวรไม่ได้ 2 playlist เพราะยังถูกใช้ใน Layout: Lobby · ลบไม่สำเร็จ 2 playlist กรุณาลองใหม่",
);

console.log("trash-refusal: ok");
