"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { HEALTH, runningVersion, updateOf } from "./device-detail";
import { DeviceName } from "./device-name";
import { formatThaiTime, isRetired, type FleetDevice } from "./device-state";
import { StageBar } from "./rollout-bars";
import {
  isInRollout,
  rolloutOf,
  STATUS_LABEL,
  type DeviceStatus,
  type RolloutTarget,
} from "./rollout-device-status";

const SELECT = "h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const UNKNOWN = "ไม่ทราบ";
const STATUS_BADGE: Record<DeviceStatus, "success" | "danger" | "warning" | "info" | "neutral" | "outline"> = {
  test_group: "info", own_version: "info", updated: "success", failed: "danger", timed_out: "warning", unsupported: "neutral",
  updating: "info", no_version: "neutral", not_eligible: "neutral", no_check: "neutral", on_version: "outline", waiting: "outline",
};

/** `in_rollout` is the default view; `all` shows every device, including those the rollout does not touch. */
export type StatusFilter = "in_rollout" | "all" | DeviceStatus;

/** ADR 0029 amendment 1: every Media device with its rollout status, filters and a way into its history. */
export function RolloutDevicesTable({ devices, target, statusFilter, onStatusFilter, onOpen }: {
  devices: FleetDevice[];
  target: RolloutTarget;
  statusFilter: StatusFilter;
  onStatusFilter: (next: StatusFilter) => void;
  onOpen: (deviceId: string) => void;
}) {
  const [text, setText] = useState("");
  const [tenant, setTenant] = useState("");
  const [version, setVersion] = useState("");
  const [health, setHealth] = useState("");

  const rows = useMemo(() => devices.map((device) => ({ device, rollout: rolloutOf(device, target) })), [devices, target]);
  const tenants = useMemo(() => [...new Map(devices.map((device) => [device.tenant_id, device.tenant_name ?? "ไม่มีชื่อ Tenant"]))].sort((a, b) => a[1].localeCompare(b[1], "th")), [devices]);
  const versions = useMemo(() => [...new Set(devices.map((device) => runningVersion(device) ?? UNKNOWN))].sort(), [devices]);

  // shortcut: every device is filtered here; fine to a few thousand (about 0.5 KB a row), then move filtering into SQL.
  const shown = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return rows.filter(({ device, rollout }) =>
      (statusFilter === "all" || (statusFilter === "in_rollout" ? isInRollout(rollout.status) : rollout.status === statusFilter)) &&
      (!needle || [device.name, device.tenant_name, device.active_channel?.name].some((value) => value?.toLowerCase().includes(needle))) &&
      (!tenant || device.tenant_id === tenant) &&
      (!version || (runningVersion(device) ?? UNKNOWN) === version) &&
      (!health || device.health === health));
  }, [rows, statusFilter, text, tenant, version, health]);

  return (
    <section aria-label="เครื่องในการอัปเดตนี้" className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput label="ค้นหาเครื่อง" placeholder="ค้นหาเครื่อง, Tenant หรือ Channel" value={text} onChange={(event) => setText(event.target.value)} className="w-64" />
        <select aria-label="สถานะการอัปเดต" value={statusFilter} onChange={(event) => onStatusFilter(event.target.value as StatusFilter)} className={SELECT}>
          <option value="in_rollout">เครื่องที่ต้องได้เวอร์ชันนี้</option>
          <option value="all">ทุกเครื่อง</option>
          {(Object.keys(STATUS_LABEL) as DeviceStatus[]).map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
        </select>
        <select aria-label="Tenant" value={tenant} onChange={(event) => setTenant(event.target.value)} className={SELECT}>
          <option value="">ทุก Tenant</option>
          {tenants.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select aria-label="เวอร์ชันที่ใช้อยู่" value={version} onChange={(event) => setVersion(event.target.value)} className={SELECT}>
          <option value="">ทุกเวอร์ชัน</option>
          {versions.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select aria-label="การเชื่อมต่อ" value={health} onChange={(event) => setHealth(event.target.value)} className={SELECT}>
          <option value="">ทุกการเชื่อมต่อ</option>
          {Object.entries(HEALTH).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <span className="ml-auto text-sm text-muted-foreground">{shown.length} จาก {devices.length} เครื่อง</span>
      </div>

      <div className="max-h-112 overflow-auto rounded-lg border border-border">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="p-3">เครื่อง</th>
              <th className="p-3">เห็นล่าสุด</th>
              <th className="p-3">เวอร์ชัน</th>
              <th className="p-3">สถานะ</th>
              <th className="p-3">ความคืบหน้า</th>
              <th className="p-3">รายงานล่าสุด</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">ไม่พบเครื่องที่ตรงกับตัวกรอง</td></tr>
            )}
            {shown.map(({ device, rollout }) => {
              const report = device.target_report;
              const current = runningVersion(device);
              return (
                <tr key={device.id} className="border-b border-border last:border-0">
                  <td className="p-3">
                    <DeviceName name={device.name} onOpen={() => onOpen(device.id)} />
                    <span className="block text-xs text-muted-foreground">
                      {device.tenant_name ?? "—"}
                      {device.registry_status === "unregistered" && " · ยกเลิกการลงทะเบียนแล้ว"}
                      {isRetired(device) && " · เลิกใช้งานแล้ว"}
                    </span>
                  </td>
                  <td className="p-3">
                    <Badge variant={HEALTH[device.health].variant}>{HEALTH[device.health].label}</Badge>
                    <span className="block text-xs text-muted-foreground">{formatThaiTime(device.last_heartbeat_at)}</span>
                  </td>
                  <td className="p-3">
                    {current ?? UNKNOWN}
                  </td>
                  <td className="p-3"><Badge variant={STATUS_BADGE[rollout.status]}>{rollout.label}</Badge></td>
                  <td className="p-3"><StageBar progress={isInRollout(rollout.status) ? updateOf(device) : null} /></td>
                  <td className="p-3">
                    {report ? <>{formatThaiTime(report.received_at)}{report.error_code && <span className="block text-xs text-error">{report.error_code}</span>}</> : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
