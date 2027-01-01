import type { ReactNode } from "react";
import { pausePilotTarget, pauseProductionTarget } from "./actions";
import { DeviceName } from "./device-name";
import type { Fleet, FleetLists } from "./fleet";
import { GroupSection } from "./group-section";
import { RolloutSection } from "./rollout-section";
import { TargetForm } from "./target-form";

/** ADR 0145 decision 3: the three places a device can take its version from, in the order that applies. */
export function AutoTab({ fleet, isRolloutOpen, preselected, onOpen }: {
  fleet: Fleet;
  isRolloutOpen: boolean;
  preselected: { count: number; releaseId: string | null };
  onOpen: (deviceId: string) => void;
}) {
  const own = fleet.devices.filter((device) => device.device_target);
  const inGroup = fleet.devices.filter((device) => !device.device_target && device.ring === "pilot").length;
  const rest = fleet.devices.filter((device) => !device.device_target && device.ring !== "pilot");
  return (
    <div className="grid gap-4">
      <p className="max-w-3xl text-sm text-muted-foreground">
        แต่ละเครื่องใช้เวอร์ชันจากข้อแรกที่ตรงกับตัวเองเท่านั้น ถ้าข้อนั้นพักอยู่หรือไม่มีเวอร์ชัน เครื่องจะยังไม่อัปเดต และไม่ไปใช้ข้อถัดไป
      </p>

      <Layer step={1} title="ตั้งเวอร์ชันไว้เฉพาะเครื่อง" count={own.length}>
        {own.length === 0 ? (
          <p className="text-sm text-muted-foreground">ยังไม่มีเครื่องที่ตั้งเอง</p>
        ) : (
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-sm font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">ดูรายชื่อเครื่อง</summary>
            <ul className="mt-3 grid max-h-80 overflow-y-auto rounded-lg border border-border">
              {own.map((device) => (
                <li key={device.id} className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 last:border-0">
                  <span className="min-w-0">
                    <DeviceName name={device.name} onOpen={() => onOpen(device.id)} />
                    <span className="block text-xs text-muted-foreground">{device.tenant_name ?? "ไม่มีชื่อ Tenant"}</span>
                  </span>
                  <span className="whitespace-nowrap">
                    {device.device_target?.version}
                    {device.device_target?.release_status === "revoked" && <span className="ml-2 text-error">ถูกถอนแล้ว</span>}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Layer>

      <Layer step={2} title="กลุ่มอัปเดต" count={inGroup}>
        <GroupSection fleet={fleet} preselected={preselected} onOpen={onOpen} />
      </Layer>

      <Layer step={3} title="เครื่องที่เหลือ" count={rest.length}>
        <RolloutSection fleet={fleet} isOpen={isRolloutOpen} rest={rest} onOpen={onOpen} />
      </Layer>
    </div>
  );
}

/** Without every list nothing can be counted or chosen, but a bad update must still be stoppable. */
export function PauseOnly({ lists: { target, rollout }, isRolloutOpen }: { lists: FleetLists; isRolloutOpen: boolean }) {
  const layers = [
    { name: "กลุ่มอัปเดต", list: target, onPause: pausePilotTarget },
    // Nothing is sent while the rollout is shut, so there is nothing to stop.
    ...(isRolloutOpen ? [{ name: "เครื่องที่เหลือ", list: rollout, onPause: pauseProductionTarget }] : []),
  ];
  return layers.map(({ name, list, onPause }) => "data" in list && list.data && (
    <section key={name} aria-label={name} className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-lg font-semibold">{name}</h2>
      <TargetForm name={name} current={list.data} onPause={onPause} />
    </section>
  ));
}

function Layer({ step, title, count, children }: { step: number; title: string; count: number; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-lg font-semibold">
        {step}. {title} <span className="text-sm font-normal text-muted-foreground">{count} เครื่อง</span>
      </h2>
      {children}
    </section>
  );
}
