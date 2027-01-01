import { Circle, MapPin, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarEvent, CalendarTask } from "../domain/types";
import { Avatar, layerColor, Tag } from "./parts";

export function EventRow({ event, overlaps }: { event: CalendarEvent; overlaps: boolean }) {
  const PlaceIcon = event.place.kind === "room" ? MapPin : Monitor;
  return (
    <li className="box-content flex min-h-[74px] gap-3 py-2">
      <div className="flex w-11 shrink-0 flex-col justify-center">
        <span className="figma-collapse">{event.start}</span>
        <span className="figma-body-sm figma-snap text-muted-foreground">{event.end}</span>
      </div>
      <span className={cn("w-[3px] shrink-0 rounded-[2px]", layerColor(event.layer))} />
      <div className="min-w-0 flex-1">
        <div className="flex h-6 items-center justify-between gap-2">
          <h4 className="figma-collapse truncate" title={event.title}>
            {event.title}
          </h4>
          {overlaps ? <Tag tone="warning">เวลาซ้อน</Tag> : null}
        </div>
        <p className="figma-body-sm mt-1 flex items-center gap-1.5 text-muted-foreground">
          <PlaceIcon size={14} strokeWidth={2} className="shrink-0 text-foreground" aria-hidden />
          <span className="figma-snap truncate">{event.place.label}</span>
        </p>
        <div className="mt-1 flex gap-1.5">
          {event.layer === "company" ? <Tag tone="success">ผ่านการอนุมัติ</Tag> : null}
          {event.bookedByBot ? <Tag tone="secondary">บอทจองแล้ว</Tag> : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center self-center" aria-label="ผู้เข้าร่วม" role="group">
        {event.attendees.map((initials, index) => (
          <Avatar key={index} className={cn(index > 0 && "-ml-1.5")}>
            {initials}
          </Avatar>
        ))}
        {event.moreAttendees ? (
          <Avatar className="-ml-1.5 bg-muted text-muted-foreground">
            <span className="figma-body-sm figma-snap">+{event.moreAttendees}</span>
          </Avatar>
        ) : null}
      </div>
    </li>
  );
}

export function TaskRow({ task }: { task: CalendarTask }) {
  return (
    <li className="box-content flex min-h-[50px] gap-3 py-2">
      <div className="flex w-11 shrink-0 flex-col ">
        <span className="figma-caption leading-5! whitespace-nowrap text-muted-foreground">กำหนดส่ง</span>
        <span className="figma-collapse">{task.due}</span>
      </div>
      <span className={cn("w-[3px] shrink-0 rounded-[2px]", layerColor("task"))} />
      <div className="min-w-0 flex-1">
        <h4 className="figma-collapse truncate" title={task.title}>
          {task.title}
        </h4>
        <div className="mt-1 flex items-center gap-1">
          <Circle size={14} strokeWidth={2} className="shrink-0" aria-hidden />
          <span className="figma-body-sm figma-snap truncate text-muted-foreground">{task.context}</span>
          <Tag tone="info" className="ml-1">
            <span className="size-1.5 rounded-full bg-info" />
            {task.statusLabel}
          </Tag>
        </div>
      </div>
    </li>
  );
}
