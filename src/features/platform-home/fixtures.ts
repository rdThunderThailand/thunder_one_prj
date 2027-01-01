// The example content of the Figma frames (12:235, 13:613, 13:1054 and the state frames 16:3226,
// 16:3610, 16:3812), word for word. Used only by HomePreview; never import it from a real route.
import {
  NO_ACTIONS,
  NO_NEWS,
  PERSONA_BADGE,
  ready,
  type AlertItem,
  type BriefCardContent,
  type HomePersona,
  type HomeView,
  type NewsItem,
  type ZoneSource,
} from "./home-model";

export type HomePreviewState = "ready" | "loading" | "empty" | "error" | "partial";

const MY_WORK = { label: "ดูทั้งหมดในงานของฉัน", href: "/my-work" };
const NEWS_HEADING = { title: "ข่าวสารและประกาศ", link: { label: "ดูทั้งหมด", href: "#" } };
const WORKSPACES_HEADING = { title: "ห้องทำงาน", link: { label: "ดูห้องทำงานทั้งหมด", href: "/work-space" } };

const news = {
  holiday: { id: "holiday", category: "ประกาศ", date: "15 ธ.ค. 2569", title: "วันหยุดปีใหม่ 31 ธ.ค. 2569 – 2 ม.ค. 2570" },
  policy: {
    id: "policy",
    category: "นโยบาย",
    date: "12 ธ.ค. 2569",
    title: "นโยบายความปลอดภัยข้อมูลฉบับปรับปรุง มีผล 1 ม.ค. 2570",
  },
  party: { id: "party", category: "กิจกรรม", date: "10 ธ.ค. 2569", title: "งานเลี้ยงปีใหม่ Thunder Group 27 ธ.ค." },
  meeting: { id: "meeting", category: "ทีม", date: "16 ธ.ค. 2569", title: "ประชุมทีมประจำสัปดาห์ ศุกร์ 19 ธ.ค. 10:00" },
} satisfies Record<string, NewsItem>;

function briefCard(points: string[], footer: string, actions: AlertItem[]) {
  return ready<BriefCardContent>({
    brief: ready({ points, footer, ai: true }),
    actions: ready(actions),
    actionCount: actions.length,
  });
}

function workspaces(people: string, asset: string, media: string): HomeView["workspaces"] {
  return {
    heading: WORKSPACES_HEADING,
    zone: ready([
      { id: "people", name: "People Workspace", detail: people, icon: "users", href: "/people" },
      { id: "asset", name: "Asset Workspace", detail: asset, icon: "wrench", href: "/asset-intelligence" },
      { id: "media", name: "Media Workspace", detail: media, icon: "tv", href: "/media-workspace" },
    ]),
  };
}

