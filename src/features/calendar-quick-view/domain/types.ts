export type CalendarLayer = "company" | "personal" | "task";
export type CalendarView = "popover" | "agenda" | "create";

export interface CalendarEvent {
  id: string;
  /** Company events reach the calendar only after approval, and are read-only here. */
  layer: "company" | "personal";
  title: string;
  /** yyyy-mm-dd in Bangkok time. */
  date: string;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
  place: { kind: "room" | "online"; label: string };
  bookedByBot?: boolean;
  /** Initials of the people shown; `moreAttendees` counts the rest. */
  attendees: string[];
  moreAttendees?: number;
}

export interface CalendarTask {
  id: string;
  title: string;
  /** Due day, yyyy-mm-dd in Bangkok time. */
  date: string;
  /** HH:mm */
  due: string;
  context: string;
  statusLabel: string;
}

export interface CalendarHoliday {
  date: string;
  name: string;
}

export interface MeetingDraft {
  title: string;
  date: string;
  start: string;
  end: string;
  attendees: { id: string; name: string; initials: string }[];
  type: "online" | "room";
  equipment: string[];
  calendar: "personal" | "company";
  details: string;
  /** Room the bot has already booked for this draft. */
  bookedRoom?: string;
  /** A clash, with a slot that suits everyone. */
  conflict?: { message: string; start: string; end: string };
}

export interface CalendarSource {
  /** null when neither Google Calendar nor Outlook is connected. */
  connection: { provider: "Google Calendar" | "Outlook"; syncedAt: string } | null;
  events: CalendarEvent[];
  tasks: CalendarTask[];
  holidays: CalendarHoliday[];
  /** Prefills the create form. */
  draft?: MeetingDraft;
  /** Shows the "ข้อมูลตัวอย่าง" badge. */
  isSample?: boolean;
}
