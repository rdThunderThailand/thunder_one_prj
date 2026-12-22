/**
 * Runnable check that no Core refusal shows Thai when the shell is in English:
 *
 *     node src/lib/api/refusal-english.check.mts
 */
import assert from "node:assert/strict";
import { describeApiError, scheduleEndedMessage, UserFacingError } from "./api-error.ts";
import { classifyCoreRefusal, CORE_REFUSAL_RULES } from "./core-refusal-rules.ts";
import { classifyPublishCause, inactiveChannelMessage } from "./publish-cause.ts";
import type { Tr } from "../shell-tr.ts";

const en: Tr = (_, text) => text;
const found = Object.assign(["", "A", "B"], { index: 0, input: "" }) as unknown as RegExpExecArray;

const causes = [
  "[schedule] end time is in the past",
  "starts_at is required",
  "ends_at must be after starts_at",
  "daily_start must be before daily_end",
  "recurrence requires daily_start and daily_end",
  "unknown timezone",
  "monthly recurrence uses x",
  "publication has no playlist",
  "composition is not active",
  "zone(s) A are unbound",
  "produced zero resolvable snapshot items",
  "synchronized group target is incomplete — A missing: B",
  "direct device target inside a synchronized group — A channel: B group: C",
  "at least one target is required",
  "not found: channel not found",
  "these channels were deleted — remove them from this Program: A",
  "channels are not active — activate them before publishing: A",
  "these channels cannot play web content yet — update their player: A (group B, player version unknown); C (group D, player 1)",
  "the targets have no screens",
  "cannot activate — replace this file: a; wait — conversion in flight: b; remove or restore from Trash: c; file was deleted, replace it: d; unknown length, set a duration: e",
].map((message) => {
  const result = classifyPublishCause(message, en);
  assert.ok(result, message);
  return result.message;
});

const guards = [
  "only active channels can join a group — not active: A",
  "only active channels can join a group — activate this channel first",
  "remove this channel from its groups before deactivating: A",
].map((message) => inactiveChannelMessage(message, en));

const said = [
  ...CORE_REFUSAL_RULES.map((rule) => rule.build(found, en).message),
  ...causes,
  ...guards,
  classifyCoreRefusal('Invalid input: program "A" — something new', en)?.message,
  scheduleEndedMessage("16/12/2026 10:00", en),
  describeApiError(new Error("Network Error"), ["ก", "a"], en).message,
  describeApiError(new Error("Invalid input: x"), ["ก", "a"], en).message,
  describeApiError("boom", ["ก", "a"], en).message,
  describeApiError(new UserFacingError(["ก", "a"]), "", en).message,
];
for (const text of said) {
  assert.ok(text);
  assert.doesNotMatch(text, /[ก-๙]/);
}
console.log("refusal-english: ok");
