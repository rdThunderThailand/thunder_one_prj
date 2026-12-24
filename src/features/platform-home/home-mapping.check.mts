// Run: node --experimental-strip-types src/features/platform-home/home-mapping.check.mts
import assert from "node:assert/strict";
import type { HomeStats } from "../mission-control/core-mapper";
import { EMPTY_MY_WORK, type MyWork, type WorkItem } from "../my-work/work-items.ts";
import {
  activityZone,
  briefZone,
  buildHomeView,
  greetingFor,
  kpiZone,
  notificationZone,
  thaiLongDate,
  workspaceZone,
  type HomeContext,
} from "./home-mapping.ts";
import type { BriefCardContent, HomePersona, Zone } from "./home-model.ts";

const now = new Date("2026-12-16T01:00:00Z"); // 08:00 in Bangkok
const context = (persona: HomePersona, over: Partial<HomeContext> = {}): HomeContext => ({
  persona,
  userName: "กุ้ง ทดสอบ",
  tenantName: "Thunder",
  now,
  apps: { people: "/people", asset: "/asset-intelligence", media: "/media-workspace" },
  canOpen: () => true,
  ...over,
});
const item = (over: Partial<WorkItem>): WorkItem => ({
  id: "1", kind: "draft", title: "Draft A", detail: "d", source: "Media Workspace", href: "/media-workspace/program/1",
  dueAt: null, dateNote: "Not scheduled", ...over,
});
const allRead = { approval: true, task: true, waiting: true, draft: true };
const work = (items: WorkItem[], available: MyWork["available"] = allRead): MyWork => ({ items, completed: [], available });
const stats: HomeStats = {
  totalHeadcount: 150, newHiresThisMonth: 2, headcountDeltaPercent: null,
  totalAssets: 300, assetsNeedingCare: 12, displaysTotal: 206, displaysOnline: 198, displaysOffline: 5,
};
const noStats: HomeStats = {
  totalHeadcount: null, newHiresThisMonth: null, headcountDeltaPercent: null,
  totalAssets: null, assetsNeedingCare: null, displaysTotal: null, displaysOnline: null, displaysOffline: null,
};
function data<T>(zone: Zone<T>): T {
  assert.equal(zone.status, "ready");
  return (zone as { data: T }).data;
}
const points = (zone: Zone<BriefCardContent>) => data(data(zone).brief).points;

// Greeting and date are Bangkok time whatever the server's zone is.
assert.equal(greetingFor(now, "กุ้ง ทดสอบ"), "สวัสดีตอนเช้า คุณกุ้ง");
assert.equal(greetingFor(new Date("2026-12-16T05:00:00Z"), "คุณกุ้ง ท."), "สวัสดีตอนบ่าย คุณกุ้ง");
assert.equal(greetingFor(now, "Nie Test"), "สวัสดีตอนเช้า คุณ Nie");
assert.equal(greetingFor(new Date("2026-12-16T11:00:00Z"), null), "สวัสดีตอนเย็น");
assert.equal(greetingFor(new Date("2026-12-16T17:30:00Z"), null), "สวัสดีตอนค่ำ");
assert.equal(thaiLongDate(now), "วันพุธที่ 16 ธันวาคม 2569");
assert.equal(thaiLongDate(new Date("2026-12-31T17:30:00Z")), "วันศุกร์ที่ 1 มกราคม 2570");

// Everything failed: one error in the brief card. Work alone failed: only its column.
assert.equal(briefZone(EMPTY_MY_WORK, noStats, context("executive")).status, "error");
assert.equal(briefZone(EMPTY_MY_WORK, null, context("manager")).status, "error");
const workOnly = data(briefZone(EMPTY_MY_WORK, stats, context("executive")));
assert.equal(workOnly.actions.status, "error");
assert.equal(workOnly.actionCount, null);

// Loaded and genuinely empty is not an error, also when partner approvals are forbidden (403).
const empty = data(briefZone(work([], { ...allRead, approval: false }), stats, context("executive")));
assert.equal(empty.actions.status, "empty");
assert.equal(empty.actionCount, 0);
// The employee scope never reads the roster, so its absence is not a failure either.
const personal = { approval: false, task: false, waiting: false, draft: true };
assert.equal(data(briefZone(work([], personal), null, context("employee"))).actions.status, "empty");

// No rows but a source failed: unknown, so an error and not "nothing to do". With rows: they stay, with a note.
assert.equal(data(briefZone(work([], { ...allRead, task: false }), stats, context("executive"))).actions.status, "error");
const partial = briefZone(work([item({})], { ...allRead, task: false }), stats, context("executive"));
assert.equal(data(data(partial).actions).length, 1);
assert.ok(points(partial).some((point) => point.includes("บางส่วน")));

