"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { CalendarIcon, MonitorIcon, PlayIcon, PriorityIcon, SpeakerOffIcon, SpeakerOnIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { ONE_TIME } from "../program-text";
import { trFor, type Tr } from "../delivery-copy";
import { ContentPicture } from "./edit/ProgramContentThumb";

/** The read-only running total of the draft beside steps 3 and 5: a still picture, then where, when and how. */
export function ProgramSummaryRail({ title, summary }: { title: string; summary: DraftSummary }) {
  const tr = trFor(useAppLocale());
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <ContentPicture
        summary={summary.picture}
        name={summary.contentName}
        className="w-full"
      />
      <div>
        <p className="break-words text-base font-semibold text-foreground">{summary.name || tr("ยังไม่ได้ตั้งชื่อ Program", "No Program name yet")}</p>
        {summary.typeText && (
          <Badge
            variant="neutral"
            className="mt-1"
          >
            {summary.typeText}
          </Badge>
        )}
        {summary.isMismatch && (
          <p className="mt-2 text-xs text-warning">{tr(
            `สื่อที่เลือกไว้ไม่ใช่${summary.typeText ?? "ประเภทนี้"} กลับไปเลือกสื่อใหม่ในขั้น 1`,
            `The chosen content is not of this type${summary.typeText ? ` (${summary.typeText})` : ""}. Choose again in step 1.`,
          )}</p>
        )}
      </div>
      <ul className="flex flex-col">
        <RailRow
          icon={<MonitorIcon />}
          {...whereRow(summary, tr)}
        />
        <RailRow
          icon={<CalendarIcon />}
          {...whenRow(summary, tr)}
        />
        <RailRow
          icon={summary.sound === null ? <PlayIcon /> : summary.isSoundOff ? <SpeakerOffIcon /> : <SpeakerOnIcon />}
          {...howRow(summary, tr)}
        />
        <RailRow
          icon={<PriorityIcon />}
          title={`${tr("ความสำคัญ", "Priority")}: ${tr(summary.priority.label, summary.priority.labelEn)}`}
          detail={tr("ถ้าเวลาทับกัน Program ที่ความสำคัญสูงกว่าจะได้เล่น", "When Programs overlap, the one with the higher priority plays")}
        />
      </ul>
    </Card>
  );
}

type RowText = { title: string; detail: string | null };

function whereRow({ target, channelNames }: DraftSummary, tr: Tr): RowText {
  if (!target.label) return { title: tr("ยังไม่ได้เลือกจอ", "No screens chosen yet"), detail: null };
  if (target.reach) return { title: target.label, detail: target.reach };
  const names = channelNames.filter((name) => name !== null);
  return { title: target.label, detail: channelNames.length === 1 ? "1 Channel" : names.join(", ") || null };
}

function whenRow({ scheduleText, timezoneText }: DraftSummary, tr: Tr): RowText {
  if (!scheduleText) return { title: tr("ยังไม่ได้ตั้งเวลา", "No schedule yet"), detail: null };
  const { title, dates, hours } = scheduleText;
  if (title === tr(...ONE_TIME)) return { title: dates, detail: `${hours} · ${timezoneText}` };
  return { title: hours ? `${title} ${hours}` : title, detail: `${dates} · ${timezoneText}` };
}

function howRow({ type, sound, repeat }: DraftSummary, tr: Tr): RowText {
  if (type === "composition") return { title: tr("แต่ละ Zone เล่นแยกกัน", "Each Zone plays on its own"), detail: tr("ตามที่ตั้งไว้ใน Layout", "As set in the Layout") };
  return sound === null ? { title: repeat, detail: null } : { title: `${tr("เสียง", "Sound")}: ${tr(sound, sound.toLowerCase())}`, detail: repeat };
}

function RailRow({ icon, title, detail }: RowText & { icon: ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-t border-border py-3 last:pb-0">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <div className="min-w-0 break-words">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </div>
    </li>
  );
}
