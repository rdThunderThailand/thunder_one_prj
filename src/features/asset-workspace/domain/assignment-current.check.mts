import assert from "node:assert/strict";
import { assignmentDate } from "./assignment-current.ts";
import { assignmentErrorText } from "../components/assignments/assignment-error-text.ts";

assert.equal(assignmentDate("invalid"), "Not available");
assert.equal(assignmentDate("2026-11-09T18:30:00Z"), "10 Nov 2026");
assert.match(assignmentErrorText("PERMISSION_DENIED").body, /permission/);
for (const [code, title] of [["PERMISSION_DENIED", "You don't have access"], ["UNAUTHENTICATED", "Sign in required"],
  ["NOT_FOUND", "Assignments unavailable"], ["VALIDATION", "Check assignment filters"], ["INTERNAL", "Couldn't load assignments"]]) {
  assert.equal(assignmentErrorText(code).title, title);
}
assert.equal(assignmentErrorText("unknown").body.includes("unknown"), false);
console.log("Assignment date and error text checks passed");
