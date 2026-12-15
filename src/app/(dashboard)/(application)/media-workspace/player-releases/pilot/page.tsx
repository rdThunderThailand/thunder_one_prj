import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSession } from "@/features/auth/services/get-session";
import { getPilotTarget, listAllDevices, listPilotMembers, listPlayerReleases } from "@/features/media-workspace/player-releases/actions";
import { noCheckReason } from "@/features/media-workspace/player-releases/device-state";
import { PilotPanel } from "@/features/media-workspace/player-releases/pilot-panel";

export default async function PilotRingPage({ searchParams }: { searchParams: Promise<{ release?: string }> }) {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();
  const [members, target, releases, devices, { release }] = await Promise.all([
    listPilotMembers(), getPilotTarget(), listPlayerReleases(), listAllDevices(), searchParams,
  ]);
  // Core's member rows carry no OS, so it comes from the device list. If that list fails, the page only loses the reason.
  const noCheckReasons = "error" in devices ? {} : Object.fromEntries(devices.data.map((device) => [device.id, noCheckReason(device)]));

  return (
    <div className="grid gap-6">
      <PageHeader titleInTopbar title="Update group" subtitle="Devices that auto update first, before any wider rollout" />
      <PilotPanel
        members={members}
        target={target}
        releases={releases}
        noCheckReasons={noCheckReasons}
        preselected={release}
      />
    </div>
  );
}
