import assert from "node:assert/strict";
import { permanentDeleteRefusalMessage } from "./trash-refusal.ts";

const ok = (value: unknown) => ({ status: "fulfilled" as const, value: value as never });

assert.equal(permanentDeleteRefusalMessage([ok({ deleted: true })]), null);

assert.equal(
  permanentDeleteRefusalMessage([ok({ deleted: true }), ok({ deleted: false, reason: "published" })]),
  "ลบถาวรไม่ได้ 1 playlist เพราะเคยออกอากาศแล้ว ระบบเก็บไว้เป็นประวัติ",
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
