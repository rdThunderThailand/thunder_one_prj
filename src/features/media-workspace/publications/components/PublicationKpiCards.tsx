import {
  ScheduleIcon as CalendarClock,
  EditIcon as FileEdit,
  BroadcastIcon as Radio,
  UploadIcon,
  WarningTriangleIcon as AlertTriangle,
} from "@/components/ui/icons";
import type { AppLocale } from "@/lib/app-locale";
import { LibrarySummary, LibrarySummarySkeleton } from "../../content-library/LibraryChrome";
import { trFor } from "../delivery-copy";
import type { PublicationsPage } from "../types";

// One card per badge, except Ended. The total is next to the table's title.
// Paused is not a Program state (no pause/resume exists) and there is no previous period to
// compare, so neither the card nor a % change is shown (plan §2).
export function PublicationKpiCards({ counts, locale }: { counts: PublicationsPage["counts_by_status"] | null; locale: AppLocale }) {
  if (!counts) return <LibrarySummarySkeleton count={5} />;
  const tr = trFor(locale);

  return (
    <LibrarySummary
      label="Program summary"
      cards={[
        { label: "Publishing", value: counts.publishing, detail: tr("กำลังส่ง หรือรอจอออนไลน์", "Sending, or waiting for a screen"), icon: UploadIcon, tone: "text-in-progress bg-in-progress-muted" },
        { label: "Live", value: counts.live, detail: tr("อยู่ในช่วงเวลาเล่น", "In its airing time"), icon: Radio, tone: "text-success bg-success-muted" },
        { label: "Failed", value: counts.failed, detail: tr("ขึ้นไม่สำเร็จทุกจอ", "On no screen"), icon: AlertTriangle, tone: "text-error bg-error-muted" },
        { label: "Scheduled", value: counts.scheduled, detail: tr("ยังไม่ถึงเวลาเล่น", "Starts later"), icon: CalendarClock, tone: "text-info bg-info-muted" },
        { label: "Draft", value: counts.draft, detail: tr("ยังไม่เผยแพร่", "Not published"), icon: FileEdit, tone: "text-muted-foreground bg-muted" },
      ]}
    />
  );
}
