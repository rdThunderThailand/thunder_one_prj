/**
 * Runnable check for the Thai copy of Create steps 3–5, against the texts the PO approved:
 *
 *     node src/features/media-workspace/publications/program-text.check.mts
 */
import assert from "node:assert/strict";
import { lengthText, programSentence, scheduleText, schedulePhrases, targetText, type Phrase } from "./program-text.ts";
import { applyPreset, defaultScheduleDraft, draftToSchedule, type ScheduleDraft } from "./schedule-preset.ts";

const TODAY = "2026-12-16";
const base = defaultScheduleDraft(TODAY);
const make = (patch: Partial<ScheduleDraft>) =>
  draftToSchedule({ ...base, startDate: TODAY, endDate: "", allDay: false, dailyStart: "10:00", dailyEnd: "18:00", ...patch });
const join = (phrases: Phrase[]) => phrases.map((phrase) => phrase.text).join("");
const strongOnly = (phrases: Phrase[]) => phrases.filter((phrase) => phrase.isStrong).map((phrase) => phrase.text.trim());

const oneTime = make({ mode: "one-time", dailyEnd: "10:10" });
assert.deepEqual(scheduleText(oneTime), { title: "ครั้งเดียว", dates: "16/12/2026", hours: "10:00 – 10:10" });
assert.equal(join(schedulePhrases(oneTime)), "วันที่ 16/12/2026 เวลา 10:00 – 10:10");
assert.deepEqual(scheduleText(make({ mode: "one-time", allDay: true })), { title: "ครั้งเดียว", dates: "16/12/2026", hours: "ทั้งวัน" });

const weekly = (days: number[], patch: Partial<ScheduleDraft> = {}) => make({ mode: "weekly", days, ...patch });
const everyDay = [0, 1, 2, 3, 4, 5, 6];
assert.equal(join(schedulePhrases(weekly(everyDay))), "ทุกวัน เวลา 10:00 – 18:00 เริ่ม 16/12/2026 ไม่มีวันจบ");
assert.deepEqual(scheduleText(weekly(everyDay)), { title: "ทุกวัน", dates: "เริ่ม 16/12/2026 ไม่มีวันจบ", hours: "10:00 – 18:00" });
assert.equal(join(schedulePhrases(weekly(everyDay, { allDay: true }))), "ทุกวัน ทั้งวัน เริ่ม 16/12/2026 ไม่มีวันจบ");
// A range of one day airs once, whatever the stored rule says.
assert.deepEqual(scheduleText(weekly(everyDay, { endDate: TODAY })), { title: "ครั้งเดียว", dates: "16/12/2026", hours: "10:00 – 18:00" });
assert.equal(join(schedulePhrases(weekly(everyDay, { endDate: TODAY }))), "วันที่ 16/12/2026 เวลา 10:00 – 18:00");
assert.equal(join(schedulePhrases(weekly(everyDay, { endDate: "2027-01-15" }))), "ทุกวัน เวลา 10:00 – 18:00 ตั้งแต่ 16/12/2026 ถึง 15/01/2027");
assert.equal(scheduleText(weekly(everyDay, { endDate: "2027-01-15" })).dates, "16/12/2026 – 15/01/2027");
assert.equal(join(schedulePhrases(weekly([1, 2, 3, 4, 5]))), "ทุกวันจันทร์ – ศุกร์ เวลา 10:00 – 18:00 เริ่ม 16/12/2026 ไม่มีวันจบ");
assert.equal(scheduleText(weekly([0, 6])).title, "ทุกวันเสาร์ – อาทิตย์");
assert.equal(scheduleText(weekly([0, 5, 1])).title, "ทุกวันจันทร์, ศุกร์ และ อาทิตย์");
assert.equal(scheduleText(weekly([3])).title, "ทุกวันพุธ");

const picked = make({ mode: "dates", dates: ["2026-12-31", "2026-12-16", "2026-12-18", "2026-12-20", "2026-12-25"] });
assert.equal(join(schedulePhrases(picked)), "5 วันที่เลือก เวลา 10:00 – 18:00 ระหว่าง 16/12/2026 ถึง 31/12/2026");
const monthly = make({ mode: "monthly", monthDays: [15, 1] });
assert.equal(join(schedulePhrases(monthly)), "ทุกวันที่ 1 และ 15 ของเดือน เวลา 10:00 – 18:00 เริ่ม 16/12/2026 ไม่มีวันจบ");

