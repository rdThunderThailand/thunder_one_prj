import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import type { FleetRow } from "./devices-tab";
import { DeviceRow } from "./device-row";

const PAGE = 15;

/** Devices under their Tenant. A Tenant's box ticks all its rows here, also the ones not on screen yet. Mount with the list's identity as key. */
export function DeviceTable({ rows, chosenVersion, picked, isDisabled, onToggle, onOpen, onRetry }: {
  /** One bucket, already filtered. */
  rows: FleetRow[];
  chosenVersion: string;
  picked: Set<string>;
  isDisabled: boolean;
  onToggle: (ids: string[], isOn: boolean) => void;
  onOpen: (id: string) => void;
  onRetry: (row: FleetRow) => void;
}) {
  const [isAll, setIsAll] = useState(false);
  const canPick = rows[0]?.state.bucket === "ready";
  const byTenant = Map.groupBy(rows, ({ device }) => device.tenant_id);
  // Tenants keep the order of their first row, so failed devices stay on top.
  const ordered = [...byTenant.values()].flat();
  const shown = Map.groupBy(isAll ? ordered : ordered.slice(0, PAGE), ({ device }) => device.tenant_id);
  const ids = (list: FleetRow[]) => list.map(({ device }) => device.id);
  const isTicked = (list: FleetRow[]) => list.length > 0 && list.every(({ device }) => picked.has(device.id));

  return (
    <div className="grid gap-3">
      <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-2xl text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {canPick && (
                <th className="w-10 p-3">
                  <Checkbox aria-label="เลือกทุกเครื่องในรายการนี้" checked={isTicked(rows)} disabled={isDisabled} onCheckedChange={(on) => onToggle(ids(rows), on === true)} />
                </th>
              )}
              <th className="p-3">เครื่อง</th>
              <th className="p-3">เวอร์ชัน</th>
              <th className="p-3">เห็นล่าสุด</th>
              <th className="p-3">การอัปเดต</th>
            </tr>
          </thead>
          {[...shown].map(([tenantId, visible]) => {
            const whole = byTenant.get(tenantId) ?? visible;
            const name = visible[0].device.tenant_name ?? "ไม่มีชื่อ Tenant";
            return (
              <tbody key={tenantId}>
                <tr className="border-b border-border bg-muted">
                  {canPick && (
                    <td className="px-3 py-2">
                      <Checkbox aria-label={`เลือกทุกเครื่องของ ${name}`} checked={isTicked(whole)} disabled={isDisabled} onCheckedChange={(on) => onToggle(ids(whole), on === true)} />
                    </td>
                  )}
                  <th scope="rowgroup" colSpan={4} className="px-3 py-2 font-semibold">
                    {name} <span className="font-normal text-muted-foreground">{whole.length} เครื่อง</span>
                  </th>
                </tr>
                {visible.map((row) => (
                  <DeviceRow
                    key={row.device.id}
                    row={row}
                    chosenVersion={chosenVersion}
                    isPicked={picked.has(row.device.id)}
                    isDisabled={isDisabled}
                    onToggle={onToggle}
                    onOpen={onOpen}
                    onRetry={onRetry}
                  />
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
      {!isAll && rows.length > PAGE && (
        <Button variant="outline" className="justify-self-center" onClick={() => setIsAll(true)}>แสดงอีก {rows.length - PAGE} เครื่อง</Button>
      )}
    </div>
  );
}