// Rows: overdue is red, approval amber, the count covers rows that are not shown.
const rows = [
  item({ id: "late", dueAt: "2026-12-14T03:00:00Z" }),
  item({ id: "today", dueAt: "2026-12-16T10:00:00Z" }),
  item({ id: "approve", kind: "approval", source: "Lead Approval" }),
  item({ id: "invite", kind: "waiting", source: "People · Personnel", href: "/people/personnel" }),
  item({ id: "fifth" }),
];
const full = data(briefZone(work(rows), stats, context("executive", { canOpen: (href) => !href.startsWith("/people") })));
const alerts = data(full.actions);
assert.equal(full.actionCount, 5);
assert.deepEqual(alerts.map((row) => row.tone), ["error", "warning", "warning", "info"]);
assert.ok(alerts[0].note.includes("เกินกำหนด 2 วัน"));
assert.deepEqual(alerts.map((row) => row.time), ["14 ธ.ค.", "วันนี้", null, null]);
assert.equal(alerts[3].tag, "People");
assert.equal(alerts[3].href, null);
assert.equal(data(full.brief).ai, false);

// KPIs: real number, failed (retry) and no source are three different tiles.
const kpis = data(kpiZone(null, { ...stats, assetsNeedingCare: null }, context("executive")));
assert.deepEqual(kpis.map((kpi) => kpi.value), ["96.1%", null, null, null]);
assert.deepEqual(kpis.map((kpi) => Boolean(kpi.failed)), [false, true, false, false]);
assert.equal(data(kpiZone(null, { ...stats, assetsNeedingCare: 0 }, context("executive")))[1].value, "0");
assert.equal(data(kpiZone(work([]), null, context("manager")))[0].value, "0");
assert.equal(data(kpiZone(EMPTY_MY_WORK, null, context("employee")))[0].failed, true);

// Activity and notifications: failed, empty, ready.
assert.equal(activityZone(null, now).status, "error");
assert.equal(activityZone([], now).status, "empty");
const log = (id: string, created_at: string) => ({ id, created_at, action: "asset.updated", description: "x" });
assert.deepEqual(
  data(activityZone([log("a", "2026-12-16T00:30:00Z"), log("b", "2026-12-15T10:00:00Z"), log("c", "2026-12-10T10:00:00Z")], now))
    .map((row) => row.time),
  ["07:30", "เมื่อวาน", "10 ธ.ค."]
);
// Audit actions read as Thai; an unknown one falls back to Core's sentence, never the code.
const titled = (action: string, description: string) =>
  data(activityZone([{ ...log("t", "2026-12-16T00:30:00Z"), action, description }], now))[0];
assert.equal(titled("inventory_session.start", "Inventory session started").title, "เริ่มตรวจนับสินทรัพย์");
assert.deepEqual([titled("new.code", "Something happened").title, titled("new.code", "Something happened").detail], ["Something happened", ""]);
assert.equal(titled("new.code", "").title, "กิจกรรมในระบบ");
// The brief counts offline screens the way Media Workspace does: 206 - 198 is 8, but only 5 are offline.
assert.ok(points(briefZone(work([]), stats, context("executive"))).some((point) => point.includes("ออฟไลน์ 5 จอ")));
assert.equal(notificationZone(EMPTY_MY_WORK, context("employee")).status, "error");
assert.equal(notificationZone(work([], personal), context("employee")).status, "empty");

// Workspaces: only the tenant's Apps, a failed number does not remove the card.
const mediaOnly = context("executive", { apps: { people: null, asset: null, media: "/media-workspace" } });
assert.deepEqual(data(workspaceZone(null, noStats, mediaOnly)).map((card) => [card.id, card.detail]), [["media", "โหลดไม่สำเร็จ"]]);
assert.ok(points(briefZone(work([]), stats, mediaOnly)).every((point) => !point.startsWith("People")));
const noApps = context("executive", { apps: { people: null, asset: null, media: null } });
assert.equal(workspaceZone(null, stats, noApps).status, "empty");

// Loading view: the greeting is there, every zone is a skeleton.
const loading = buildHomeView(context("manager"), null);
assert.equal(loading.greeting.title, "สวัสดีตอนเช้า คุณกุ้ง");
for (const zone of [loading.brief.zone, loading.kpis.zone, loading.workspaces.zone, loading.side.zone, loading.news.zone]) {
  assert.equal((zone as Zone<unknown>).status, "loading");
}
console.log("home-mapping ok");
