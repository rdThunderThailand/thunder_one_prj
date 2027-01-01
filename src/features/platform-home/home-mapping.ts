// Turns what Core can answer today into a HomeView. Pure (no fetching, no Next imports) so
// home-mapping.check.mts can run it with plain `node`. Rules it keeps:
// - a source that failed (`null`) gives an error state in its own zone, never a 0 or an empty list;
// - a metric with no source at all gives "—", never an example number.
import type { CoreRecentLog } from "../mission-control/services/dashboard-api";
import type { HomeStats } from "../mission-control/core-mapper";
import { countByGroup, dueGroup, type MyWork, type WorkItem } from "../my-work/work-items.ts";
import { activityText } from "./activity-labels.ts";
import {
  NO_ACTIONS,
  NO_NEWS,
  PERSONA_BADGE,
  ready,
  type ActivityItem,
  type AlertItem,
  type BriefCardContent,
  type HomeIcon,
  type HomePersona,
  type HomeView,
  type KpiItem,
  type SideCard,
  type WorkspaceItem,
  type Zone,
} from "./home-model.ts";

const DAY_MS = 86_400_000;
const TIME_ZONE = "Asia/Bangkok";
const NO_SOURCE = "ยังไม่มีข้อมูล";
const LOAD_FAILED = "โหลดไม่สำเร็จ";
/** The roster read behind HomeStats holds one page; past it, "new this month" would be undercounted. */
const ROSTER_PAGE = 100;
const MAX_ACTIONS: Record<HomePersona, number> = { executive: 4, manager: 5, employee: 4 };
const MAX_ACTIVITY = 4;
const MAX_NOTIFICATIONS = 3;

export interface HomeApps {
  people: string | null;
  asset: string | null;
  media: string | null;
}

export interface HomeContext {
  persona: HomePersona;
  /** `null` when the session has no usable name. */
  userName: string | null;
  tenantName: string | null;
  now: Date;
  /** Base path of each highlighted App, `null` when this tenant may not open it. */
  apps: HomeApps;
  /** Whether the tenant may open the App that owns this path. */
  canOpen: (href: string) => boolean;
}

export interface HomeSources {
  work: Promise<MyWork>;
  /** Executive only. */
  stats: Promise<HomeStats | null>;
  /** Executive only. */
  logs: Promise<CoreRecentLog[] | null>;
}

// ---- Dates (always Bangkok, Buddhist year) ----

