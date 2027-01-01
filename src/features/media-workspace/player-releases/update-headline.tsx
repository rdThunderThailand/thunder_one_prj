import type { ReactNode } from "react";
import { compareVersions, type ReleaseOption } from "./device-detail";
import { ReleaseNote } from "./release-note";
import { StackedBar } from "./rollout-bars";
import { kindOf, type DeviceKind } from "./update-state";
import type { FleetRow } from "./devices-tab";

const KINDS: { id: DeviceKind; label: string }[] = [
  { id: "windows", label: "Windows 10 รุ่น 1809 ขึ้นไป" },
  { id: "windows_old", label: "Windows รุ่นเก่า" },
  { id: "android", label: "Android" },
];

/** The question the page answers: how many devices can get this version now, and which kinds have an installer. */
export function UpdateHeadline({ rows, releases, waitingVersions, chosen, isDisabled, onChoose, action }: {
  rows: FleetRow[];
  releases: ReleaseOption[];
  /** Uploaded and not approved yet: shown so staff see why a new version cannot be picked. */
  waitingVersions: string[];
  chosen: ReleaseOption;
  isDisabled: boolean;
  onChoose: (releaseId: string) => void;
  action: ReactNode;
}) {
  const ready = rows.filter(({ state }) => state.bucket === "ready").length;
  return (
    <section aria-label="เวอร์ชันที่จะส่ง" className="grid gap-5 rounded-xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-2xl font-bold">
          <span>{ready} เครื่องพร้อมอัปเดตเป็น</span>
          <select
            aria-label="เวอร์ชันที่จะส่ง"
            value={chosen.id}
            disabled={isDisabled}
            onChange={(event) => onChoose(event.target.value)}
            className="h-10 cursor-pointer rounded-lg border border-primary bg-accent px-2 text-xl font-bold text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {[...releases, ...waitingVersions.map((version) => ({ id: "", version }))]
              .sort((a, b) => compareVersions(b.version, a.version))
              .map(({ id, version }) => (
                <option key={version} value={id} disabled={!id}>{id ? version : `${version} (ยังไม่อนุมัติ)`}</option>
              ))}
          </select>
        </div>
        {action}
        <ReleaseNote text={chosen.description} className="basis-full" />
      </div>
      <ul className="grid">
        {KINDS.map(({ id, label }) => {
          const mine = rows.filter(({ device }) => kindOf(device) === id);
          const count = (bucket: FleetRow["state"]["bucket"]) => mine.filter(({ state }) => state.bucket === bucket).length;
          return (
            <li key={id} className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border py-2 text-sm">
              <span className="w-52 font-semibold">{label}</span>
              {id === "windows" ? (
                <>
                  <div className="min-w-40 flex-1">
                    <StackedBar
                      total={mine.length}
                      segments={[
                        { label: "ใช้เวอร์ชันนี้ขึ้นไปแล้ว", count: count("current"), tone: "success" },
                        { label: "เพิ่งส่งไป", count: count("sent"), tone: "progress" },
                        { label: "พร้อมอัปเดต", count: count("ready"), tone: "primary" },
                      ]}
                    />
                  </div>
                  <span className="text-muted-foreground">พร้อมอัปเดต {count("ready")} จาก {mine.length} เครื่อง</span>
                </>
              ) : (
                <span className="text-muted-foreground">{mine.length} เครื่อง ยังไม่มีชุดติดตั้ง</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
