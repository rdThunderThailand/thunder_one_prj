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

/** ADR 0028 §11 item 4: adds any device that passes the guards to the update group, also one that has nothing to install yet. */
export function AddMembersDialog({ devices, offerLabel }: {
  /** Every Media Device, or null when the list could not be loaded. */
  devices: FleetDevice[] | null;
  /** The version the group installs right now, or null when none is set. */
  offerLabel: string | null;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [isBusy, setIsBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);

  const needle = text.trim().toLowerCase();
  const outside = (devices ?? []).filter((device) => !device.ring);
  const shown = outside.filter((device) => !needle || [device.name, device.tenant_name].some((value) => value?.toLowerCase().includes(needle)));

  // One audited call per device; each stands alone, so a failure leaves the others in place.
  async function add() {
    setIsBusy(true);
    const problems: string[] = [];
    const failed = new Set<string>();
    for (const device of outside.filter(({ id }) => picked.has(id))) {
      const result = await addPilotMember(device.id);
      if ("error" in result) {
        problems.push(`${device.name}: ${thaiError(result.error)}`);
        failed.add(device.id);
      }
    }
    setIsBusy(false);
    setFailures(problems);
    setPicked(failed);
    if (failed.size === 0) setIsOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(next) => { if (!isBusy) setIsOpen(next); }}>
      <DialogTrigger asChild>
        <Button variant="outline">Add devices</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>เพิ่มเครื่องเข้ากลุ่มอัปเดต</DialogTitle>
          <DialogDescription>
            {offerLabel
              ? `เครื่องที่เพิ่มจะได้รับ ${offerLabel} และติดตั้งเองถ้าใหม่กว่าที่ใช้อยู่`
              : "ยังไม่ได้ตั้งเวอร์ชันของกลุ่มอัปเดต เครื่องจึงยังไม่ได้รับอะไร"}
          </DialogDescription>
        </DialogHeader>
        <SearchInput label="ค้นหาเครื่อง" placeholder="ค้นหาเครื่องหรือ Tenant" value={text} onChange={(event) => setText(event.target.value)} />
        <ul className="grid content-start overflow-y-auto rounded-lg border border-border">
          {!devices && <li role="alert" className="p-4 text-sm text-error">โหลดรายการเครื่องไม่สำเร็จ รีเฟรชหน้าอีกครั้ง</li>}
          {devices && shown.length === 0 && <li className="p-4 text-sm text-muted-foreground">ไม่พบเครื่อง</li>}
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
            <Button disabled={isBusy || picked.size === 0} onClick={() => void add()}>
              {isBusy ? "กำลังเพิ่ม…" : `เพิ่ม ${picked.size} เครื่อง`}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
