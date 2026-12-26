"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { SearchInput } from "@/components/ui/SearchInput";
import { runningVersion, versionSupport } from "./device-detail";
import type { Fleet, FleetLists } from "./fleet";
import { LoadFailed } from "./load-failed";
import { NewReleaseDialog } from "./new-release-dialog";
import { DEFAULT_STATUSES, filterReleases, STATUS_LABELS, type ReleaseStatus } from "./release-filter";
import { ReleaseRow } from "./release-row";
import { deviceState } from "./update-state";

const STATUSES = Object.keys(STATUS_LABELS) as ReleaseStatus[];

/** One row per version, newest first: what it supports, how many devices run it and how many could get it. Withdrawn is hidden by default. */
export function VersionsTab({ releases, fleet, missing, onUpdateDevices, onSetForGroup }: {
  releases: FleetLists["releases"];
  /** Null when a list is missing. Versions can still be withdrawn then: that is what stops a bad one. */
  fleet: Fleet | null;
  missing: string[];
  onUpdateDevices: (releaseId: string) => void;
  onSetForGroup: (releaseId: string) => void;
}) {
  const [text, setText] = useState("");
  const [statuses, setStatuses] = useState<ReleaseStatus[]>(DEFAULT_STATUSES);
  const all = useMemo(() => ("error" in releases ? [] : releases.data), [releases]);
  const { shown, hiddenWithdrawn } = useMemo(() => filterReleases(all, text, statuses), [all, text, statuses]);
  const facts = useMemo(() => new Map(fleet && all.map(({ version }) => [version, {
    running: fleet.devices.filter((device) => runningVersion(device) === version).length,
    ready: fleet.devices.filter((device) => deviceState(device, version, fleet.targets, fleet.loadedAt).bucket === "ready").length,
    support: versionSupport(fleet.devices, version),
  }])), [all, fleet]);

  function toggle(status: ReleaseStatus, isOn: boolean) {
    setStatuses((before) => (isOn ? [...before, status] : before.filter((item) => item !== status)));
  }

  if ("error" in releases) return <LoadFailed names={missing} />;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchInput label="ค้นหาเวอร์ชัน" placeholder="ค้นหาชื่อหรือเลขเวอร์ชัน" value={text} onChange={(event) => setText(event.target.value)} className="w-64" />
        <fieldset className="flex flex-wrap items-center gap-4">
          <legend className="sr-only">สถานะ</legend>
          {STATUSES.map((status) => (
            <label key={status} className="flex items-center gap-2 text-sm">
              <Checkbox checked={statuses.includes(status)} onCheckedChange={(next) => toggle(status, next === true)} />
              {STATUS_LABELS[status]}
            </label>
          ))}
        </fieldset>
        <div className="ml-auto">
          <NewReleaseDialog />
        </div>
      </div>
      {!fleet && <LoadFailed names={missing} />}
      <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="p-3">เวอร์ชัน</th>
              <th className="p-3">รองรับอะไรบ้าง</th>
              <th className="p-3">Windows</th>
              <th className="p-3"><span className="sr-only">ทำอะไรได้</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted-foreground">
                  {all.length === 0 ? "ยังไม่มีเวอร์ชัน กดเพิ่มเวอร์ชันเพื่ออัปโหลดตัวแรก" : "ไม่พบเวอร์ชันที่ตรงกับการค้นหาและตัวกรอง"}
                </td>
              </tr>
            )}
            {shown.map((release) => (
              <ReleaseRow
                key={release.id}
                release={release}
                facts={facts.get(release.version) ?? null}
                group={fleet?.target?.release_id && fleet.target.release_id === release.admitted?.id ? { isPaused: fleet.target.paused } : null}
                onUpdateDevices={onUpdateDevices}
                onSetForGroup={onSetForGroup}
              />
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">
        รองรับอะไรบ้าง มาจากที่เครื่องซึ่งใช้เวอร์ชันนั้นรายงานเข้ามา ไฟล์ของเวอร์ชันที่อนุมัติแล้วเปิดให้ดาวน์โหลดแบบสาธารณะ
      </p>
      {hiddenWithdrawn > 0 && (
        <p className="text-sm text-muted-foreground">
          ซ่อนเวอร์ชันที่ถอนแล้ว {hiddenWithdrawn} รายการ{" "}
          <Button variant="link" className="h-auto p-0" onClick={() => toggle("withdrawn", true)}>แสดง</Button>
        </p>
      )}
    </div>
  );
}
