/**
 * Runnable check that Create Program's English has no Thai left in it:
 *
 *     node src/features/media-workspace/publications/wizard-english.check.mts
 */
import assert from "node:assert/strict";
import { createExitPlan } from "./create-exit.ts";
import { trFor } from "./delivery-copy.ts";
import { priorities, wizardSteps } from "./mock-data.ts";
import { overlapEffect, overlapFix, type OverlapKind } from "./overlap-outcome.ts";
import { contentTypeText, programSentence, scheduleText, targetText, timezoneText } from "./program-text.ts";
import { afterPublishSteps, cannotPlayReason, emptyGroupReason, nextAiring, publishCaution, type ScreenReach } from "./publish-outcome.ts";
import { defaultScheduleDraft, validateDraft } from "./schedule-preset.ts";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED } from "./sync-phase.ts";
import { rejectUploadReason, uploadAcceptLabel } from "./upload-limits.ts";
import type { LostScreens } from "./overlap-reading.ts";
import type { PublicationSchedule } from "./types/index.ts";

const en = trFor("en");
const now = new Date("2026-12-15T12:00:00+07:00");
const base = { starts_at: "2026-12-14T00:00:00+07:00", timezone: "Asia/Bangkok" };
const daily = { daily_start: "10:00", daily_end: "18:00" };
const schedules: PublicationSchedule[] = [
  { ...base, ends_at: "2026-12-16T10:00:00+07:00", recurrence: {} },
  { ...base, ends_at: null, recurrence: {} },
  { ...base, ends_at: null, recurrence: { freq: "monthly", month_days: [1, 15], ...daily } },
  { ...base, ends_at: "2027-01-10T18:00:00+07:00", recurrence: { freq: "weekly", days: [1, 2, 3, 4, 5], ...daily } },
  { ...base, ends_at: null, recurrence: { freq: "weekly", days: [0, 3], daily_start: "00:00", daily_end: "24:00" } },
];
const contentEnd = { at: "20/12/2026 10:00", isBeforeStart: false };
const kinds: OverlapKind[] = ["loses", "latest-only", "shares", "wins"];
const lost: LostScreens = { isAll: false, isNow: false, hours: "10:00 – 12:00", screens: ["Screen A"], by: ["Other"] };
const reaches: ScreenReach[] = [
  { total: 2, offline: [], lost: null },
  { total: 2, offline: ["Screen B"], lost: null },
  { total: 1, offline: ["Screen B"], lost: null },
  { total: 2, offline: [], lost },
];

const texts: unknown[] = [
  ["image", "video", "web", "playlist", "composition"].map((type) => contentTypeText(type, en)),
  priorities.map((item) => item.labelEn),
  wizardSteps.map((item) => item.labelEn),
  SYNC_PHASE_CHECKING[1],
  SYNC_PHASE_FAILED[1],
  timezoneText("Asia/Bangkok", en),
  targetText(["A", "B"], ["Lobby"], 5, en),
  cannotPlayReason(["A", "B"], en),
  emptyGroupReason(["Lobby"], en),
  uploadAcceptLabel(en),
  rejectUploadReason(new File(["x"], "a.exe", { type: "application/x-msdownload" }), en),
  validateDraft({ ...defaultScheduleDraft(), startDate: "" }, "2026-12-15", "12:00", false, en),
  [true, false].flatMap((isDirty) => [true, false].map((hasServerDraft) => createExitPlan({ isDirty, hasServerDraft }, en))),
  kinds.flatMap((kind) => [
    overlapEffect({ kind: kind, place: null, by: null }, { isAll: false, hours: "10:00 – 12:00" }, en),
    overlapFix(kind, en),
  ]),
  schedules.flatMap((schedule) => [
    scheduleText(schedule, null, en),
    scheduleText(schedule, contentEnd, en),
    programSentence({ content: "Menu", target: targetText(["A"], [], 1, en), schedule, contentEnd, isMuted: true }, en),
    programSentence({ content: null, target: targetText([], [], 0, en), schedule: null, isMuted: false }, en),
    reaches.flatMap((reach) => [
      publishCaution(nextAiring(schedule, now), reach, contentEnd, en),
      afterPublishSteps(schedule, { targetLabel: "2 Channels", isMuted: true, reach, contentEnd }, now, en),
    ]),
  ]),
];

const said = JSON.stringify(texts);
assert.ok(said.length > 2000);
assert.equal(said.match(/.{0,40}[ก-๙]+.{0,40}/)?.[0], undefined);
console.log("wizard-english: ok");
