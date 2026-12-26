import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { MonitorIcon } from "@/components/ui/icons";
import { getSession } from "@/features/auth/services/get-session";
import { getPilotTarget, getRolloutStatus, listAllDevices, listPilotMembers, listPlayerReleases } from "@/features/media-workspace/player-releases/actions";
import { AllDevicesPanel } from "@/features/media-workspace/player-releases/all-devices-panel";
import { compareVersions } from "@/features/media-workspace/player-releases/device-detail";
import { LoadFailed } from "@/features/media-workspace/player-releases/load-failed";
import { fleetTargets } from "@/features/media-workspace/player-releases/update-state";

const LINK = "inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default async function AllDevicesPage() {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader
        titleInTopbar
        title="Device ทั้งหมด"
        subtitle="เลือกเวอร์ชัน แล้วส่งให้เครื่องที่พร้อมอัปเดต"
        actions={<Link href="/media-workspace/player-releases/pilot" className={LINK}>กลุ่มอัปเดต</Link>}
      />
      <Devices servedTenantIds={session.availableTenants.map((tenant) => tenant.id)} />
    </div>
  );
}

async function loadFleet() {
  const lists = await Promise.all([listAllDevices(), listPlayerReleases(), getPilotTarget(), listPilotMembers(), getRolloutStatus()]);
  return { lists, loadedAt: Date.now() };
}

async function Devices({ servedTenantIds }: { servedTenantIds: string[] }) {
  const { lists: [devices, releases, target, members, rollout], loadedAt } = await loadFleet();
  if ("error" in devices || "error" in releases || "error" in target || "error" in members || "error" in rollout) {
    const named = { รายการเครื่อง: devices, รายการเวอร์ชัน: releases, เวอร์ชันของกลุ่มอัปเดต: target, เครื่องในกลุ่มอัปเดต: members, "สถานะ Rollout": rollout };
    return <LoadFailed names={Object.entries(named).flatMap(([name, result]) => ("error" in result ? [name] : []))} />;
  }
  const newestFirst = releases.data.toSorted((a, b) => compareVersions(b.version, a.version));
  const approved = newestFirst.flatMap(({ admitted, version }) => (admitted?.status === "ready" ? [{ id: admitted.id, version }] : []));
  if (approved.length === 0) {
    return (
      <EmptyState
        icon={MonitorIcon}
        title="ยังไม่มีเวอร์ชันที่อนุมัติแล้ว"
        detail="อนุมัติเวอร์ชันในหน้า Player releases ก่อน แล้วค่อยส่งให้เครื่อง"
        action={<Link href="/media-workspace/player-releases" className={LINK}>ไปที่ Player releases</Link>}
      />
    );
  }
  return (
    <AllDevicesPanel
      devices={devices.data}
      releases={approved}
      waitingVersions={newestFirst.flatMap(({ admitted, version }) => (admitted ? [] : [version]))}
      targets={fleetTargets(target.data, members.data, approved, rollout.data)}
      loadedAt={loadedAt}
      servedTenantIds={servedTenantIds}
    />
  );
}
