"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MonitorIcon } from "@/components/ui/icons";
import { SearchInput } from "@/components/ui/SearchInput";
import { addPilotMember, setDeviceTarget } from "./actions";
import { BlockedReasons } from "./blocked-reasons";
import { compareVersions, runningVersion, thaiError } from "./device-detail";
import type { FleetDevice } from "./device-state";
import { DeviceTable } from "./device-table";
import type { Fleet } from "./fleet";
import { SendDialog } from "./send-dialog";
import { sendSteps } from "./send-plan";
import { UpdateHeadline } from "./update-headline";
import { BLOCK_REASONS, bySentOrder, deviceState, type BlockReason, type Bucket, type DeviceState } from "./update-state";

export type FleetRow = { device: FleetDevice; state: DeviceState };

const SELECT = "h-9 max-w-56 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const UNKNOWN = "ไม่ทราบ";
const EMPTY: Record<Bucket, string> = {
  ready: "ไม่มีเครื่องที่รออัปเดตเป็นเวอร์ชันนี้",
  sent: "ยังไม่มีเครื่องที่เพิ่งส่งไป",
  current: "ยังไม่มีเครื่องที่ใช้เวอร์ชันนี้",
  blocked: "ทุกเครื่องอัปเดตจากหน้านี้ได้",
};

// Stable, so it runs once when the message appears and not on every render.
const reveal = (node: HTMLElement | null) => node?.scrollIntoView({ block: "center" });

const byName = (a: FleetRow, b: FleetRow) =>
  (a.device.tenant_name ?? "").localeCompare(b.device.tenant_name ?? "", "th") || a.device.name.localeCompare(b.device.name, "th", { numeric: true });

