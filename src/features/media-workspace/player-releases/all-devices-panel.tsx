"use client";

import { useMemo, useState } from "react";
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
import { Input } from "@/components/ui/Input";
import { addPilotMember, listAllDevices } from "./actions";
import { thaiError, type ReleaseOption } from "./device-detail";
import { DeviceDetailDialog } from "./device-detail-dialog";
import { DeviceRow } from "./device-row";
import { countVersions, isWindows, pilotBlocker, resolveVersion } from "./device-state";

const SELECT = "h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const versionName = (name: string) => (name === "Unknown" ? "ไม่ทราบ" : name);

/** ADR 0028 §11 items 3 and 4: every Media Device, its version, its details and a way to add devices to the update group. */
export function AllDevicesPanel({ devices, offerLabel, servedTenantIds, releases }: {
  devices: Awaited<ReturnType<typeof listAllDevices>>;
  /** The version the update group is offered right now, or null when none is set. */
  offerLabel: string | null;
  /** Tenants Thunder One serves (session's available tenants). Canvas output can be changed only there. */
  servedTenantIds: string[];
  /** Admitted releases a device can be set to, or null when they could not be loaded. */
  releases: ReleaseOption[] | null;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [tenant, setTenant] = useState("");
  const [version, setVersion] = useState("");
  const [isWindowsOnly, setIsWindowsOnly] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [isBusy, setIsBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);
  const [added, setAdded] = useState(0);
  const [isConfirming, setIsConfirming] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const served = useMemo(() => new Set(servedTenantIds), [servedTenantIds]);
  const all = useMemo(() => ("data" in devices ? devices.data : []), [devices]);
  const opened = all.find((device) => device.id === openId);
  const counts = useMemo(() => countVersions(all), [all]);
  const tenants = useMemo(() => [...new Map(all.map((device) => [device.tenant_id, device.tenant_name ?? "ไม่มีชื่อ Tenant"]))].sort((a, b) => a[1].localeCompare(b[1])), [all]);

  const shown = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return all.filter((device) =>
      (!needle || [device.name, device.tenant_name, device.active_channel?.name].some((value) => value?.toLowerCase().includes(needle))) &&
      (!tenant || device.tenant_id === tenant) &&
      (!version || (resolveVersion(device)?.version ?? "Unknown") === version) &&
      (!isWindowsOnly || isWindows(device)));
  }, [all, text, tenant, version, isWindowsOnly]);

  if ("error" in devices) {
    return (
      <section className="grid justify-items-start gap-3 rounded-xl border border-border bg-card p-6">
        <p role="alert">{thaiError(devices.error)}</p>
        <Button variant="outline" onClick={() => router.refresh()}>ลองอีกครั้ง</Button>
      </section>
    );
  }

  const toggle = (id: string, isOn: boolean) => setPicked((current) => {
    const next = new Set(current);
    if (isOn) next.add(id);
    else next.delete(id);
    return next;
  });

  // ADR 0028 amendment 5 item 7: Select all covers the rows the filters show and skips rows that cannot be added.
  const selectable = shown.filter((device) => pilotBlocker(device) === null);
  const isAllPicked = selectable.length > 0 && selectable.every((device) => picked.has(device.id));
  const pickedDevices = all.filter((device) => picked.has(device.id));
  const pickedTenants = [...new Set(pickedDevices.map((device) => device.tenant_name ?? "ไม่มีชื่อ Tenant"))].sort();
  const toggleAll = (isOn: boolean) => setPicked((current) => {
    const next = new Set(current);
    for (const device of selectable) {
      if (isOn) next.add(device.id);
      else next.delete(device.id);
    }
    return next;
  });

  // One audited call per device; each stands alone, so a failure leaves the others in place.
  async function addPicked() {
    setIsBusy(true);
    setFailures([]);
    const ids = [...picked];
    const problems: string[] = [];
    const done = new Set<string>();
    for (const id of ids) {
      const result = await addPilotMember(id);
      const name = all.find((device) => device.id === id)?.name ?? id;
      if ("error" in result) problems.push(`${name}: ${thaiError(result.error)}`);
      else done.add(id);
    }
    setIsBusy(false);
    setFailures(problems);
    setAdded(done.size);
    setPicked(new Set(ids.filter((id) => !done.has(id))));
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      <section className="flex flex-wrap items-center gap-2" aria-label="จำนวนเครื่องต่อเวอร์ชัน">
        {counts.map(([name, count]) => (
          <button
            key={name}
            type="button"
            onClick={() => setVersion(version === name ? "" : name)}
            className={`rounded-lg border px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${version === name ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
          >
            {versionName(name)} · {count}
          </button>
        ))}
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <Input aria-label="ค้นหา Device" placeholder="ค้นหา Device, Tenant หรือ Channel" value={text} onChange={(event) => setText(event.target.value)} className="max-w-xs" />
        <select aria-label="Tenant" value={tenant} onChange={(event) => setTenant(event.target.value)} className={SELECT}>
          <option value="">ทุก Tenant</option>
          {tenants.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isWindowsOnly} onCheckedChange={(next) => setIsWindowsOnly(next === true)} />
          เฉพาะ Windows
        </label>
        <span className="ml-auto text-sm text-muted-foreground">{shown.length} จาก {all.length} เครื่อง</span>
        <Button disabled={isBusy || picked.size === 0} onClick={() => setIsConfirming(true)}>
          {isBusy ? "กำลังเพิ่ม…" : picked.size > 0 ? `เพิ่ม ${picked.size} เครื่องเข้ากลุ่มอัปเดต` : "เพิ่มเข้ากลุ่มอัปเดต"}
        </Button>
      </section>

      {added > 0 && failures.length === 0 && <p role="status" className="text-sm text-success">เพิ่ม {added} เครื่องเข้ากลุ่มอัปเดตแล้ว</p>}
      {failures.length > 0 && (
        <div role="alert" className="grid gap-1 text-sm text-error">
          <p>เพิ่มแล้ว {added} เครื่อง ไม่สำเร็จ {failures.length} เครื่อง:</p>
          <ul>{failures.map((failure) => <li key={failure}>{failure}</li>)}</ul>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="w-10 p-3">
                <Checkbox
                  aria-label="เลือกทุกเครื่องที่แสดง"
                  checked={isAllPicked}
                  disabled={isBusy || selectable.length === 0}
                  onCheckedChange={(next) => toggleAll(next === true)}
                />
              </th>
              <th className="p-3">Device</th>
              <th className="p-3">Tenant</th>
              <th className="p-3">Channel ที่ใช้อยู่</th>
              <th className="p-3">ระบบปฏิบัติการ</th>
              <th className="p-3">เวอร์ชัน</th>
              <th className="p-3">การอัปเดต</th>
              <th className="p-3">สถานะ</th>
              <th className="p-3">ตำแหน่ง Canvas</th>
              <th className="p-3">กลุ่มอัปเดต</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr><td colSpan={10} className="p-6 text-center text-muted-foreground">ไม่พบเครื่องที่ตรงกับตัวกรอง</td></tr>
            )}
            {shown.map((device) => <DeviceRow key={device.id} device={device} isPicked={picked.has(device.id)} isDisabled={isBusy} onToggle={toggle} onOpen={setOpenId} />)}
          </tbody>
        </table>
      </div>

      <AlertDialog open={isConfirming} onOpenChange={(next) => { if (!isBusy && !next) setIsConfirming(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>เพิ่ม {picked.size} เครื่องเข้ากลุ่มอัปเดต?</AlertDialogTitle>
            <AlertDialogDescription>
              {`Tenant: ${pickedTenants.join(", ")} · `}
              {offerLabel
                ? `เครื่องเหล่านี้จะได้รับ ${offerLabel} และติดตั้งเมื่อเช็คอัปเดตครั้งถัดไป`
                : "ยังไม่ได้ตั้งเวอร์ชันของกลุ่มอัปเดต เครื่องจึงยังไม่ได้รับอะไร"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBusy}>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              disabled={isBusy}
              onClick={(event) => {
                event.preventDefault();
                void addPicked().then(() => setIsConfirming(false));
              }}
            >
              {isBusy ? "กำลังเพิ่ม…" : "เพิ่มเครื่อง"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {opened && (
        <DeviceDetailDialog
          key={opened.id}
          device={opened}
          devices={all}
          releases={releases}
          canSetCanvas={served.has(opened.tenant_id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
