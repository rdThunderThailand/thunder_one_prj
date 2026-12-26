import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSession } from "@/features/auth/services/get-session";
import { getPilotTarget, getRolloutStatus, listAllDevices, listPilotMembers, listPlayerReleases } from "@/features/media-workspace/player-releases/actions";
import { UpdatePage } from "@/features/media-workspace/player-releases/update-page";

async function loadFleet() {
  const [devices, releases, target, members, rollout] = await Promise.all([
    listAllDevices(), listPlayerReleases(), getPilotTarget(), listPilotMembers(), getRolloutStatus(),
  ]);
  return { lists: { devices, releases, target, members, rollout }, loadedAt: Date.now() };
}

export default async function PlayerUpdatePage() {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();
  const { lists, loadedAt } = await loadFleet();

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        titleInTopbar
        title="อัปเดต Player"
        subtitle="เลือกเวอร์ชัน แล้วอัปเดตเครื่องที่พร้อม"
      />
      <UpdatePage
        lists={lists}
        loadedAt={loadedAt}
        servedTenantIds={session.availableTenants.map((tenant) => tenant.id)}
      />
    </div>
  );
}