/** ADR 0145: which devices can get a version now, one button to send it, and why the others cannot. */
export function DevicesTab({ fleet, initialReleaseId, onOpen, onSeeGroup, onSeeVersions }: {
  fleet: Fleet;
  /** The version to start from; the newest approved one when absent. */
  initialReleaseId?: string;
  onOpen: (deviceId: string) => void;
  onSeeGroup: () => void;
  onSeeVersions: () => void;
}) {
  const { devices, approved: releases, waitingVersions, targets, loadedAt } = fleet;
  const router = useRouter();
  const [chosenId, setChosenId] = useState(initialReleaseId ?? releases.at(0)?.id);
  const [bucket, setBucket] = useState<Bucket>("ready");
  const [reason, setReason] = useState<BlockReason | null>(null);
  const [text, setText] = useState("");
  const [tenant, setTenant] = useState("");
  const [version, setVersion] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  /** The devices the confirm dialog is about, or null when it is closed. */
  const [asking, setAsking] = useState<FleetDevice[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [failures, setFailures] = useState<string[]>([]);

  // Undefined only when no version is approved, which shows its own message below.
  const chosen = releases.find((release) => release.id === chosenId) ?? releases.at(0);
  // The chosen version is gone (withdrawn). Ticks were made for it, so they must not carry over to the version that replaces it.
  if (chosen?.id !== chosenId) {
    setChosenId(chosen?.id);
    setPicked(new Set());
    setAsking(null);
  }
  const chosenVersion = chosen?.version ?? "";
  const rows = useMemo<FleetRow[]>(
    () => devices.map((device) => ({ device, state: deviceState(device, chosenVersion, targets, loadedAt) })).sort(byName),
    [devices, chosenVersion, targets, loadedAt],
  );
  const tenants = useMemo(() => [...new Map(rows.map(({ device }) => [device.tenant_id, device.tenant_name ?? "ไม่มีชื่อ Tenant"]))], [rows]);
  const versions = useMemo(() => [...Map.groupBy(devices, (device) => runningVersion(device) ?? UNKNOWN)]
    .map(([name, list]) => ({ name, count: list.length }))
    .sort((a, b) => compareVersions(b.name, a.name) || b.count - a.count), [devices]);

  const needle = text.trim().toLowerCase();
  const found = rows.filter(({ device }) =>
    (!needle || [device.name, device.tenant_name, device.active_channel?.name].some((value) => value?.toLowerCase().includes(needle))) &&
    (!tenant || device.tenant_id === tenant) &&
    (!version || (runningVersion(device) ?? UNKNOWN) === version));
  const inBucket = (id: Bucket) => found.filter(({ state }) => state.bucket === id);
  const ready = inBucket("ready");
  const sentCount = inBucket("sent").length;
  // The sent tab hides when it is empty, so a refresh that empties it goes back to the first tab.
  const active = bucket === "sent" && sentCount === 0 ? "ready" : bucket;
  const shown = inBucket(active)
    .filter(({ state }) => !reason || state.bucket !== "blocked" || state.reason === reason)
    .sort((a, b) => (a.state.bucket === "sent" && b.state.bucket === "sent" ? bySentOrder(a.state.sent, b.state.sent) : 0));
  const pickedDevices = rows.filter(({ device, state }) => state.bucket === "ready" && picked.has(device.id)).map(({ device }) => device);
  const isBusy = progress !== null;

  const toggle = (ids: string[], isOn: boolean) => setPicked((current) => {
    const next = new Set(current);
    for (const id of ids) {
      if (isOn) next.add(id);
      else next.delete(id);
    }
    return next;
  });

  function show(next: Bucket) {
    setBucket(next);
    setReason(null);
  }

  // One audited call at a time and each device stands alone, so a failure leaves the others sent.
  async function send(list: FleetDevice[], releaseId: string, isJoining: boolean) {
    setFailures([]);
    setNotice("");
    const problems: string[] = [];
    const failed = new Set<string>();
    for (const [index, device] of list.entries()) {
      setProgress(index);
      let error: string | null = null;
      for (const step of sendSteps(device, isJoining)) {
        const result = step === "join" ? await addPilotMember(device.id) : await setDeviceTarget(device.id, step === "set" ? releaseId : null);
        if ("error" in result) {
          error = result.error;
          break;
        }
      }
      if (error) {
        problems.push(`${device.name}: ${thaiError(error)}`);
        failed.add(device.id);
      }
    }
    setProgress(null);
    setAsking(null);
    setFailures(problems);
    // Only what failed stays ticked. Ticks left out of this send must not be one press away from a send nobody checked.
    setPicked(failed);
    if (failed.size < list.length) {
      setNotice(`ส่งให้ ${list.length - failed.size} เครื่องแล้ว เครื่องที่ออนไลน์จะเริ่มดาวน์โหลดภายใน 1 ชั่วโมง`);
      show("sent");
    }
    router.refresh();
  }

  if (!chosen) {
    return (
      <EmptyState
        icon={MonitorIcon}
        title="ยังไม่มีเวอร์ชันที่อนุมัติแล้ว"
        detail="อนุมัติเวอร์ชันในแท็บเวอร์ชันก่อน แล้วค่อยส่งให้เครื่อง"
        action={<Button variant="outline" onClick={onSeeVersions}>ไปที่แท็บเวอร์ชัน</Button>}
      />
    );
  }

  const isFiltered = !!(needle || tenant || version);
  const TABS: { id: Bucket; label: string; count: number }[] = [
    { id: "ready", label: "พร้อมอัปเดต", count: ready.length },
    ...(sentCount > 0 ? [{ id: "sent" as const, label: "เพิ่งส่งไป", count: sentCount }] : []),
    { id: "current", label: `ใช้ ${chosen.version} ขึ้นไปแล้ว`, count: inBucket("current").length },
    { id: "blocked", label: "ยังอัปเดตไม่ได้", count: inBucket("blocked").length },
  ];

  return (
    <div className="grid gap-4">
      <UpdateHeadline
        rows={rows}
        releases={releases}
        waitingVersions={waitingVersions}
        chosen={chosen}
        isDisabled={isBusy}
        onChoose={(id) => { setChosenId(id); setPicked(new Set()); show("ready"); setNotice(""); }}
        action={pickedDevices.length === 0 && ready.length > 0 && (
          <Button size="lg" disabled={isBusy} onClick={() => setAsking(ready.map(({ device }) => device))}>
            {isFiltered ? `อัปเดต ${ready.length} เครื่องที่กรองไว้` : ready.length > 1 ? `อัปเดตทั้ง ${ready.length} เครื่อง` : "อัปเดต 1 เครื่อง"}
          </Button>
        )}
      />

      {notice && <p role="status" className="text-sm text-success">{notice}</p>}
      {failures.length > 0 && (
        <div role="alert" ref={reveal} className="grid gap-1 text-sm text-error">
          <p>ส่งไม่สำเร็จ {failures.length} เครื่อง:</p>
          <ul>{failures.map((failure) => <li key={failure}>{failure}</li>)}</ul>
        </div>
      )}

      <section aria-label="รายการเครื่อง" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="แบ่งตามสถานะการอัปเดต" className="flex flex-wrap gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active === tab.id}
                onClick={() => show(tab.id)}
                className={`h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === tab.id ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card hover:bg-muted"}`}
              >
                {tab.label} <span className="font-normal">{tab.count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput label="ค้นหาเครื่อง" placeholder="ค้นหาเครื่อง, Tenant หรือ Channel" value={text} onChange={(event) => setText(event.target.value)} className="w-64" />
            <select aria-label="Tenant" value={tenant} onChange={(event) => setTenant(event.target.value)} className={SELECT}>
              <option value="">ทุก Tenant</option>
              {tenants.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select aria-label="เวอร์ชันที่ใช้อยู่" value={version} onChange={(event) => setVersion(event.target.value)} className={SELECT}>
              <option value="">ทุกเวอร์ชัน</option>
              {versions.map(({ name, count }) => <option key={name} value={name}>{name} ({count})</option>)}
            </select>
          </div>
        </div>

        {active === "blocked" && reason && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Button variant="outline" size="sm" onClick={() => setReason(null)}>กลับไปดูทุกเหตุผล</Button>
            <span><strong>{BLOCK_REASONS[reason].label}</strong> ต้องทำก่อน: {BLOCK_REASONS[reason].todo}</span>
          </div>
        )}
        {shown.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            {isFiltered ? "ไม่พบเครื่องที่ตรงกับตัวกรองในช่องนี้" : EMPTY[active]}
          </p>
        ) : active === "blocked" && !reason ? (
          <BlockedReasons rows={shown} onSee={setReason} />
        ) : (
          <DeviceTable
            key={`${chosen.id} ${active} ${reason} ${tenant} ${version} ${needle}`}
            rows={shown}
            chosenVersion={chosen.version}
            picked={picked}
            isDisabled={isBusy}
            onToggle={toggle}
            onOpen={onOpen}
            onRetry={({ device, state }) => {
              if (state.bucket === "sent" && state.sent.releaseId) void send([device], state.sent.releaseId, false);
            }}
          />
        )}
      </section>

      {pickedDevices.length > 0 && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg">
          <span className="mr-auto text-sm font-semibold">
            เลือกไว้ {pickedDevices.length} เครื่อง จาก {new Set(pickedDevices.map((device) => device.tenant_id)).size} Tenant
          </span>
          <Button variant="outline" disabled={isBusy} onClick={() => setPicked(new Set())}>ล้างที่เลือก</Button>
          <Button disabled={isBusy} onClick={() => setAsking(pickedDevices)}>อัปเดต {pickedDevices.length} เครื่องเป็น {chosen.version}</Button>
        </div>
      )}

      {asking && (
        <SendDialog
          devices={asking}
          release={chosen}
          targets={targets}
          progress={progress}
          onSend={(list, isJoining) => void send(list, chosen.id, isJoining)}
          onSeeGroup={() => {
            setAsking(null);
            onSeeGroup();
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