const continuous = make({ mode: "continuous", startTime: "10:00", endDate: "2026-12-18", endTime: "22:00" });
assert.equal(join(schedulePhrases(continuous)), "ต่อเนื่อง ตั้งแต่ 16/12/2026 10:00 ถึง 18/12/2026 22:00");
assert.deepEqual(scheduleText(continuous), { title: "ต่อเนื่อง", dates: "16/12/2026 10:00 – 18/12/2026 22:00", hours: null });
const endless = make({ mode: "continuous", startTime: "10:00" });
assert.equal(join(schedulePhrases(endless)), "ต่อเนื่อง ตั้งแต่ 16/12/2026 10:00 ไม่มีวันจบ");
assert.equal(scheduleText(endless).dates, "เริ่ม 16/12/2026 10:00 ไม่มีวันจบ");

// The presets an operator picks from all describe without a dash.
for (const preset of ["everyday", "weekdays", "weekends", "date-range", "monthly", "one-time", "continuous"] as const) {
  const { title, dates } = scheduleText(draftToSchedule(applyPreset(base, preset, TODAY)));
  assert.ok(title && dates && !`${title}${dates}`.includes("undefined"), preset);
}

assert.deepEqual(targetText([], [], 0), { label: null, reach: null });
assert.deepEqual(targetText(["จอหน้าร้าน 2"], [], 1), { label: "จอหน้าร้าน 2", reach: null });
assert.deepEqual(targetText(["a", "b", "c"], [], 3), { label: "3 Channel", reach: null });
assert.deepEqual(targetText([], ["หน้าร้าน"], 3), { label: "Group หน้าร้าน", reach: "3 Channel" });
assert.deepEqual(targetText([], ["x", "y"], 8), { label: "2 Group", reach: "8 Channel" });
assert.deepEqual(targetText(["a"], ["x"], 4), { label: "1 Group และ 1 Channel", reach: "4 Channel" });

// A Channel whose name no longer loads is still counted, and a list that is not in yet claims no reach.
assert.deepEqual(targetText([null], [], 0), { label: "1 Channel", reach: null });
assert.deepEqual(targetText([], ["หน้าร้าน"], null), { label: "Group หน้าร้าน", reach: null });
assert.deepEqual([30, 73, 3725].map(lengthText), ["00:30", "01:13", "01:02:05"]);

const sentence = programSentence({ content: "ข่าวสด 24 ชั่วโมง", target: targetText(["จอหน้าร้าน 2"], [], 1), schedule: oneTime, isMuted: true });
assert.equal(join(sentence), "เล่น ข่าวสด 24 ชั่วโมง บน จอหน้าร้าน 2 วันที่ 16/12/2026 เวลา 10:00 – 10:10 แบบปิดเสียง");
assert.deepEqual(strongOnly(sentence), ["ข่าวสด 24 ชั่วโมง", "จอหน้าร้าน 2", "16/12/2026", "10:00 – 10:10", "ปิดเสียง"]);
assert.equal(
  join(programSentence({ content: "promo.mp4", target: targetText([], ["หน้าร้าน"], 3), schedule: oneTime, isMuted: null })),
  "เล่น promo.mp4 บน Group หน้าร้าน (3 Channel) วันที่ 16/12/2026 เวลา 10:00 – 10:10",
);
assert.equal(join(programSentence({ content: null, target: targetText([], [], 0), schedule: null, isMuted: null })), "ยังไม่ได้เลือกสื่อ ยังไม่ได้เลือกจอ ยังไม่ได้ตั้งเวลา");

assert.equal(scheduleText(endless, { at: "17/12/2026 12:01", isBeforeStart: false }).dates, "เริ่ม 16/12/2026 10:00 จบเมื่อสื่อหมด 17/12/2026 12:01");
assert.ok(join(schedulePhrases(weekly(everyDay), { at: "17/12/2026 12:01", isBeforeStart: false })).endsWith("จบเมื่อสื่อหมด 17/12/2026 12:01"));

console.log("program-text.check OK");
