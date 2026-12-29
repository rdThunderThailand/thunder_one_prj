/** Run: node src/features/media-workspace/publications/outranking.check.mts */
import assert from "node:assert/strict";
import { programHeadline } from "./delivery-headline.ts";
import { programBar, programBarText } from "./delivery-download.ts";
import { buildScreens, deliveryPollIntervalMs, filterScreens, isTakingLong, screenStatus, SLOW_DELIVERY_POLL_MS } from "./delivery-progress.ts";
import { screenText } from "./delivery-screen-text.ts";
import { deliveryView, isSending } from "./publication-list-display.ts";
import type { DeliveryOutranked, OutrankedBy, PublicationDeliveryTarget, PublicationDetail, PublicationListItem } from "./types/index.ts";

const now = new Date("2026-12-29T06:25:00Z"); // 13:25 in Bangkok
const TZ = "Asia/Bangkok";
const urgent: OutrankedBy = { publication_id: "p2", name: "A", is_more_important: true, closes_at: "2026-12-29T06:40:00Z" };
const allDay: OutrankedBy = { publication_id: "p3", name: "B", is_more_important: true, closes_at: null };
const newer: OutrankedBy = { ...urgent, is_more_important: false };

type Target = PublicationDeliveryTarget;
let id = 0;
const screen = (status: Target["status"], outranked_by?: OutrankedBy | null, extra: Partial<Target> = {}): Target =>
  ({ device_id: `d${++id}`, device_name: `Player ${id}`, status, status_level: "online", acked_at: "2026-12-29T01:00:00Z", outranked_by, ...extra });
const offline = { status_level: "offline" } as const;
const program = (...targets: Target[]) =>
  ({ id: "p1", status: "active", display_status: "live", activated_at: "2026-12-28T06:00:00Z", schedule: { starts_at: "2026-12-28T06:00:00Z", timezone: TZ }, playback_window: { state: "open", opened_at: "2026-12-28T17:00:00Z" }, targets }) as unknown as PublicationDetail;
const rows = (detail: PublicationDetail) => buildScreens(detail, null, null, now);
const say = (...targets: Target[]) => {
  const detail = program(...targets);
  const { tone, title, detail: text } = programHeadline(detail, rows(detail), false, "th", now);
  return [tone, title, text];
};

// The screen's status: only an online screen, inside the hours, that has not failed.
const open = { isEnded: false, isWindowOpen: true };
for (const status of ["playing", "delivered", "downloading", "pending"] as const) assert.equal(screenStatus(screen(status, urgent), open), "outranked", status);
assert.equal(screenStatus(screen("playing", urgent), open, 1), "outranked", "a file that failed earlier is not on the screen now");
assert.equal(screenStatus(screen("failed", urgent), open), "error");
assert.equal(screenStatus(screen("playing", urgent, offline), open), "unconfirmed");
assert.equal(screenStatus(screen("playing", urgent), { isEnded: true, isWindowOpen: false }), "finished");
assert.equal(screenStatus(screen("playing", urgent), { isEnded: false, isWindowOpen: false }), "ready");
assert.equal(screenStatus(screen("playing", null), open), "playing");
assert.equal(screenStatus(screen("playing"), open), "playing", "an older Core");

// The Program page's headline.
const FIX = "ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ";
assert.deepEqual(say(screen("playing", urgent)), ["info", "ยังไม่ได้เล่นตอนนี้", `จอเล่น “A” ถึง 13:40 · ${FIX}`]);
assert.deepEqual(say(screen("pending", allDay)), ["info", "ยังไม่ได้เล่นตอนนี้", `จอเล่น “B” · ${FIX}`], "never played, and not slow");
assert.deepEqual(say(screen("playing", urgent), screen("playing", urgent)), ["info", "ยังไม่ได้เล่นตอนนี้", `จอเล่น “A” ถึง 13:40 · ${FIX}`], "one Program is named once");
assert.deepEqual(say(screen("playing", urgent), screen("playing", allDay)), ["info", "ยังไม่ได้เล่นตอนนี้", `จอเล่น “A”, “B” · ${FIX}`]);
assert.deepEqual(say(screen("playing"), screen("playing"), screen("playing"), screen("playing", urgent)), ["info", "เล่นอยู่ 3 จาก 4 จอ", "อีก 1 จอเล่น Program ที่สำคัญกว่า"]);
assert.deepEqual(say(screen("playing"), screen("playing", newer)), ["info", "เล่นอยู่ 1 จาก 2 จอ", "อีก 1 จอเล่น Program อื่น"]);
assert.deepEqual(say(screen("playing"), screen("delivered"), screen("playing", urgent)), ["in-progress", "เล่นอยู่ 1 จาก 3 จอ", "อีก 1 จอยังไม่เริ่มเล่น · อีก 1 จอเล่น Program ที่สำคัญกว่า"]);
const withOffline = say(screen("playing"), screen("playing", urgent), screen("playing", null, offline));
assert.deepEqual(withOffline.slice(0, 2), ["warning", "เล่นอยู่ 1 จาก 3 จอ"]);
assert.match(withOffline[2]!, /^อีก 1 จอเล่น Program ที่สำคัญกว่า · .*ขาดการติดต่อ/);
assert.match(say(screen("playing", urgent), screen("pending", null, offline))[2]!, /^จอเล่น “A” ถึง 13:40 · .* · .*ขาดการติดต่อ/);
assert.match(say(screen("pending"), screen("pending", urgent))[1]!, /^ใช้เวลานานกว่าปกติ$/, "the other screen is still slow");
assert.deepEqual(say(screen("playing", null)), ["success", "เล่นอยู่บนจอ", "จอยืนยันแล้วเมื่อ 08:00"]);

