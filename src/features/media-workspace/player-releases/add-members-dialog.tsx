"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/Dialog";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { SearchInput } from "@/components/ui/SearchInput";
import { addPilotMember } from "./actions";
import { BlockerDialog } from "./blocker-dialog";
import { runningVersion, thaiError } from "./device-detail";
import { pilotBlocker, type FleetDevice } from "./device-state";
import { tenantCounts } from "./send-plan";
import { countReach, type FleetTargets } from "./update-state";

function offerText({ version, isPaused }: FleetTargets["group"]): string {
  if (!version) return "ยังไม่ได้ตั้งเวอร์ชันของกลุ่มอัปเดต เครื่องจึงยังไม่ได้รับอะไร";
  if (isPaused) return `กลุ่มอัปเดตพักอยู่ เครื่องที่เพิ่มจะได้รับ ${version} เมื่อกดอัปเดตต่อ`;
  return `เครื่องที่เพิ่มจะได้รับ ${version} และติดตั้งเองถ้าใหม่กว่าที่ใช้อยู่`;
}

/** ADR 0028 §11 item 4, and amendment 5 item 7 for the confirm: adds any device that passes the guards to the update group, also one that has nothing to install yet. */
export function AddMembersDialog({ devices, group }: {
  devices: FleetDevice[];
  group: FleetTargets["group"];
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);

  const needle = text.trim().toLowerCase();
  const outside = devices.filter((device) => !device.ring);
  const shown = outside.filter((device) => !needle || [device.name, device.tenant_name].some((value) => value?.toLowerCase().includes(needle)));

  const chosen = outside.filter(({ id }) => picked.has(id));
  const reach = group.version ? countReach(chosen.filter((device) => !device.device_target), group.version) : 0;

  // One audited call per device; each stands alone, so a failure leaves the others in place.
  async function add() {
    setIsBusy(true);
    const problems: string[] = [];
    const failed = new Set<string>();
    for (const device of chosen) {
      const result = await addPilotMember(device.id);
      if ("error" in result) {
        problems.push(`${device.name}: ${thaiError(result.error)}`);
        failed.add(device.id);
      }
    }
    setIsBusy(false);
    setIsConfirming(false);
    setFailures(problems);
    setPicked(failed);
    if (failed.size === 0) setIsOpen(false);
    router.refresh();
  }

  function onOpenChange(next: boolean) {
    if (isBusy) return;
    setIsOpen(next);
    setIsConfirming(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">เพิ่มเครื่อง</Button>
      </DialogTrigger>
      <DialogContent className={isConfirming ? "sm:max-w-lg" : "max-h-[90dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-2xl"}>
        {isConfirming ? (
          <>
            <DialogHeader>
              <DialogTitle>เพิ่ม {chosen.length} เครื่องเข้ากลุ่มอัปเดต?</DialogTitle>
              <DialogDescription>
                {offerText(group)}
                {group.version && ` มี ${reach} จาก ${chosen.length} เครื่องที่ใช้เวอร์ชันเก่ากว่าและอัปเดตเองได้`}
              </DialogDescription>
            </DialogHeader>
            <ul className="grid max-h-40 gap-1 overflow-y-auto rounded-lg border border-border p-3 text-sm">
              {tenantCounts(chosen).map((tenant) => (
                <li key={tenant.id} className="flex justify-between gap-3">
                  <span className="truncate">{tenant.name}</span>
                  <span className="shrink-0 text-muted-foreground">{tenant.count} เครื่อง</span>
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button variant="outline" disabled={isBusy} onClick={() => setIsConfirming(false)}>ย้อนกลับ</Button>
              <Button disabled={isBusy} onClick={() => void add()}>{isBusy ? "กำลังเพิ่ม…" : "เพิ่มเข้ากลุ่ม"}</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>เพิ่มเครื่องเข้ากลุ่มอัปเดต</DialogTitle>
              <DialogDescription>
                {offerText(group)}
              </DialogDescription>
            </DialogHeader>
            <SearchInput label="ค้นหาเครื่อง" placeholder="ค้นหาเครื่องหรือ Tenant" value={text} onChange={(event) => setText(event.target.value)} />
            <ul className="grid content-start overflow-y-auto rounded-lg border border-border">
              {shown.length === 0 && <li className="p-4 text-sm text-muted-foreground">ไม่พบเครื่อง</li>}
              {shown.map((device) => {
                const blocker = pilotBlocker(device);
                const inputId = `add-${device.id}`;
                return (
                  <li key={device.id} className="flex items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-0">
                    <Checkbox
                      id={inputId}
                      checked={picked.has(device.id)}
                      disabled={isBusy || blocker !== null}
                      onCheckedChange={(next) => setPicked((current) => {
                        const copy = new Set(current);
                        if (next === true) copy.add(device.id);
                        else copy.delete(device.id);
                        return copy;
                      })}
                    />
                    <label htmlFor={inputId} className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{device.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{device.tenant_name ?? "ไม่มีชื่อ Tenant"}</span>
                      {device.device_target && <span className="block text-xs text-muted-foreground">ตั้ง {device.device_target.version} เฉพาะเครื่องนี้ไว้ จึงยังไม่ได้เวอร์ชันของกลุ่ม</span>}
                    </label>
                    {blocker ? <BlockerDialog device={device} blocker={blocker} /> : <span className="text-muted-foreground">{runningVersion(device) ?? "ไม่ทราบ"}</span>}
                  </li>
                );
              })}
            </ul>
            <div className="grid gap-2">
              {failures.length > 0 && <ul role="alert" className="text-sm text-error">{failures.map((failure) => <li key={failure}>{failure}</li>)}</ul>}
              <DialogFooter>
                <Button variant="outline" disabled={isBusy} onClick={() => setIsOpen(false)}>ปิด</Button>
                <Button disabled={isBusy || chosen.length === 0} onClick={() => setIsConfirming(true)}>
                  เพิ่ม {chosen.length} เครื่อง
                </Button>
              </DialogFooter>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
