// The typed shape of the platform home. One template (components/PlatformHome.tsx) renders it; the
// three personas, the example content and the real route only differ in the data they put in here.

export type HomePersona = "executive" | "manager" | "employee";

/** The state of one zone. A failed source only ever changes its own zone. */
export type Zone<T> =
  | { status: "ready"; data: T }
  | { status: "loading" }
  | { status: "empty"; title: string; detail: string }
  | { status: "error"; title: string; detail: string };

/** A zone that is still being fetched is passed as a promise and streams behind its skeleton. */
export type ZoneSource<T> = Zone<T> | Promise<Zone<T>>;

export type HomeTone = "primary" | "warning" | "success" | "error" | "foreground";

export type HomeIcon =
  | "activity"
  | "bell"
  | "calendar"
  | "check"
  | "clock"
  | "inbox"
  | "package"
  | "tv"
  | "user-check"
  | "users"
  | "wrench";

export interface SectionHeading {
  title: string;
  /** `href: null` renders the link disabled: the page behind it does not exist yet. */
  link: { label: string; href: string | null };
}

export interface AlertItem {
  id: string;
  title: string;
  note: string;
  time: string | null;
  tag: string;
  tone: "error" | "warning" | "info";
  href: string | null;
}

export interface BriefContent {
  points: string[];
  footer: string;
  /** Only the example content is AI-labelled; the real brief is a plain count of real sources. */
  ai: boolean;
}

/** The brief and the list beside it share one card, so they load together but can fail apart. */
export interface BriefCardContent {
  brief: Zone<BriefContent>;
  actions: Zone<AlertItem[]>;
  /** Everything that needs the user, including rows not shown; `null` when unknown. */
  actionCount: number | null;
}

export interface KpiItem {
  id: string;
  label: string;
  /** `null` renders "—". */
  value: string | null;
  detail: string;
  /** Adds a working "ลองอีกครั้ง" after the detail. */
  failed?: boolean;
  icon: HomeIcon;
  tone: HomeTone;
  /** Colour of the icon's first stroke when it differs from the rest. */
  accent?: HomeTone;
}

export interface WorkspaceItem {
  id: string;
  name: string;
  detail: string;
  icon: HomeIcon;
  href: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: HomeIcon;
}

export interface WorkloadContent {
  rows: { id: string; name: string; count: number; percent: number; tone: "warning" | "primary" }[];
  footer: string;
}

export interface NewsItem {
  id: string;
  category: string;
  date: string;
  title: string;
}

export type SideCard =
  | { kind: "activity"; heading: SectionHeading; zone: ZoneSource<ActivityItem[]> }
  | { kind: "workload"; heading: SectionHeading; zone: ZoneSource<WorkloadContent> };

export interface HomeView {
  greeting: { title: string; subtitle: string; badge: string };
  brief: { title: string; actions: SectionHeading; zone: ZoneSource<BriefCardContent> };
  kpis: { heading: SectionHeading; zone: ZoneSource<KpiItem[]> };
  workspaces: { heading: SectionHeading; zone: ZoneSource<WorkspaceItem[]> };
  side: SideCard;
  news: { heading: SectionHeading; zone: ZoneSource<NewsItem[]> };
}

export const ready = <T>(data: T): Zone<T> => ({ status: "ready", data });

export const PERSONA_BADGE: Record<HomePersona, string> = {
  executive: "มุมมองผู้บริหาร",
  manager: "มุมมองผู้จัดการ",
  employee: "มุมมองพนักงาน",
};

export const NO_NEWS: Zone<never> = {
  status: "empty",
  title: "ยังไม่มีข่าวสารหรือประกาศ",
  detail: "ประกาศจากองค์กรจะแสดงที่นี่",
};

export const NO_ACTIONS: Zone<never> = {
  status: "empty",
  title: "ไม่มีเรื่องที่ต้องตัดสินใจ",
  detail: "เมื่อมีคำขออนุมัติหรือความเสี่ยงใหม่ จะแสดงที่นี่ทันที",
};