const VIEWS: Record<HomePersona, HomeView> = {
  executive: {
    greeting: {
      title: "สวัสดีตอนเช้า คุณกุ้ง",
      subtitle: "วันพุธที่ 16 ธันวาคม 2569 · ภาพรวมทั้งองค์กร",
      badge: PERSONA_BADGE.executive,
    },
    brief: {
      title: "สรุปสถานะองค์กรวันนี้",
      actions: { title: "ต้องตัดสินใจและความเสี่ยง", link: MY_WORK },
      zone: briefCard(
        [
          "Media: ความพร้อมจอ 96.1% (198/206) ต่ำกว่าเป้า 97% เพราะจอออฟไลน์ 8 จอ",
          "Asset: งานซ่อมค้าง 12 รายการ ในนั้น 3 รายการเกิน 7 วัน",
          "People: เข้างานวันนี้ 141/150 คน (94%) ไม่มีประเด็นเร่งด่วน",
          "รอคุณอนุมัติ 2 เรื่อง และมีความเสี่ยงที่ควรติดตาม 2 เรื่อง",
        ],
        "อัปเดต 08:00 น. · สรุปจาก People, Asset, Media · ข้อมูลตัวอย่าง",
        [
          { id: "1", title: "จอออฟไลน์ 8 จอ · Central World, Paragon", note: "ความพร้อมจอต่ำกว่าเกณฑ์ 97%", time: "10 นาทีที่แล้ว", tag: "Media", tone: "error", href: "#" },
          { id: "2", title: "อนุมัติงบซ่อมบำรุง 185,000 บาท", note: "รออนุมัติ 2 วัน · ส่งโดย วิชัย ส.", time: "เมื่อวาน", tag: "Asset", tone: "warning", href: "#" },
          { id: "3", title: "สัญญา Thunder Care ใกล้หมดอายุ 3 สัญญา", note: "ภายใน 30 วัน · มูลค่ารวม ฿1.2 ล้าน", time: "วันนี้", tag: "Asset", tone: "warning", href: "#" },
          { id: "4", title: "อนุมัติแผนรับพนักงานใหม่ Q1/2570", note: "4 ตำแหน่ง · ฝ่ายปฏิบัติการ", time: "2 วันที่แล้ว", tag: "People", tone: "info", href: "#" },
        ]
      ),
    },
    kpis: {
      heading: { title: "ตัวชี้วัดองค์กร", link: { label: "ดูรายงาน", href: "/mission-control/reports" } },
      zone: ready([
        { id: "displays", label: "ความพร้อมจอ", value: "96.1%", detail: "198 / 206 จอออนไลน์", icon: "tv", tone: "warning" },
        { id: "repairs", label: "งานซ่อมค้าง", value: "12", detail: "เกิน 7 วัน 3 รายการ", icon: "wrench", tone: "warning" },
        { id: "published", label: "เผยแพร่สำเร็จวันนี้", value: "91.3%", detail: "188 / 206 ช่อง", icon: "check", tone: "primary" },
        { id: "attendance", label: "เข้างานวันนี้", value: "94%", detail: "141 / 150 คน", icon: "user-check", tone: "foreground", accent: "success" },
      ]),
    },
    workspaces: workspaces("พนักงาน 150 คน · ลาวันนี้ 9", "รวม Thunder Care · ซ่อมค้าง 12", "ออนไลน์ 198 / 206 จอ"),
    side: {
      kind: "activity",
      heading: { title: "กิจกรรมสำคัญล่าสุด", link: { label: "ดูทั้งหมด", href: "#" } },
      zone: ready([
        { id: "1", title: "เผยแพร่ Playlist ปีใหม่ ICONSIAM", detail: "โดย นภัสสร ก. · Media", time: "10:15", icon: "tv" },
        { id: "2", title: "ปิดงานซ่อมจอ Siam Paragon P2", detail: "โดย วิชัย ส. · Asset", time: "09:40", icon: "wrench" },
        { id: "3", title: "พนักงานใหม่เริ่มงาน 2 คน", detail: "ฝ่ายขาย · People", time: "09:00", icon: "users" },
        { id: "4", title: "ตรวจนับทรัพย์สินสาขาบางนาเสร็จ", detail: "โดย ปรียา ท. · Asset", time: "เมื่อวาน", icon: "package" },
      ]),
    },
    news: { heading: NEWS_HEADING, zone: ready([news.holiday, news.policy, news.party]) },
  },
  manager: {
    greeting: {
      title: "สวัสดีตอนเช้า คุณนภัสสร",
      subtitle: "วันพุธที่ 16 ธันวาคม 2569 · ทีมปฏิบัติการสื่อ 8 คน",
      badge: PERSONA_BADGE.manager,
    },
    brief: {
      title: "สรุปทีมของคุณวันนี้",
      actions: { title: "รออนุมัติและงานเกินกำหนด", link: MY_WORK },
      zone: briefCard(
        [
          "รอคุณอนุมัติ 3 รายการ เก่าสุดรอ 1 วัน",
          "งานเกินกำหนด 2 งาน (วิชัย ส., ปรียา ท.)",
          "ภาระงานสูงสุด: วิชัย ส. 6 งาน · เฉลี่ยทีม 3 งาน/คน",
          "ส่งงานตรงกำหนด 87% ใน 7 วันล่าสุด",
        ],
        "อัปเดต 08:00 น. · สรุปจากงานของทีม · ข้อมูลตัวอย่าง",
        [
          { id: "1", title: "ติดตั้งจอ Paragon Pillar 02", note: "เกินกำหนด 2 วัน · วิชัย ส.", time: "14 ธ.ค.", tag: "Asset", tone: "error", href: "#" },
          { id: "2", title: "รายงานตรวจนับไตรมาส 4", note: "เกินกำหนด 1 วัน · ปรียา ท.", time: "15 ธ.ค.", tag: "Asset", tone: "error", href: "#" },
          { id: "3", title: "อนุมัติเผยแพร่ Playlist ปีใหม่ ICONSIAM", note: "ส่งโดย ธนพล ร. · รอ 1 วัน", time: "เมื่อวาน", tag: "Media", tone: "warning", href: "#" },
          { id: "4", title: "อนุมัติลา สมชาย ก. 18–19 ธ.ค.", note: "ลาพักร้อน 2 วัน", time: "09:20", tag: "People", tone: "info", href: "#" },
          { id: "5", title: "อนุมัติเบิกจอ LED P2.5 สำรอง 2 ชุด", note: "ส่งโดย วิชัย ส.", time: "08:45", tag: "Asset", tone: "info", href: "#" },
        ]
      ),
    },
    kpis: {
      heading: { title: "ตัวชี้วัดทีม", link: { label: "ดูรายงานทีม", href: "/asset-intelligence/departments/reports" } },
      zone: ready([
        { id: "open", label: "งานเปิดของทีม", value: "24", detail: "8 คน · เฉลี่ย 3 งาน/คน", icon: "inbox", tone: "primary" },
        { id: "on-time", label: "ส่งตรงกำหนด", value: "87%", detail: "26 / 30 งาน · 7 วันล่าสุด", icon: "check", tone: "foreground", accent: "success" },
        { id: "approval-time", label: "เวลาอนุมัติเฉลี่ย", value: "4.2 ชม.", detail: "เป้าหมายไม่เกิน 8 ชม.", icon: "clock", tone: "primary" },
        { id: "attendance", label: "ทีมเข้างานวันนี้", value: "7 / 8", detail: "ลาพักร้อน 1 คน", icon: "user-check", tone: "warning" },
      ]),
    },
    workspaces: workspaces("คำขอลารออนุมัติ 1", "งานทีม 8 งาน · รวม Thunder Care", "งานทีม 16 งาน"),
    side: {
      kind: "workload",
      heading: { title: "ภาระงานทีม", link: { label: "ดูทีม", href: "/asset-intelligence/departments/team" } },
      // The frame draws every bar at 80%, whatever its count.
      zone: ready({
        rows: [
          { id: "1", name: "วิชัย ส.", count: 6, percent: 80, tone: "warning" },
          { id: "2", name: "ปรียา ท.", count: 4, percent: 80, tone: "primary" },
          { id: "3", name: "ธนพล ร.", count: 4, percent: 80, tone: "primary" },
          { id: "4", name: "สมชาย ก.", count: 3, percent: 80, tone: "primary" },
          { id: "5", name: "กานต์ธิดา ว.", count: 3, percent: 80, tone: "primary" },
        ],
        footer: "อีก 3 คน: 4 งาน · รวม 24 งานเปิด",
      }),
    },
    news: { heading: NEWS_HEADING, zone: ready([news.meeting, news.holiday, news.policy]) },
  },
  employee: {
    greeting: {
      title: "สวัสดีตอนเช้า คุณปรียา",
      subtitle: "วันพุธที่ 16 ธันวาคม 2569 · ทีมปฏิบัติการสื่อ",
      badge: PERSONA_BADGE.employee,
    },
    brief: {
      title: "เริ่มวันของคุณ",
      actions: { title: "งานของฉันวันนี้", link: MY_WORK },
      zone: briefCard(
        [
          "วันนี้มี 4 งาน: เกินกำหนด 1 · ครบกำหนดวันนี้ 2 · นัดหมาย 1",
          "แนะนำเริ่มจาก «รายงานตรวจนับไตรมาส 4» ที่เกินกำหนด",
          "คำขอลา 23 ธ.ค. ของคุณยังรออนุมัติ",
          "มีประกาศใหม่ 1 เรื่อง: วันหยุดปีใหม่",
        ],
        "อัปเดต 08:00 น. · สรุปจากงานของคุณ · ข้อมูลตัวอย่าง",
        [
          { id: "1", title: "รายงานตรวจนับไตรมาส 4", note: "เกินกำหนด 1 วัน", time: "15 ธ.ค.", tag: "Asset", tone: "error", href: "#" },
          { id: "2", title: "ตรวจ Playlist ปีใหม่ ICONSIAM", note: "ครบกำหนดวันนี้ 12:00", time: "วันนี้", tag: "Media", tone: "warning", href: "#" },
          { id: "3", title: "อัปโหลดสื่อแคมเปญ True 5G", note: "ครบกำหนดวันนี้ 17:00", time: "วันนี้", tag: "Media", tone: "warning", href: "#" },
          { id: "4", title: "ตรวจจอ Central World ชั้น 1", note: "นัดหมาย 16:00 · กับ วิชัย ส.", time: "วันนี้", tag: "Asset", tone: "info", href: "#" },
        ]
      ),
    },
    kpis: {
      heading: { title: "สรุปงานของฉัน", link: { label: "ดูงานของฉัน", href: "/my-work" } },
      zone: ready([
        { id: "open", label: "งานเปิดอยู่", value: "6", detail: "ครบกำหนดสัปดาห์นี้ 4", icon: "inbox", tone: "primary" },
        { id: "done", label: "เสร็จสัปดาห์นี้", value: "9", detail: "จาก 12 งานที่วางแผน", icon: "check", tone: "foreground", accent: "success" },
        { id: "requests", label: "คำขอรออนุมัติ", value: "1", detail: "ลาพักร้อน 23 ธ.ค.", icon: "clock", tone: "warning" },
        { id: "leave", label: "วันลาพักร้อนคงเหลือ", value: "7 วัน", detail: "ใช้ไป 3 จาก 10 วัน", icon: "calendar", tone: "primary" },
      ]),
    },
    workspaces: workspaces("ลา · สลิปเงินเดือน · ข้อมูลของฉัน", "งานของฉัน 2 งาน", "งานของฉัน 4 งาน"),
    side: {
      kind: "activity",
      heading: { title: "การแจ้งเตือน", link: { label: "ดูทั้งหมด", href: "#" } },
      zone: ready([
        { id: "1", title: "นภัสสร ก. มอบหมายงาน «อัปโหลดสื่อแคมเปญ True 5G»", detail: "Media", time: "09:10", icon: "bell" },
        { id: "2", title: "ส่งคำขอลา 23 ธ.ค. แล้ว รออนุมัติ", detail: "People", time: "08:30", icon: "users" },
        { id: "3", title: "วิชัย ส. แสดงความเห็นในงานตรวจจอ Central World", detail: "Asset", time: "เมื่อวาน", icon: "wrench" },
      ]),
    },
    news: { heading: NEWS_HEADING, zone: ready([news.holiday, news.party, news.policy]) },
  },
};

