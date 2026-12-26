import type { getPilotTarget, getRolloutStatus, listAllDevices, listPilotMembers, listPlayerReleases } from "./actions";
import { compareVersions, type ReleaseOption } from "./device-detail";
import { fleetTargets } from "./update-state";

type Loaded<T extends (...args: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

/** Everything the page reads, loaded together so the tabs never disagree and switching tabs loads nothing. */
export type FleetLists = {
  devices: Loaded<typeof listAllDevices>;
  releases: Loaded<typeof listPlayerReleases>;
  target: Loaded<typeof getPilotTarget>;
  members: Loaded<typeof listPilotMembers>;
  rollout: Loaded<typeof getRolloutStatus>;
};

export type Release = Extract<FleetLists["releases"], { data: unknown }>["data"][number];
export type ApprovedRelease = ReleaseOption & { name: string };

const LIST_NAME: Record<keyof FleetLists, string> = {
  devices: "รายการเครื่อง",
  releases: "รายการเวอร์ชัน",
  target: "เวอร์ชันของกลุ่มอัปเดต",
  members: "เครื่องในกลุ่มอัปเดต",
  rollout: "เวอร์ชันของเครื่องที่เหลือ",
};

export const missingLists = (lists: FleetLists) =>
  (Object.keys(LIST_NAME) as (keyof FleetLists)[]).flatMap((key) => ("error" in lists[key] ? [LIST_NAME[key]] : []));

/** Null when any list is missing: counting devices from half of the data would be wrong. */
export function toFleet({ devices, releases, target, members, rollout }: FleetLists, loadedAt: number) {
  if ("error" in devices || "error" in releases || "error" in target || "error" in members || "error" in rollout) return null;
  const newestFirst = releases.data.toSorted((a, b) => compareVersions(b.version, a.version));
  const approved = newestFirst.flatMap<ApprovedRelease>(({ admitted, version, display_name, description }) =>
    (admitted?.status === "ready" ? [{ id: admitted.id, version, name: display_name, description }] : []));
  return {
    devices: devices.data,
    approved,
    waitingVersions: newestFirst.flatMap(({ admitted, version }) => (admitted ? [] : [version])),
    target: target.data,
    members: members.data,
    rollout: rollout.data,
    targets: fleetTargets(target.data, members.data, approved, rollout.data),
    /** When the server read all of this: "confirmed in the last 48 hours" counts from here. */
    loadedAt,
  };
}

export type Fleet = NonNullable<ReturnType<typeof toFleet>>;
