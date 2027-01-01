import { notFound } from "next/navigation";
import { PlatformShellFrame } from "@/components/layout/PlatformShellFrame";
import { ShortcutPlatformProvider } from "@/components/layout/ShortcutPlatform";
import { HomePreview } from "@/features/platform-home";

// Development only: the shell and home filled with the Figma example content, so a screenshot can be
// compared with the frame. No session and no Core calls. Not reachable in a production build.
const USERS = {
  executive: { userName: "คุณกุ้ง ท.", roleLabel: "ผู้บริหาร" },
  manager: { userName: "คุณนภัสสร ก.", roleLabel: "ผู้จัดการ" },
  employee: { userName: "คุณปรียา ท.", roleLabel: "พนักงาน" },
} as const;

const STATES = ["ready", "loading", "empty", "error", "partial"] as const;

export default async function ShellPocPage({
  params,
  searchParams,
}: {
  params: Promise<{ persona: string }>;
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { persona } = await params;
  const { state } = await searchParams;
  if (persona !== "executive" && persona !== "manager" && persona !== "employee") notFound();

  return (
    <ShortcutPlatformProvider platform="apple">
      <PlatformShellFrame
        {...USERS[persona]}
        avatarUrl={null}
        locale="th"
        tenantId={null}
        tenantName={null}
        availableTenants={[]}
        today="2026-12-16"
        activeHref="/mission-control"
        allowedAppIds={state === "partial" ? ["people", "media-workspace"] : null}
      >
        <HomePreview persona={persona} state={STATES.find((s) => s === state) ?? "ready"} />
      </PlatformShellFrame>
    </ShortcutPlatformProvider>
  );
}