function without<T extends { id: string }>(zone: ZoneSource<T[]>, ...ids: string[]): ZoneSource<T[]> {
  return "status" in zone && zone.status === "ready" ? ready(zone.data.filter((item) => !ids.includes(item.id))) : zone;
}

/** The state frames exist for the executive; the other personas follow the same rules. */
export function fixtureView(persona: HomePersona, state: HomePreviewState): HomeView {
  const view = VIEWS[persona];
  const loading = { status: "loading" } as const;
  if (state === "loading") {
    return {
      ...view,
      brief: { ...view.brief, zone: loading },
      kpis: { ...view.kpis, zone: loading },
      workspaces: { ...view.workspaces, zone: loading },
      side: { ...view.side, zone: loading },
      news: { ...view.news, zone: loading },
    };
  }
  if (state === "empty") {
    return {
      ...view,
      brief: {
        ...view.brief,
        zone: ready({
          brief: ready({
            points: ["ทุกห้องทำงานอยู่ในเกณฑ์ปกติ ไม่มีเรื่องรออนุมัติหรือความเสี่ยงใหม่"],
            footer: "อัปเดต 08:00 น. · สรุปจาก People, Asset, Media · ข้อมูลตัวอย่าง",
            ai: true,
          }),
          actions: NO_ACTIONS,
          actionCount: 0,
        }),
      },
      news: { ...view.news, zone: NO_NEWS },
    };
  }
  if (state === "error") {
    const kpis = view.kpis.zone;
    return {
      ...view,
      brief: {
        ...view.brief,
        zone: {
          status: "error",
          title: "โหลดสรุปไม่สำเร็จ",
          detail: "ดึงข้อมูลจาก Media Workspace ไม่ได้ ส่วนอื่นของหน้ายังใช้งานได้",
        },
      },
      kpis: {
        ...view.kpis,
        zone:
          "status" in kpis && kpis.status === "ready"
            ? ready(kpis.data.map((kpi, i) => (i === 0 ? { ...kpi, value: null, detail: "โหลดไม่สำเร็จ", failed: true } : kpi)))
            : kpis,
      },
    };
  }
  // Permissions for People and Media only: everything from Asset is left out.
  if (state === "partial" && view.side.kind === "activity") {
    return {
      ...view,
      brief: {
        ...view.brief,
        zone: briefCard(
          [
            "Media: ความพร้อมจอ 96.1% (198/206) ต่ำกว่าเป้า 97% เพราะจอออฟไลน์ 8 จอ",
            "People: เข้างานวันนี้ 141/150 คน (94%) ไม่มีประเด็นเร่งด่วน",
            "รอคุณอนุมัติ 1 เรื่อง และมีความเสี่ยงที่ควรติดตาม 1 เรื่อง",
          ],
          "อัปเดต 08:00 น. · สรุปจาก People, Media (ตามสิทธิ์ของคุณ) · ข้อมูลตัวอย่าง",
          [
            { id: "1", title: "จอออฟไลน์ 8 จอ · Central World, Paragon", note: "ความพร้อมจอต่ำกว่าเกณฑ์ 97%", time: "10 นาทีที่แล้ว", tag: "Media", tone: "error", href: "#" },
            { id: "4", title: "อนุมัติแผนรับพนักงานใหม่ Q1/2570", note: "4 ตำแหน่ง · ฝ่ายปฏิบัติการ", time: "2 วันที่แล้ว", tag: "People", tone: "info", href: "#" },
          ]
        ),
      },
      kpis: { ...view.kpis, zone: without(view.kpis.zone, "repairs") },
      workspaces: { ...view.workspaces, zone: without(view.workspaces.zone, "asset") },
      side: { ...view.side, zone: without(view.side.zone, "2", "4") },
    };
  }
  return view;
}