// Its row, the list's filter, the slow warning, polling and the bar.
const one = program(screen("playing", urgent));
const text = (detail: PublicationDetail) => screenText(rows(detail)[0], null, null, TZ, "th", now);
assert.deepEqual(text(one), { label: "จอเล่น “A” ถึง 13:40", sub: "Program นั้นสำคัญกว่า · ได้รับงานแล้ว" });
assert.deepEqual(text(program(screen("pending", newer))), { label: "จอเล่น “A” ถึง 13:40", sub: "Program นั้นสำคัญเท่ากัน แต่ Publish ทีหลัง" });
assert.equal(filterScreens(rows(one), "", "problem").length + filterScreens(rows(one), "", "moving").length, 0);
assert.ok(!isTakingLong(program(screen("pending", urgent)), rows(program(screen("pending", urgent))), now));
assert.equal(deliveryPollIntervalMs(one, rows(one)), SLOW_DELIVERY_POLL_MS);
const loading = screen("downloading", null, { download: { files_done: 1, files_total: 2, bytes_done: 50, bytes_total: 100 } });
const bar = programBar(rows(program(loading, screen("playing", urgent))), null)!;
assert.deepEqual([bar.percent, programBarText(bar, "th").note], [50, "ไม่รวม 1 จอที่เล่น Program อื่นอยู่"]);

// The Programs list says the same from Core's counts.
const out = (screens: number, waiting = 0, extra: Partial<DeliveryOutranked> = {}): DeliveryOutranked =>
  ({ screens, waiting, is_more_important: true, name: "A", closes_at: urgent.closes_at, ...extra });
const item = (display_status: "live" | "publishing", total: number, done: number, offlineScreens: number, waiting: number, outranked?: DeliveryOutranked | null) =>
  ({ id: "p1", name: "n", timezone: TZ, activated_at: "2026-12-28T06:00:00Z", opened_at: "2026-12-28T17:00:00Z", display_status, delivery: { total, stage3_done: done, offline: offlineScreens, waiting, failed: 0, outranked } }) as unknown as PublicationListItem;
const list = (...args: Parameters<typeof item>) => {
  const { tone, title, detail } = deliveryView(item(...args), "th", now);
  return [tone, title, detail];
};
assert.deepEqual(list("live", 1, 1, 0, 0, out(1)), ["info", "ยังไม่ได้เล่นตอนนี้", "จอเล่น “A” ถึง 13:40"]);
assert.deepEqual(list("publishing", 1, 0, 0, 1, out(1, 1)), ["info", "ยังไม่ได้เล่นตอนนี้", "จอเล่น “A” ถึง 13:40"]);
assert.deepEqual(list("live", 2, 2, 0, 0, out(2, 0, { name: null, closes_at: null })), ["info", "ยังไม่ได้เล่นตอนนี้", "จอเล่น Program ที่สำคัญกว่า"]);
assert.deepEqual(list("live", 4, 4, 0, 0, out(1)), ["info", "เล่นอยู่ 3 จาก 4 จอ", "อีก 1 จอเล่น Program ที่สำคัญกว่า"]);
assert.deepEqual(list("live", 2, 2, 0, 0, out(1, 0, { is_more_important: false })), ["info", "เล่นอยู่ 1 จาก 2 จอ", "อีก 1 จอเล่น Program อื่น"]);
assert.deepEqual(list("live", 4, 3, 1, 1, out(1)), ["in-progress", "เล่นอยู่ 1 จาก 4 จอ", "อีก 1 จอยังไม่เริ่มเล่น · อีก 1 จอเล่น Program ที่สำคัญกว่า · 1 จอขาดการติดต่อ"]);
assert.deepEqual(list("live", 3, 3, 1, 0, out(1)), ["warning", "เล่นอยู่ 1 จาก 3 จอ", "อีก 1 จอเล่น Program ที่สำคัญกว่า · 1 จอขาดการติดต่อ"]);
assert.deepEqual(list("live", 2, 1, 0, 1, out(1)), ["warning", "ใช้เวลานานกว่าปกติ", "ยังไม่ยืนยันว่าเล่นเกิน 10 นาทีแล้ว · อีก 1 จอเล่น Program ที่สำคัญกว่า"], "no screen plays it, one is slow");
for (const outranked of [null, undefined]) assert.deepEqual(list("live", 4, 4, 0, 0, outranked), ["success", "เล่นอยู่ครบทั้ง 4 จอ", null]);
assert.ok(!isSending(item("publishing", 1, 0, 0, 1, out(1, 1))) && !isSending(item("live", 2, 1, 0, 1, out(1, 1))));
assert.ok(isSending(item("live", 3, 1, 0, 2, out(1, 1))) && isSending(item("publishing", 2, 0, 0, 2, out(1, 1))));

console.log("outranking.check.mts: ok");
