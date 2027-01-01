"use client";

import { ExternalLinkIcon, GridIcon, ImageIcon, ListIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";

/** Step 1's help column: when to pick Media, a Playlist or a Layout. */
export function ContentTypeGuide() {
  const tr = trFor(useAppLocale());
  return (
    <aside className="rounded-xl border border-border p-4">
      <h2 className="text-sm font-semibold text-foreground">{tr("ไม่แน่ใจว่าจะเลือกอะไร?", "Not sure what to choose?")}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{tr("นี่คือแนวทางการเลือกประเภทเนื้อหา", "Here is how to pick a content type")}</p>
      <div className="mt-3 space-y-3">
        <Guide icon={ImageIcon} tone="text-t1-green-500 bg-t1-green-50" title={tr("เลือก Media เมื่อ", "Choose Media when")} items={[tr("คุณมีไฟล์เดียวที่ต้องการแสดงผล", "You have one file to show"), tr("ต้องการใช้ไฟล์ใน Playlist หรือ Layout", "You want the file for a Playlist or Layout"), tr("ต้องการอัปโหลดไฟล์เก็บไว้ในคลังสื่อ", "You want to upload a file to Media Library")]} />
        <Guide icon={ListIcon} tone="text-t1-blue-500 bg-t1-blue-50" title={tr("เลือก Playlist เมื่อ", "Choose Playlist when")} items={[tr("ต้องการเล่นสื่อหลายชิ้นต่อกัน", "You want to play several media in a row"), tr("ต้องการกำหนดเวลา / ระยะเวลาแต่ละชิ้น", "You want to set the duration of each one"), tr("ต้องการบริหารลำดับสื่อ", "You want to manage their order")]} />
        <Guide icon={GridIcon} tone="text-t1-purple-500 bg-t1-purple-50" title={tr("เลือก Layout เมื่อ", "Choose Layout when")} items={[tr("ต้องการแบ่งหน้าจอเป็นหลายส่วน", "You want to split the screen into parts"), tr("ต้องการแสดงสื่อหลายประเภทพร้อมกัน", "You want to show several kinds of media at once"), tr("เช่น ข่าว + สภาพอากาศ + โฆษณา", "For example news + weather + ads")]} />
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <p className="text-xs font-medium text-foreground">{tr("เรียนรู้เพิ่มเติม", "Learn more")}</p>
        <a href="#" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
          {tr("ดูคู่มือการใช้งาน", "Read the guide")} <ExternalLinkIcon />
        </a>
      </div>
    </aside>
  );
}

function Guide({ icon: Icon, tone, title, items }: { icon: typeof ImageIcon; tone: string; title: string; items: string[] }) {
  return (
    <div className="border-b border-border pb-3 last:border-0 last:pb-0">
      <div className="flex items-center gap-2.5">
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-sm font-semibold text-foreground">{title}</p>
      </div>
      <ul className="mt-1.5 list-disc space-y-0.5 pl-10 text-xs leading-5 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
