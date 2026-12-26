"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { runningVersion, versionChoices, versionLock, versionSupport, type DeviceUpdate, type ReleaseOption, type VersionChoice } from "./device-detail";
import { formatThaiTime, type FleetDevice } from "./device-state";
import { ReleaseNote } from "./release-note";
import { StageBar } from "./rollout-bars";
import { SupportMark } from "./support-mark";

/** Where this device's update stands. */
export function DeviceUpdateStatus({ update }: { update: DeviceUpdate }) {
  return (
    <section className="grid w-full gap-2 rounded-lg border border-border p-3" aria-label="สถานะการอัปเดต">
      <p className="text-sm font-semibold">{update.title}</p>
      <StageBar progress={update} className="w-full" />
      <p className="text-sm text-muted-foreground">{update.detail}</p>
      {update.reportedAt && <p className="text-xs text-muted-foreground">รายงานล่าสุด {formatThaiTime(update.reportedAt)}</p>}
    </section>
  );
}

/** Picks this device's own version and compares what it supports with the one running. `selected` null means none of its own. */
export function DeviceVersionSection({ device, devices, releases, selected, isDisabled, onSelect }: {
  device: FleetDevice;
  devices: FleetDevice[];
  releases: ReleaseOption[];
  selected: string | null;
  isDisabled: boolean;
  onSelect: (releaseId: string | null) => void;
}) {
  // A version can be compared without picking it, also on a device that cannot take one.
  const [viewed, setViewed] = useState<string | null>(null);
  const lock = versionLock(device);
  // An older Core does not send the field at all, and has no route to set it.
  const isSupported = device.device_target !== undefined;
  const saved = device.device_target?.release_id ?? null;
  const choices = versionChoices(device, releases);
  // Most devices can take one or two versions; the rest stay one click away for comparing.
  const isListed = ({ id, canPick, tag }: VersionChoice) => canPick || tag === "ใช้อยู่" || id === selected || id === saved;
  const others = choices.filter((choice) => !isListed(choice));
  const compared = choices.find(({ id }) => id === (viewed ?? selected)) ?? choices.at(0);

  function select(releaseId: string | null) {
    setViewed(null);
    onSelect(releaseId);
  }

  const row = (choice: VersionChoice) => (
    <div key={choice.id} className="rounded-lg border border-border px-3 text-sm">
      <div className="flex min-h-11 items-center gap-3">
        <label className="flex flex-1 items-center gap-3">
          <input
            type="radio"
            name="device-version"
            checked={selected === choice.id}
            disabled={isDisabled || !isSupported || lock !== null || (!choice.canPick && choice.id !== saved)}
            onChange={() => select(choice.id)}
          />
          <span className="font-medium">{choice.version}</span>
          {choice.tag && <span className="text-xs text-muted-foreground">{choice.tag}</span>}
        </label>
        <Button variant="ghost" size="sm" aria-pressed={compared?.id === choice.id} onClick={() => setViewed(choice.id)}>
          {compared?.id === choice.id ? "กำลังเทียบ" : "เทียบ"}
        </Button>
      </div>
      {compared?.id === choice.id && <ReleaseNote text={choice.description} className="pb-3" />}
    </div>
  );

  return (
    <div className="grid gap-4">
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-semibold">เวอร์ชัน Player ที่ต้องการ</legend>
        {!isSupported && <p className="text-sm text-muted-foreground">Core ที่เชื่อมอยู่ยังตั้งเวอร์ชันรายเครื่องไม่ได้</p>}
        {isSupported && lock && <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm">{lock}</p>}
        {isSupported && (
          <label className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-sm">
            <input
              type="radio"
              name="device-version"
              checked={selected === null}
              disabled={isDisabled}
              onChange={() => select(null)}
            />
            {device.ring ? "ใช้ตามกลุ่มอัปเดต" : "ไม่ตั้งเฉพาะเครื่องนี้"}
          </label>
        )}
        {choices.filter(isListed).map(row)}
        {others.length > 0 && (
          <details>
            <summary className="w-fit cursor-pointer rounded-sm py-1 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              เวอร์ชันที่เลือกไม่ได้ {others.length} รายการ
            </summary>
            <div className="mt-2 grid gap-2">{others.map(row)}</div>
          </details>
        )}
        {isSupported && !lock && <p className="text-xs text-muted-foreground">Player ยังไม่รองรับการดาวน์เกรด จึงเลือกได้เฉพาะเวอร์ชันที่สูงกว่า</p>}
      </fieldset>
      <SupportComparison devices={devices} running={runningVersion(device)} other={compared?.version ?? null} />
    </div>
  );
}

/** Measured from what the devices on each version reported, never from a promise (ADR 0142 decision 4). */
function SupportComparison({ devices, running, other }: { devices: FleetDevice[]; running: string | null; other: string | null }) {
  const columns = [
    ...(running ? [{ version: running, note: "ใช้อยู่" }] : []),
    ...(other && other !== running ? [{ version: other, note: "ที่เทียบ" }] : []),
  ].map((column) => ({ ...column, lines: versionSupport(devices, column.version) }));
  const features = [...new Map(columns.flatMap(({ lines }) => lines.map(({ key, label }) => [key, label])))];

  if (features.length === 0) {
    return <p className="text-sm text-muted-foreground">ยังไม่มีเครื่องไหนรายงานว่า {columns.map(({ version }) => version).join(" กับ ") || "เวอร์ชันนี้"} รองรับอะไร</p>;
  }
  return (
    <table className="w-full table-fixed text-left text-sm">
      <caption className="mb-2 text-left font-semibold">รองรับอะไรบ้าง</caption>
      <thead className="border-b border-border text-xs text-muted-foreground">
        <tr>
          <th scope="col" className="py-2 pr-3"><span className="sr-only">ความสามารถ</span></th>
          {columns.map(({ version, note }) => (
            <th key={version} scope="col" className="py-2 pr-3">
              <span className="block text-sm text-foreground">{version}</span>
              {note}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {features.map(([key, label]) => (
          <tr key={key} className="border-b border-border last:border-0">
            <th scope="row" className="py-2 pr-3 font-normal">{label}</th>
            {columns.map(({ version, lines }) => {
              const line = lines.find((item) => item.key === key);
              return (
                <td key={version} className="py-2 pr-3">
                  {line ? <SupportMark line={line} /> : <span className="text-muted-foreground">ไม่มีข้อมูล</span>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
