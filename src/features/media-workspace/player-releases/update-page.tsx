"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { useLeaveGuard } from "../editor-lifecycle/useLeaveGuard";
import { AutoTab, PauseOnly } from "./auto-tab";
import { DevicePanel, type EditState } from "./device-panel";
import { DevicesTab } from "./devices-tab";
import { DiscardDialog } from "./discard-dialog";
import { missingLists, toFleet, type FleetLists } from "./fleet";
import { LoadFailed } from "./load-failed";
import { VersionsTab } from "./versions-tab";

const TABS = [
  { id: "devices", label: "เครื่อง" },
  { id: "versions", label: "เวอร์ชัน" },
  { id: "auto", label: "อัปเดตอัตโนมัติ" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** ADR 0145: one page for updating Players. The tab lives in the URL; every tab reads the same loaded lists. */
export function UpdatePage({ lists, loadedAt, servedTenantIds }: {
  lists: FleetLists;
  loadedAt: number;
  /** Tenants Thunder One serves (session's available tenants). Canvas output can be changed only there. */
  servedTenantIds: string[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const tab = TABS.find(({ id }) => id === params.get("tab"))?.id ?? "devices";
  const fleet = useMemo(() => toFleet(lists, loadedAt), [lists, loadedAt]);
  // A jump from the versions tab starts the devices tab over: its button counts the whole fleet, so no old filter or tick may stay.
  const [jump, setJump] = useState<{ count: number; releaseId?: string }>({ count: 0 });
  const [groupPick, setGroupPick] = useState({ count: 0, releaseId: params.get("release") });
  const [openId, setOpenId] = useState<string | null>(null);
  const [edit, setEdit] = useState<EditState>("clean");
  /** Where to go once the unsaved changes are thrown away: another device (`to` null closes the panel) or another page. */
  const [leaving, setLeaving] = useState<{ to: string | null; href?: string } | null>(null);
  const opened = fleet?.devices.find((device) => device.id === openId);
  // The panel leaves the sidebar clickable. Reload and closing the browser tab use the browser's own prompt.
  useLeaveGuard(!!opened && edit === "dirty", (href) => setLeaving({ to: null, href }));

  function go(next: Tab, release?: string) {
    const query = new URLSearchParams({ ...(next !== "devices" && { tab: next }), ...(release && { release }) }).toString();
    window.history.pushState(null, "", query ? `${pathname}?${query}` : pathname);
  }

  function open(id: string | null) {
    if (id === openId || (opened && edit === "saving")) return;
    if (opened && edit === "dirty") setLeaving({ to: id });
    else setOpenId(id);
  }

  const failed = !fleet && <LoadFailed names={missingLists(lists)} />;
  return (
    <>
      <Tabs variant="underline" value={tab} onValueChange={(next) => go(next as Tab)}>
        <TabsList aria-label="ส่วนของหน้าอัปเดต Player" className="overflow-x-auto">
          {TABS.map(({ id, label }) => (
            <TabsTrigger key={id} value={id} className="whitespace-nowrap">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* All three stay mounted: ticks and filters survive a look at another tab, and so does the answer of a request still running. */}
        <TabsContent value="devices" forceMount className="data-[state=inactive]:hidden">
          {fleet ? (
            <DevicesTab
              key={jump.count}
              fleet={fleet}
              initialReleaseId={jump.releaseId}
              onOpen={open}
              onSeeGroup={() => go("auto")}
              onSeeVersions={() => go("versions")}
            />
          ) : failed}
        </TabsContent>

        <TabsContent value="versions" forceMount className="data-[state=inactive]:hidden">
          <VersionsTab
            releases={lists.releases}
            fleet={fleet}
            missing={missingLists(lists)}
            onUpdateDevices={(releaseId) => {
              setJump(({ count }) => ({ count: count + 1, releaseId }));
              go("devices");
            }}
            onSetForGroup={(releaseId) => {
              setGroupPick(({ count }) => ({ count: count + 1, releaseId }));
              go("auto", releaseId);
            }}
          />
        </TabsContent>

        <TabsContent value="auto" forceMount className="data-[state=inactive]:hidden">
          {fleet ? (
            <AutoTab fleet={fleet} preselected={groupPick} onOpen={open} />
          ) : (
            <div className="grid gap-4">
              {failed}
              <PauseOnly lists={lists} />
            </div>
          )}
        </TabsContent>
      </Tabs>

      {fleet && opened && (
        <DevicePanel
          device={opened}
          fleet={fleet}
          canSetCanvas={servedTenantIds.includes(opened.tenant_id)}
          onEditChange={setEdit}
          onClose={() => open(null)}
        />
      )}
      {leaving && (
        <DiscardDialog
          deviceName={opened?.name ?? ""}
          onStay={() => setLeaving(null)}
          onDiscard={() => {
            setOpenId(leaving.to);
            setLeaving(null);
            if (leaving.href) router.push(leaving.href);
          }}
        />
      )}
    </>
  );
}
