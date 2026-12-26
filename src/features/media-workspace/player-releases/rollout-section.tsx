"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/lovable/label";
import { pauseProductionTarget, setProductionLimits, setProductionTarget } from "./actions";
import { thaiError } from "./device-detail";
import type { FleetDevice } from "./device-state";
import type { Fleet } from "./fleet";
import { StackedBar } from "./rollout-bars";
import { countStatuses, STATUS_LABEL, type DeviceStatus } from "./rollout-device-status";
import { RolloutDevicesTable, type StatusFilter } from "./rollout-devices-table";
import { failureBudget, freeSlots, pauseReasonText } from "./rollout-summary";
import { TargetForm } from "./target-form";
import { countReach } from "./update-state";

// What Core uses until the first save (ADR 0029 §3 in Thunder_Core).
const DEFAULT_CAP = 10;
const DEFAULT_FAILURE_LIMIT = 2;

/** ADR 0029 §4: the rollout (Update Ring `production`) for every other device: version, pause, limits, live counts and who needs a look. */
export function RolloutSection({ fleet: { devices, approved, rollout }, isOpen, rest, onOpen }: {
  fleet: Fleet;
  /** False while Core has the rollout shut (Thunder_Core ADR 0043 decision 7). */
  isOpen: boolean;
  /** Devices that neither have their own version nor are in the update group. */
  rest: FleetDevice[];
  onOpen: (deviceId: string) => void;
}) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("in_rollout");

  const target = useMemo(() => ({ version: rollout?.version ?? null, isPaused: rollout?.paused ?? false }), [rollout]);
  const counts = useMemo(() => countStatuses(devices, target), [devices, target]);
  const cap = rollout?.in_flight_cap ?? DEFAULT_CAP;
  const failureLimit = rollout?.failure_limit ?? DEFAULT_FAILURE_LIMIT;
  const budget = failureBudget(counts.failed, counts.timed_out, failureLimit);
  const total = counts.updated + counts.updating + counts.failed + counts.timed_out + counts.unsupported + counts.waiting;
  const autoPause = rollout?.paused ? pauseReasonText(rollout.pause_reason) : null;

  async function saveLimits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setIsSending(true);
    setError("");
    const result = await setProductionLimits(Number(data.get("cap")), Number(data.get("limit")));
    setIsSending(false);
    if ("error" in result) setError(thaiError(result.error));
    else startRefresh(() => router.refresh());
  }

  return (
    <>
      {!isOpen && (
        <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
          ส่วนนี้ยังไม่เปิดใช้ เครื่องในส่วนนี้จึงยังไม่อัปเดตเอง เลือกเครื่องแล้วส่งเวอร์ชันเองได้ที่แท็บเครื่อง
        </p>
      )}
      {isOpen && autoPause && <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm">{autoPause} ดูเครื่องที่มีปัญหาด้านล่างก่อน แล้วค่อยกดอัปเดตต่อ</p>}
      {/* Core refuses every change while the rollout is shut. */}
      <fieldset disabled={!isOpen} className="contents">
        <TargetForm
          name="เครื่องที่เหลือ"
          current={rollout}
          picker={{
            approved,
            effect: (version) => `${countReach(rest, version)} จาก ${rest.length} เครื่องที่เหลือจะทยอยอัปเดต ครั้งละไม่เกิน ${cap} เครื่อง และระบบจะพักเองเมื่ออัปเดตไม่สำเร็จครบ ${failureLimit} เครื่อง ที่เหลือใช้เวอร์ชันนี้ขึ้นไปแล้วหรืออัปเดตเองไม่ได้`,
            onSave: setProductionTarget,
          }}
          onPause={pauseProductionTarget}
        />

        <form key={`${cap}-${failureLimit}`} onSubmit={(event) => void saveLimits(event)} className="flex flex-wrap items-end gap-3">
          <div className="grid gap-2">
            <Label htmlFor="rollout-cap">อัปเดตพร้อมกันไม่เกิน (เครื่อง)</Label>
            <Input id="rollout-cap" name="cap" type="number" min={1} max={10000} defaultValue={cap} disabled={isSending || isRefreshing} className="w-44" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="rollout-limit">พักเองเมื่อไม่สำเร็จครบ (เครื่อง)</Label>
            <Input id="rollout-limit" name="limit" type="number" min={1} max={100} defaultValue={failureLimit} disabled={isSending || isRefreshing} className="w-44" />
          </div>
          <Button type="submit" variant="outline" disabled={isSending || isRefreshing}>บันทึกจำนวน</Button>
        </form>
      </fieldset>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}

      {target.version && (
        <>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">อัปเดตเป็น {target.version} ถึงไหนแล้ว</h3>
              <Button variant="outline" onClick={() => router.refresh()}>รีเฟรช</Button>
            </div>
            <StackedBar
              total={total}
              segments={[
                { label: STATUS_LABEL.updated, count: counts.updated, tone: "success" },
                { label: STATUS_LABEL.updating, count: counts.updating, tone: "primary" },
                { label: STATUS_LABEL.failed, count: counts.failed, tone: "error" },
                { label: STATUS_LABEL.timed_out, count: counts.timed_out, tone: "warning" },
                { label: STATUS_LABEL.unsupported, count: counts.unsupported, tone: "neutral" },
              ]}
            />
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
              {([
                ["updating", `${counts.updating} จาก ${cap}`],
                ["waiting", String(counts.waiting)],
                ["updated", String(counts.updated)],
                ["failed", String(counts.failed)],
                ["timed_out", String(counts.timed_out)],
                ["unsupported", String(counts.unsupported)],
              ] as [DeviceStatus, string][]).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs text-muted-foreground">
                    <button type="button" onClick={() => setStatusFilter(key)} className="cursor-pointer rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {STATUS_LABEL[key]}
                    </button>
                  </dt>
                  <dd className="text-lg font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted-foreground">
              เริ่มอัปเดตเพิ่มได้อีก {freeSlots(counts.updating, cap)} เครื่อง ไม่สำเร็จแล้ว {budget.used} จาก {failureLimit} เครื่องก่อนระบบพักเอง
            </p>
          </div>
          <RolloutDevicesTable
            devices={devices}
            target={target}
            statusFilter={statusFilter}
            onStatusFilter={setStatusFilter}
            onOpen={onOpen}
          />
        </>
      )}
    </>
  );
}
