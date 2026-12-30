import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSession } from "@/features/auth/services/get-session";
import { getPilotTarget, getRolloutStatus, isRolloutOpen, listAllDevices, listPilotMembers, listPlayerReleases } from "@/features/media-workspace/player-releases/actions";
import { RegisterDeviceDialog } from "@/features/media-workspace/player-releases/register-device-dialog";
import { UpdatePage } from "@/features/media-workspace/player-releases/update-page";

async function loadFleet() {
  const [devices, releases, target, members, rollout, isOpen] = await Promise.all([
    listAllDevices(), listPlayerReleases(), getPilotTarget(), listPilotMembers(), getRolloutStatus(), isRolloutOpen(),
  ]);
  return { lists: { devices, releases, target, members, rollout }, isOpen, loadedAt: Date.now() };
}

export default async function PlayerUpdatePage() {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();
  const { lists, isOpen, loadedAt } = await loadFleet();

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        titleInTopbar
        title="อัปเดต Player"
        subtitle="เลือกเวอร์ชัน แล้วอัปเดตเครื่องที่พร้อม"
        actions={<RegisterDeviceDialog tenants={session.availableTenants.map(({ id, name }) => ({ id, name }))} />}
      />
      <UpdatePage
        lists={lists}
        isRolloutOpen={isOpen}
        loadedAt={loadedAt}
        servedTenantIds={session.availableTenants.map((tenant) => tenant.id)}
      />
    </div>
  );
}
