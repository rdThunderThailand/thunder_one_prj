import { notFound } from "next/navigation";
import { CalendarQuickView } from "@/features/calendar-quick-view";
import { SAMPLE_NOT_CONNECTED, SAMPLE_SOURCE, SAMPLE_TODAY } from "@/features/calendar-quick-view/fixtures";

// Development only: one Calendar Quick View state, open on load, to compare with Figma section 09.
// Without ?view it shows the closed chip as the real app gets it, with no source.
const VIEWS = {
  popover: { initialView: "popover", source: SAMPLE_SOURCE },
  drawer: { initialView: "agenda", source: SAMPLE_SOURCE },
  create: { initialView: "create", source: SAMPLE_SOURCE },
  "not-connected": { initialView: "agenda", source: SAMPLE_NOT_CONNECTED },
} as const;

export default async function ShellPocCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view } = await searchParams;
  const props = view && Object.hasOwn(VIEWS, view) ? VIEWS[view as keyof typeof VIEWS] : {};

  return (
    <main className="platform-shell min-h-screen bg-background">
      {/* The chip's place in the frame: right edge 213px from the frame's, 18px from the top. */}
      <div className="absolute right-[213px] top-[18px]">
        <CalendarQuickView today={SAMPLE_TODAY} {...props} />
      </div>
    </main>
  );
}
