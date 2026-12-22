"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CheckIcon, MinusIcon, XIcon } from "@/components/ui/icons";
import { updateOf, versionChoices, versionLock, versionSupport, type ReleaseOption } from "./device-detail";
import { formatThaiTime, type FleetDevice } from "./device-state";
import { StageBar } from "./rollout-bars";

const SUPPORT = {
  yes: { Icon: CheckIcon, tone: "text-success", word: "รองรับ:" },
  no: { Icon: XIcon, tone: "text-error", word: "ไม่รองรับ:" },
  some: { Icon: MinusIcon, tone: "text-warning", word: "รองรับบางเครื่อง:" },
} as const;

/** Where this device's update stands. */
export function DeviceUpdateStatus({ device }: { device: FleetDevice }) {
  const update = updateOf(device);
  if (!update) return null;
  return (
    <section className="grid gap-2 rounded-lg border border-border p-3" aria-label="สถานะการอัปเดต">
      <p className="text-sm font-semibold">{update.title}</p>
      <StageBar progress={update} className="w-full" />
      <p className="text-sm text-muted-foreground">{update.detail}</p>
      {update.reportedAt && <p className="text-xs text-muted-foreground">รายงานล่าสุด {formatThaiTime(update.reportedAt)}</p>}
    </section>
  );
}

/** Picks this device's own version. `selected` null follows the update group. */
export function DeviceVersionSection({ device, devices, releases, selected, isDisabled, onSelect }: {
  device: FleetDevice;
  devices: FleetDevice[];
  /** Null when the releases could not be loaded. */
  releases: ReleaseOption[] | null;
  selected: string | null;
  isDisabled: boolean;
  onSelect: (releaseId: string | null) => void;
}) {
  const [viewed, setViewed] = useState<string | null>(null);
  const lock = versionLock(device);
  // An older Core does not send the field at all, and has no route to set it.
  const isSupported = device.device_target !== undefined;
  const saved = device.device_target?.release_id ?? null;

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">เวอร์ชัน Player ที่ต้องการ</legend>
      {!isSupported && <p className="text-sm text-muted-foreground">Core ที่เชื่อมอยู่ยังตั้งเวอร์ชันรายเครื่องไม่ได้</p>}
      {isSupported && lock && <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm">{lock}</p>}
      {!releases && <p role="alert" className="text-sm text-error">โหลดรายการเวอร์ชันไม่สำเร็จ รีเฟรชหน้าอีกครั้ง</p>}
      {isSupported && (
        <label className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
          <input
            type="radio"
            name="device-version"
            checked={selected === null}
            disabled={isDisabled}
            onChange={() => onSelect(null)}
          />
          ใช้ตามกลุ่มอัปเดต
        </label>
      )}
      {releases && versionChoices(device, releases).map((choice) => {
        const isOpen = viewed === choice.id;
        return (
          <div key={choice.id} className="rounded-lg border border-border">
            <div className="flex items-center gap-3 px-3 py-2 text-sm">
              <label className="flex flex-1 items-center gap-3">
                <input
                  type="radio"
                  name="device-version"
                  checked={selected === choice.id}
                  disabled={isDisabled || !isSupported || lock !== null || (!choice.canPick && choice.id !== saved)}
                  onChange={() => onSelect(choice.id)}
                />
                <span className="font-medium">{choice.version}</span>
                {choice.tag && <span className="text-xs text-muted-foreground">{choice.tag}</span>}
              </label>
              <Button variant="ghost" size="sm" aria-expanded={isOpen} onClick={() => setViewed(isOpen ? null : choice.id)}>
                {isOpen ? "ซ่อน" : "ดูว่ารองรับอะไร"}
              </Button>
            </div>
            {isOpen && <VersionSupport devices={devices} version={choice.version} />}
          </div>
        );
      })}
      {isSupported && !lock && <p className="text-xs text-muted-foreground">Player ยังไม่รองรับการดาวน์เกรด จึงเลือกได้เฉพาะเวอร์ชันที่สูงกว่า</p>}
    </fieldset>
  );
}

function VersionSupport({ devices, version }: { devices: FleetDevice[]; version: string }) {
  const lines = versionSupport(devices, version);
  if (lines.length === 0) {
    return <p className="border-t border-border px-3 py-2 text-sm text-muted-foreground">ยังไม่มีเครื่องที่ใช้เวอร์ชันนี้รายงานมา</p>;
  }
  return (
    <ul className="grid gap-1.5 border-t border-border px-3 py-2 text-sm">
      {lines.map((line) => {
        const { Icon, tone, word } = SUPPORT[line.state];
        return (
          <li key={line.key} className="flex items-start gap-2">
            <Icon className={`mt-1 h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden />
            <span className="sr-only">{word}</span>
            {line.label}
          </li>
        );
      })}
    </ul>
  );
}