function dayKey(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

function daysBetween(from: Date, to: Date): number {
  return Math.round((Date.parse(dayKey(to)) - Date.parse(dayKey(from))) / DAY_MS);
}

function clock(date: Date): string {
  return date.toLocaleTimeString("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
}

function shortDate(date: Date): string {
  return date.toLocaleDateString("th-TH", { timeZone: TIME_ZONE, day: "numeric", month: "short" });
}

export function thaiLongDate(now: Date): string {
  const part = (options: Intl.DateTimeFormatOptions) =>
    now.toLocaleDateString("th-TH-u-ca-gregory", { timeZone: TIME_ZONE, ...options });
  const [year, , day] = dayKey(now).split("-").map(Number);
  return `${part({ weekday: "long" })}ที่ ${day} ${part({ month: "long" })} ${year + 543}`;
}

export function greetingFor(now: Date, userName: string | null): string {
  const hour = Number(clock(now).slice(0, 2));
  const period = hour < 5 || hour >= 21 ? "ค่ำ" : hour < 12 ? "เช้า" : hour < 17 ? "บ่าย" : "เย็น";
  const first = userName?.trim().split(/\s+/)[0];
  if (!first) return `สวัสดีตอน${period}`;
  if (first.startsWith("คุณ")) return `สวัสดีตอน${period} ${first}`;
  return `สวัสดีตอน${period} คุณ${/^[ก-๙]/.test(first) ? "" : " "}${first}`;
}

/** Time today, "เมื่อวาน", otherwise a short date. */
function when(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const days = daysBetween(date, now);
  if (days === 0) return clock(date);
  return days === 1 ? "เมื่อวาน" : shortDate(date);
}

// ---- Work items ----

/** The sources that should have answered. Partner approvals are left out: Core answers 403 to
 *  everyone who is not a reviewer, and that cannot be told apart from a failure here. */
function failedWorkSources(work: MyWork, persona: HomePersona): boolean {
  return !work.available.draft || (persona !== "employee" && !work.available.task);
}

function toAlert(item: WorkItem, { now, canOpen }: HomeContext): AlertItem {
  const group = dueGroup(item, now);
  const due = item.dueAt ? new Date(item.dueAt) : null;
  const late = due && group === "overdue" ? `เกินกำหนด ${daysBetween(due, now)} วัน` : null;
  return {
    id: item.id,
    title: item.title,
    note: `${item.detail} · ${late ?? item.dateNote}`,
    time: !due || group === "no-due" ? null : group === "due-today" ? "วันนี้" : shortDate(due),
    tag: shortSource(item),
    tone: group === "overdue" ? "error" : group === "due-today" || item.kind === "approval" ? "warning" : "info",
    href: canOpen(item.href) ? item.href : null,
  };
}

/** "People · New hires" → "People", "Media Workspace" → "Media". */
function shortSource(item: WorkItem): string {
  return item.source.split(" · ")[0].replace(" Workspace", "");
}

function workFailed(work: MyWork, persona: HomePersona): boolean {
  return work.items.length === 0 && failedWorkSources(work, persona);
}

function actionsZone(work: MyWork, context: HomeContext): Zone<AlertItem[]> {
  if (workFailed(work, context.persona)) {
    return { status: "error", title: "โหลดรายการงานไม่สำเร็จ", detail: "ส่วนอื่นของหน้ายังใช้งานได้" };
  }
  if (work.items.length === 0) {
    return context.persona === "employee"
      ? { status: "empty", title: "ไม่มีงานค้าง", detail: "เมื่อมีงานใหม่ จะแสดงที่นี่ทันที" }
      : NO_ACTIONS;
  }
  return ready(work.items.slice(0, MAX_ACTIONS[context.persona]).map((item) => toAlert(item, context)));
}

// ---- Brief: a plain summary of the same numbers the other zones show ----

function percent(part: number, total: number): string {
  return `${Math.round((part / total) * 1000) / 10}%`;
}

function statPoints(stats: HomeStats | null, apps: HomeApps): string[] {
  const points: string[] = [];
  if (apps.media) {
    const total = stats?.displaysTotal ?? null;
    const online = stats?.displaysOnline ?? null;
    const offline = stats?.displaysOffline ?? null;
    if (total === null || online === null) points.push("Media: โหลดข้อมูลจอไม่สำเร็จ");
    else if (total === 0) points.push("Media: ยังไม่มีจอในระบบ");
    else {
      points.push(`Media: จอออนไลน์ ${percent(online, total)} (${online}/${total})${offline ? ` ออฟไลน์ ${offline} จอ` : ""}`);
    }
  }
  if (apps.asset) {
    points.push(
      stats === null || stats.assetsNeedingCare === null
        ? "Asset: โหลดข้อมูลสินทรัพย์ไม่สำเร็จ"
        : `Asset: สินทรัพย์ที่ต้องดูแล ${stats.assetsNeedingCare} จาก ${stats.totalAssets} รายการ`
    );
  }
  if (apps.people) {
    const total = stats?.totalHeadcount ?? null;
    const starters = total !== null && total <= ROSTER_PAGE ? stats?.newHiresThisMonth : null;
    points.push(
      total === null
        ? "People: โหลดข้อมูลบุคลากรไม่สำเร็จ"
        : `People: พนักงาน ${total} คน${starters ? ` เริ่มงานเดือนนี้ ${starters} คน` : ""}`
    );
  }
  return points;
}

function workPoints(work: MyWork, { persona, now }: HomeContext): string[] {
  if (workFailed(work, persona)) return ["โหลดรายการงานไม่สำเร็จ"];
  const partial = failedWorkSources(work, persona) ? ["โหลดงานได้บางส่วน รายการอาจไม่ครบ"] : [];
  if (work.items.length === 0) return ["ไม่มีเรื่องรอดำเนินการ"];

  const approvals = work.items.filter((item) => item.kind === "approval").length;
  const groups = countByGroup(work.items, now);
  const total = `มีเรื่องรอดำเนินการ ${work.items.length} เรื่อง${approvals > 0 ? ` รอคุณอนุมัติ ${approvals} เรื่อง` : ""}`;
  if (persona === "executive") return [total, ...partial];

  const points = [total, `เกินกำหนด ${groups.overdue} เรื่อง · ครบกำหนดวันนี้ ${groups["due-today"]} เรื่อง`];
  const urgent = work.items.find((item) => ["overdue", "due-today"].includes(dueGroup(item, now)));
  if (urgent) points.push(`แนะนำเริ่มจาก «${urgent.title}»`);
  return [...points, ...partial];
}

export function briefZone(work: MyWork, stats: HomeStats | null, context: HomeContext): Zone<BriefCardContent> {
  const { persona, apps, now } = context;
  const executive = persona === "executive";
  const noStats = !executive || stats === null || Object.values(stats).every((value) => value === null);
  if (workFailed(work, persona) && noStats) {
    return { status: "error", title: "โหลดสรุปไม่สำเร็จ", detail: "ดึงข้อมูลไม่ได้ ส่วนอื่นของหน้ายังใช้งานได้" };
  }
  const names = [apps.people && "People", apps.asset && "Asset", apps.media && "Media"].filter(Boolean).join(", ");
  const origin = executive && names ? `สรุปจาก ${names} และงานของคุณ` : "สรุปจากรายการงาน";
  return ready({
    brief: ready({
      points: [...(executive ? statPoints(stats, apps) : []), ...workPoints(work, context)],
      footer: `อัปเดต ${clock(now)} น. · ${origin}`,
      ai: false,
    }),
    actions: actionsZone(work, context),
    actionCount: workFailed(work, persona) ? null : work.items.length,
  });
}

// ---- KPIs ----

type KpiBase = Pick<KpiItem, "id" | "label" | "icon" | "tone" | "accent">;

const noSource = (base: KpiBase): KpiItem => ({ ...base, value: null, detail: NO_SOURCE });
const failed = (base: KpiBase): KpiItem => ({ ...base, value: null, detail: LOAD_FAILED, failed: true });

function executiveKpis(stats: HomeStats | null): KpiItem[] {
  const displays: KpiBase = { id: "displays", label: "ความพร้อมจอ", icon: "tv", tone: "warning" };
  const care: KpiBase = { id: "care", label: "สินทรัพย์ที่ต้องดูแล", icon: "wrench", tone: "warning" };
  const total = stats?.displaysTotal ?? null;
  const online = stats?.displaysOnline ?? null;
  return [
    total === null || online === null
      ? failed(displays)
      : total === 0
        ? { ...displays, value: null, detail: "ยังไม่มีจอในระบบ" }
        : { ...displays, value: percent(online, total), detail: `${online} / ${total} จอออนไลน์` },
    stats === null || stats.assetsNeedingCare === null
      ? failed(care)
      : { ...care, value: String(stats.assetsNeedingCare), detail: "ซ่อมบำรุง / ติดตั้ง" },
    noSource({ id: "published", label: "เผยแพร่สำเร็จวันนี้", icon: "check", tone: "primary" }),
    noSource({ id: "attendance", label: "เข้างานวันนี้", icon: "user-check", tone: "foreground", accent: "success" }),
  ];
}

function openWork(work: MyWork, { persona, now }: HomeContext, label: string): KpiItem {
  const base: KpiBase = { id: "open", label, icon: "inbox", tone: "primary" };
  // A partial read would undercount, so it counts as failed here.
  if (failedWorkSources(work, persona)) return failed(base);
  const groups = countByGroup(work.items, now);
  return {
    ...base,
    value: String(work.items.length),
    detail: `เกินกำหนด ${groups.overdue} · วันนี้ ${groups["due-today"]}`,
  };
}

function managerKpis(work: MyWork, context: HomeContext): KpiItem[] {
  return [
    openWork(work, context, "งานเปิดทั้งหมด"),
    noSource({ id: "on-time", label: "ส่งตรงกำหนด", icon: "check", tone: "foreground", accent: "success" }),
    noSource({ id: "approval-time", label: "เวลาอนุมัติเฉลี่ย", icon: "clock", tone: "primary" }),
    noSource({ id: "attendance", label: "ทีมเข้างานวันนี้", icon: "user-check", tone: "warning" }),
  ];
}

function employeeKpis(work: MyWork, context: HomeContext): KpiItem[] {
  return [
    openWork(work, context, "งานเปิดอยู่"),
    noSource({ id: "done", label: "เสร็จสัปดาห์นี้", icon: "check", tone: "foreground", accent: "success" }),
    noSource({ id: "requests", label: "คำขอรออนุมัติ", icon: "clock", tone: "warning" }),
    noSource({ id: "leave", label: "วันลาพักร้อนคงเหลือ", icon: "calendar", tone: "primary" }),
  ];
}

export function kpiZone(work: MyWork | null, stats: HomeStats | null, context: HomeContext): Zone<KpiItem[]> {
  if (context.persona === "executive" || work === null) return ready(executiveKpis(stats));
  return ready(context.persona === "manager" ? managerKpis(work, context) : employeeKpis(work, context));
}

// ---- Workspaces ----

export function workspaceZone(work: MyWork | null, stats: HomeStats | null, context: HomeContext): Zone<WorkspaceItem[]> {
  const { apps, persona } = context;
  const executive = persona === "executive" || work === null;
  const workDetail = (tag: string, available: boolean) => {
    if (!available) return LOAD_FAILED;
    const count = work?.items.filter((item) => shortSource(item) === tag).length ?? 0;
    return `${persona === "employee" ? "งานของฉัน" : "รอติดตาม"} ${count} งาน`;
  };
  const people = executive
    ? stats?.totalHeadcount != null
      ? `พนักงาน ${stats.totalHeadcount} คน`
      : LOAD_FAILED
    : persona === "employee"
      ? "ข้อมูลบุคลากรและองค์กร"
      : workDetail("People", work.available.task);
  const asset = executive
    ? stats?.assetsNeedingCare != null
      ? `รวม Thunder Care · ต้องดูแล ${stats.assetsNeedingCare}`
      : LOAD_FAILED
    : "รวม Thunder Care";
  const media = executive
    ? stats?.displaysTotal != null
      ? `ออนไลน์ ${stats.displaysOnline} / ${stats.displaysTotal} จอ`
      : LOAD_FAILED
    : workDetail("Media", work.available.draft);

  const cards = [
    { id: "people", name: "People Workspace", detail: people, icon: "users" as const, href: apps.people },
    { id: "asset", name: "Asset Workspace", detail: asset, icon: "wrench" as const, href: apps.asset },
    { id: "media", name: "Media Workspace", detail: media, icon: "tv" as const, href: apps.media },
  ].flatMap(({ href, ...card }) => (href === null ? [] : [{ ...card, href }]));
  return cards.length > 0
    ? ready(cards)
    : { status: "empty", title: "ยังไม่มีห้องทำงานที่เปิดใช้", detail: "ติดต่อผู้ดูแลระบบเพื่อเปิดใช้ห้องทำงาน" };
}

// ---- Side column ----

function activityIcon(text: string): HomeIcon {
  if (/media|playlist|publication|channel|content/i.test(text)) return "tv";
  if (/maintenance|repair|ticket/i.test(text)) return "wrench";
  if (/asset|inventory/i.test(text)) return "package";
  if (/member|user|role|invit|employee/i.test(text)) return "users";
  return "activity";
}

export function activityZone(logs: CoreRecentLog[] | null, now: Date): Zone<ActivityItem[]> {
  if (logs === null) {
    return { status: "error", title: "โหลดกิจกรรมไม่สำเร็จ", detail: "ส่วนอื่นของหน้ายังใช้งานได้" };
  }
  if (logs.length === 0) {
    return { status: "empty", title: "ยังไม่มีกิจกรรมล่าสุด", detail: "กิจกรรมในองค์กรจะแสดงที่นี่" };
  }
  return ready(
    logs.slice(0, MAX_ACTIVITY).map((log) => ({
      id: log.id,
      ...activityText(log.action, log.description),
      time: when(log.created_at, now),
      icon: activityIcon(log.action),
    }))
  );
}

/** The same items as the Topbar bell (/api/notifications): Core has no notification feed of its own. */
export function notificationZone(work: MyWork, context: HomeContext): Zone<ActivityItem[]> {
  if (workFailed(work, context.persona)) {
    return { status: "error", title: "โหลดการแจ้งเตือนไม่สำเร็จ", detail: "ส่วนอื่นของหน้ายังใช้งานได้" };
  }
  if (work.items.length === 0) {
    return { status: "empty", title: "ไม่มีการแจ้งเตือน", detail: "เรื่องที่ต้องการคุณจะแสดงที่นี่" };
  }
  return ready(
    work.items.slice(0, MAX_NOTIFICATIONS).map((item) => ({
      id: item.id,
      title: item.title,
      detail: shortSource(item),
      time: toAlert(item, context).time ?? "",
      icon: item.kind === "draft" ? "tv" : "bell",
    }))
  );
}

// ---- The view ----

const COPY: Record<HomePersona, { brief: string; actions: string; kpis: string; kpisLink: string; kpisHref: string | null }> = {
  executive: {
    brief: "สรุปสถานะองค์กรวันนี้",
    actions: "ต้องตัดสินใจและติดตาม",
    kpis: "ตัวชี้วัดองค์กร",
    kpisLink: "ดูรายงาน",
    // /mission-control/reports exists but still shows mock assets, so it is not offered from real numbers.
    kpisHref: null,
  },
  manager: {
    brief: "สรุปงานของคุณวันนี้",
    actions: "รออนุมัติและงานค้าง",
    kpis: "ตัวชี้วัดทีม",
    kpisLink: "ดูรายงานทีม",
    kpisHref: null,
  },
  employee: {
    brief: "เริ่มวันของคุณ",
    actions: "งานของฉัน",
    kpis: "สรุปงานของฉัน",
    kpisLink: "ดูงานของฉัน",
    kpisHref: "/my-work",
  },
};

/** `sources: null` gives the loading view: greeting and headings now, a skeleton in every zone. */
export function buildHomeView(context: HomeContext, sources: HomeSources | null): HomeView {
  const { persona, now, userName, tenantName } = context;
  const copy = COPY[persona];
  const loading = { status: "loading" } as const;
  const scope = persona === "executive" ? "ภาพรวมทั้งองค์กร" : tenantName;
  // The executive tiles and cards read only `stats`; the other personas read only `work`.
  const work = sources && persona !== "executive" ? sources.work : Promise.resolve(null);

  let side: SideCard;
  if (persona === "manager") {
    side = {
      kind: "workload",
      heading: { title: "ภาระงานทีม", link: { label: "ดูทีม", href: null } },
      zone: sources
        ? { status: "empty", title: "ยังไม่มีข้อมูลภาระงานทีม", detail: "จะแสดงเมื่อระบบมอบหมายงานพร้อมใช้งาน" }
        : loading,
    };
  } else if (persona === "employee") {
    side = {
      kind: "activity",
      heading: { title: "การแจ้งเตือน", link: { label: "ดูทั้งหมด", href: "/my-work" } },
      zone: sources ? sources.work.then((items) => notificationZone(items, context)) : loading,
    };
  } else {
    side = {
      kind: "activity",
      heading: { title: "กิจกรรมสำคัญล่าสุด", link: { label: "ดูทั้งหมด", href: null } },
      zone: sources ? sources.logs.then((logs) => activityZone(logs, now)) : loading,
    };
  }

  return {
    greeting: {
      title: greetingFor(now, userName),
      subtitle: [thaiLongDate(now), scope].filter(Boolean).join(" · "),
      badge: PERSONA_BADGE[persona],
    },
    brief: {
      title: copy.brief,
      actions: { title: copy.actions, link: { label: "ดูทั้งหมดในงานของฉัน", href: "/my-work" } },
      zone: sources
        ? Promise.all([sources.work, sources.stats]).then(([items, stats]) => briefZone(items, stats, context))
        : loading,
    },
    kpis: {
      heading: { title: copy.kpis, link: { label: copy.kpisLink, href: copy.kpisHref } },
      zone: sources
        ? Promise.all([work, sources.stats]).then(([items, stats]) => kpiZone(items, stats, context))
        : loading,
    },
    workspaces: {
      heading: { title: "ห้องทำงาน", link: { label: "ดูห้องทำงานทั้งหมด", href: "/work-space" } },
      zone: sources
        ? Promise.all([work, sources.stats]).then(([items, stats]) => workspaceZone(items, stats, context))
        : loading,
    },
    side,
    news: {
      heading: { title: "ข่าวสารและประกาศ", link: { label: "ดูทั้งหมด", href: null } },
      zone: sources ? NO_NEWS : loading,
    },
  };
}
