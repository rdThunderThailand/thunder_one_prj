"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { pausePilotTarget, removePilotMember, setPilotTarget } from "./actions";
import { AddMembersDialog } from "./add-members-dialog";
import { runningVersion, thaiError, updateOf } from "./device-detail";
import { DeviceName } from "./device-name";
import { formatThaiTime, noCheckReason } from "./device-state";
import type { Fleet } from "./fleet";
import { StageBar } from "./rollout-bars";
import { TargetForm } from "./target-form";
import { countReach, groupOfferOf } from "./update-state";

/** ADR 0028 §11: the update group (Update Ring `pilot`): its version, pausing it, and adding or removing devices without sending. */
export function GroupSection({ fleet, preselected, onOpen }: {
  fleet: Fleet;
  /** A version sent here from the versions tab; `count` rises each time, so sending the same one again starts the choice over. */
  preselected: { count: number; releaseId: string | null };
  onOpen: (deviceId: string) => void;
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [isRemoving, setIsRemoving] = useState(false);

  const { members, targets } = fleet;
  const byId = new Map(fleet.devices.map((device) => [device.id, device]));
  const memberIds = members.flatMap(({ device }) => (device ? [device.id] : []));
  const removing = memberIds.filter((id) => picked.has(id));
  const isAllPicked = memberIds.length > 0 && removing.length === memberIds.length;
  const own = memberIds.filter((id) => byId.get(id)?.device_target).length;
  const following = fleet.devices.filter((device) => device.ring === "pilot" && !device.device_target);
  const nameOf = (id: string) => byId.get(id)?.name ?? members.find(({ device }) => device?.id === id)?.device?.name ?? id;

  // ADR 0028 amendment 5 item 7: one audited call per device; a failure leaves the others removed.
  async function remove() {
    setIsBusy(true);
    const problems: string[] = [];
    for (const id of removing) {
      const result = await removePilotMember(id);
      if ("error" in result) problems.push(`${nameOf(id)}: ${thaiError(result.error)}`);
    }
    setIsBusy(false);
    setIsRemoving(false);
    setPicked(new Set());
    setFailures(problems);
    router.refresh();
  }

  const toggle = (id: string, isOn: boolean) => setPicked((current) => {
    const next = new Set(current);
    if (isOn) next.add(id);
    else next.delete(id);
    return next;
  });

  return (
    <>
      <TargetForm
        key={preselected.count}
        name="กลุ่มอัปเดต"
        current={fleet.target}
        picker={{
          approved: fleet.approved,
          preselected: preselected.releaseId,
          effect: (version) => `${countReach(following, version)} จาก ${memberIds.length} เครื่องในกลุ่มจะดาวน์โหลดและติดตั้งเองในช่วงเวลาติดตั้ง ที่เหลือใช้เวอร์ชันนี้ขึ้นไปแล้ว อัปเดตเองไม่ได้ หรือตั้งเวอร์ชันเองไว้`,
          onSave: setPilotTarget,
        }}
        onPause={pausePilotTarget}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">
          เครื่องในกลุ่ม {memberIds.length} เครื่อง
          {own > 0 && <span className="text-sm font-normal text-muted-foreground"> รวม {own} เครื่องที่ตั้งเวอร์ชันเองไว้</span>}
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" disabled={isBusy || removing.length === 0} onClick={() => setIsRemoving(true)}>
            {removing.length > 0 ? `เอา ${removing.length} เครื่องออกจากกลุ่ม` : "เอาออกจากกลุ่ม"}
          </Button>
          <AddMembersDialog devices={fleet.devices} offerLabel={targets.group.version} />
        </div>
      </div>
      {failures.length > 0 && (
        <div role="alert" className="grid gap-1 text-sm text-error">
          <p>เอาออกไม่สำเร็จ {failures.length} เครื่อง:</p>
          <ul>{failures.map((failure) => <li key={failure}>{failure}</li>)}</ul>
        </div>
      )}
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground">ยังไม่มีเครื่องในกลุ่ม</p>
      ) : (
        <div className="max-h-112 overflow-auto rounded-lg border border-border">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="w-10 p-3">
                  <Checkbox
                    aria-label="เลือกทุกเครื่องในกลุ่ม"
                    checked={isAllPicked}
                    disabled={isBusy}
                    onCheckedChange={(next) => setPicked(next === true ? new Set(memberIds) : new Set())}
                  />
                </th>
                <th className="p-3">เครื่อง</th>
                <th className="p-3">เวอร์ชัน</th>
                <th className="p-3">เช็คอัปเดตล่าสุด</th>
                <th className="p-3">การอัปเดต</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const id = member.device?.id;
                const device = id ? byId.get(id) : undefined;
                const tooOld = device && noCheckReason(device);
                return (
                  <tr key={id ?? member.added_at} className="border-b border-border last:border-0">
                    <td className="p-3">
                      {id && <Checkbox aria-label={`เลือก ${nameOf(id)}`} checked={picked.has(id)} disabled={isBusy} onCheckedChange={(next) => toggle(id, next === true)} />}
                    </td>
                    <td className="p-3">
                      {device ? <DeviceName name={device.name} onOpen={() => onOpen(device.id)} /> : member.device?.name ?? "เครื่องที่ถูกลบแล้ว"}
                      {device && <span className="block text-xs text-muted-foreground">{device.tenant_name ?? "ไม่มีชื่อ Tenant"}</span>}
                    </td>
                    <td className="p-3">{(device ? runningVersion(device) : member.last_check?.app_version) ?? "ไม่ทราบ"}</td>
                    <td className="p-3">
                      {formatThaiTime(member.last_check?.checked_at)}
                      {tooOld && <span className="block text-xs text-muted-foreground">อัปเดตเองไม่ได้: {tooOld}</span>}
                    </td>
                    <td className="p-3">
                      <StageBar progress={device ? updateOf(device, groupOfferOf(device, targets)) : null} />
                      {device?.device_target && <span className="block text-xs text-muted-foreground">ตั้ง {device.device_target.version} เฉพาะเครื่องนี้</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AlertDialog open={isRemoving} onOpenChange={(next) => { if (!isBusy) setIsRemoving(next); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>เอา {removing.length} เครื่องออกจากกลุ่มอัปเดต?</AlertDialogTitle>
            <AlertDialogDescription>เครื่องจะไม่ได้รับเวอร์ชันของกลุ่มอีก เวอร์ชันที่ติดตั้งไปแล้วยังอยู่</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBusy}>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              disabled={isBusy}
              onClick={(event) => {
                event.preventDefault();
                void remove();
              }}
            >
              {isBusy ? "กำลังเอาออก…" : "เอาออกจากกลุ่ม"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
