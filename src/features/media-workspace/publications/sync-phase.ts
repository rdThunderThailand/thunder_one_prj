import type { ChannelListItem } from "../channels/types/index.ts";
import { thai, type Tr } from "./delivery-copy.ts";
import { scheduleToDraft, type ScheduleDraft } from "./schedule-preset.ts";
import { formatZoneSeconds } from "./split-sync-groups.ts";
import { reachedChannels, type TargetSelection } from "./target-picker.ts";
import type { checkScheduleConflicts } from "./services/publications-api.ts";
import type { Priority, PublicationSchedule, ScheduleConflict } from "./types/index.ts";

/**
 * ADR 0135 Part 2: two Programs on a split synchronized Group play out of phase when their loop
 * lengths, daily starts or timezones differ, or when one is Continuous, or when they take turns on some of
 * the Group's screens only. Advisory only: nothing here blocks.
 */

export type SyncPhaseSelf = {
  publicationId: string | null;
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  schedule: PublicationSchedule;
  /** When it stops playing: the Schedule's end, or earlier when its content runs out (`untilContentEnds`). */
  endsAt: string | null;
  priority: Priority;
  isLayout: boolean;
};

export type SyncPhaseRows =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "failed" }
  | { status: "done"; self: SyncPhaseSelf; rows: ScheduleConflict[] };

/** Thai, then English: `tr(...SYNC_PHASE_FAILED)`. */
export const SYNC_PHASE_FAILED = [
  "ตรวจสอบจังหวะการเล่นของจอในกลุ่มซิงค์ไม่สำเร็จ — เผยแพร่ได้ตามปกติ",
  "Could not check whether sync Group screens play in step. You can still publish.",
] as const;
export const SYNC_PHASE_CHECKING = ["กำลังตรวจสอบจังหวะการเล่นของจอในกลุ่มซิงค์…", "Checking whether sync Group screens play in step…"] as const;

const MAX_LINES = 3;

type Member = { channel: ChannelListItem; deviceId: string };
type SyncGroup = { name: string; members: Member[] };

/** Synchronized Groups by id; a member counts only when its Channel has a Player. */
function syncGroups(channels: readonly ChannelListItem[]): Map<string, SyncGroup> {
  const groups = new Map<string, SyncGroup>();
  for (const channel of channels) {
    for (const group of channel.groups ?? []) {
      if (group.playback_mode !== "synchronized") continue;
      const entry = groups.get(group.id) ?? { name: group.name, members: [] };
      if (channel.player) entry.members.push({ channel, deviceId: channel.player.id });
      groups.set(group.id, entry);
    }
  }
  return groups;
}

const byName = (a: string, b: string) => a.localeCompare(b);

/** Whether `selection` reaches any member of a synchronized Group: only then is there a check to run. */
export function reachesSyncGroup(channels: readonly ChannelListItem[], selection: TargetSelection): boolean {
  return reachedChannels(channels, selection).some((c) => (c.groups ?? []).some((g) => g.playback_mode === "synchronized"));
}

/** Players of synchronized-Group members `selection` leaves out, for Groups it reaches in part. */
export function syncPhaseOtherDeviceIds(channels: readonly ChannelListItem[], selection: TargetSelection): string[] {
  const reached = new Set(reachedChannels(channels, selection).map((c) => c.id));
  const ids = new Set<string>();
  for (const group of syncGroups(channels).values()) {
    if (!group.members.some((m) => reached.has(m.channel.id))) continue;
    for (const m of group.members) if (!reached.has(m.channel.id)) ids.add(m.deviceId);
  }
  return [...ids];
}

/**
 * Core rows for this Program's schedule on the reached Players, plus the left-out Players of split
 * Groups. No synchronized Group reached → `[]` with no call. `firstCall` null = make it here.
 * Throws when a call fails.
 */
export async function runSyncPhaseCheck(
  self: SyncPhaseSelf,
  firstCall: ScheduleConflict[] | null,
  check: typeof checkScheduleConflicts,
): Promise<ScheduleConflict[]> {
  if (!reachesSyncGroup(self.channels, self.selection)) return [];
  const reached = reachedChannels(self.channels, self.selection);

  const ask = (deviceIds: string[]) =>
    check({
      publication_id: self.publicationId,
      device_ids: deviceIds,
      starts_at: self.schedule.starts_at,
      ends_at: self.endsAt,
      recurrence: self.schedule.recurrence,
      timezone: self.schedule.timezone,
      priority: self.priority,
    });
  const first = firstCall ?? (await ask(reached.flatMap((c) => (c.player ? [c.player.id] : []))));
  const others = syncPhaseOtherDeviceIds(self.channels, self.selection);
  if (others.length === 0) return first;

  const merged = new Map<string, ScheduleConflict>();
  for (const row of [...first, ...(await ask(others))]) {
    const seen = merged.get(row.publication_id);
    merged.set(
      row.publication_id,
      seen ? { ...seen, device_ids: [...new Set([...(seen.device_ids ?? []), ...(row.device_ids ?? [])])] } : row,
    );
  }
  return [...merged.values()];
}

export type SyncPhaseMismatch = {
  name: string;
  placements: { groupName: string; names: string[] }[];
  /** Groups where the two take turns on some screens (`names`) and one plays alone on the rest (`alone`). */
  turns: { groupName: string; names: string[]; alone: string[] }[];
  selfDesc: string;
  otherDesc: string;
  /** Whether the descriptions open with a length; otherwise the other side reads "ที่เริ่ม …". */
  showLength: boolean;
};

/** Distinct whole seconds, in first-seen order; 0 s Zones (no media) dropped. */
const wholeSeconds = (seconds: readonly number[]) => [...new Set(seconds.filter((s) => s > 0).map(Math.round))];

const startOf = (draft: ScheduleDraft) => draft.dailyStart.slice(0, 5);
const lengthsText = (seconds: readonly number[], tr: Tr) => seconds.map((s) => formatZoneSeconds(s, tr)).join(" / ");

function timeText(draft: ScheduleDraft, showTimezone: boolean, tr: Tr): string {
  if (draft.mode === "continuous") return tr("ตั้งเวลาแบบ Continuous", "Continuous");
  return `${tr("เริ่ม", "starts")} ${startOf(draft)}${showTimezone ? ` (${draft.timezone})` : ""}`;
}

/** `ownZoneSeconds` null = unknown (loading, failed, video/image). */
export function syncPhaseMismatches(
  self: SyncPhaseSelf,
  ownZoneSeconds: readonly number[] | null,
  rows: readonly ScheduleConflict[],
  mootIds: ReadonlySet<string> = new Set(),
  tr: Tr = thai,
): SyncPhaseMismatch[] {
  const complete = rows.flatMap((row) =>
    row.zones && row.device_ids && row.timezone && row.recurrence
      ? [{ row, zones: row.zones, deviceIds: row.device_ids, timezone: row.timezone, recurrence: row.recurrence }]
      : [],
  );
  // An older Core omits the fields: show nothing rather than guess.
  if (complete.length < rows.length) return [];

  const reached = new Set(reachedChannels(self.channels, self.selection).map((c) => c.id));
  const groups = [...syncGroups(self.channels).values()].sort((a, b) => byName(a.name, b.name));
  const ownAll = ownZoneSeconds ? wholeSeconds(ownZoneSeconds) : [];
  const ownLength = ownAll.length === 1 ? ownAll[0] : null;
  const selfDraft = scheduleToDraft(self.schedule, "", self.schedule.timezone);

  const mismatches: SyncPhaseMismatch[] = [];
  for (const { row, zones, deviceIds, timezone, recurrence } of [...complete].sort((a, b) => byName(a.row.name, b.row.name))) {
    const equal = !row.would_suppress && !row.would_be_suppressed;
    const selfKeepsShared = row.would_suppress || (equal && (row.blocks || self.isLayout));
    const placements: SyncPhaseMismatch["placements"] = [];
    const turns: SyncPhaseMismatch["turns"] = [];
    for (const group of groups) {
      const selfM = group.members.filter((m) => reached.has(m.channel.id));
      const otherM = group.members.filter((m) => deviceIds.includes(m.deviceId));
      const shared = new Set(selfM.filter((m) => otherM.includes(m)).map((m) => m.deviceId));
      // Equal flat Programs sharing a Player merge into one longer loop there, so a member that plays one alone drifts.
      if (shared.size > 0 && equal && !row.blocks && !self.isLayout) {
        const namesWhere = (isShared: boolean) =>
          group.members
            .filter((m) => (selfM.includes(m) || otherM.includes(m)) && shared.has(m.deviceId) === isShared)
            .map((m) => m.channel.name)
            .sort(byName);
        const alone = namesWhere(false);
        if (alone.length > 0 && !mootIds.has(row.publication_id)) turns.push({ groupName: group.name, names: namesWhere(true), alone });
        continue;
      }
      const selfPlays = selfM.filter((m) => !shared.has(m.deviceId) || selfKeepsShared);
      const otherPlays = otherM.filter((m) => !shared.has(m.deviceId) || !selfKeepsShared);
      if (selfPlays.length > 0 && otherPlays.length > 0) {
        placements.push({ groupName: group.name, names: otherPlays.map((m) => m.channel.name).sort(byName) });
      }
    }
    if (placements.length === 0 && turns.length === 0) continue;

    const otherDraft = scheduleToDraft(
      { starts_at: row.starts_at, ends_at: row.ends_at, timezone, recurrence },
      "",
      timezone,
    );
    const otherLengths = wholeSeconds(zones.map((zone) => zone.loop_duration_ms / 1000));
    const lengthsCompared = ownLength !== null && otherLengths.length > 0;
    const sameLength = lengthsCompared && otherLengths.every((s) => s === ownLength);
    const timezonesDiffer = selfDraft.timezone !== otherDraft.timezone;
    const continuous = selfDraft.mode === "continuous" || otherDraft.mode === "continuous";
    const minutesApart = (clock: ScheduleDraft) => Number(clock.dailyStart.slice(0, 2)) * 60 + Number(clock.dailyStart.slice(3, 5));
    const wholeLoopsApart =
      sameLength && ownLength !== null && (Math.abs(minutesApart(selfDraft) - minutesApart(otherDraft)) * 60000) % (ownLength * 1000) === 0;
    const startsDiffer = startOf(selfDraft) !== startOf(otherDraft) && !wholeLoopsApart;
    const lengthsDiffer = lengthsCompared && !sameLength;
    const isApart = lengthsDiffer || timezonesDiffer || startsDiffer || continuous;
    if (!isApart && turns.length === 0) continue;

    const describe = (draft: ScheduleDraft, lengths: readonly number[]) =>
      [
        lengthsDiffer ? tr(`ยาว ${lengthsText(lengths, tr)}`, lengthsText(lengths, tr)) : null,
        timezonesDiffer || startsDiffer || continuous ? timeText(draft, timezonesDiffer, tr) : null,
      ]
        .filter((part) => part !== null)
        .join(tr(" ", ", "));
    mismatches.push({
      name: row.name,
      placements: isApart ? placements : [],
      turns,
      selfDesc: describe(selfDraft, ownAll),
      otherDesc: describe(otherDraft, otherLengths),
      showLength: lengthsDiffer,
    });
  }
  return mismatches;
}

export function syncPhaseLines(mismatches: readonly SyncPhaseMismatch[], tr: Tr = thai): string[] {
  const lines = mismatches.slice(0, MAX_LINES).flatMap((m) => {
    const turns = m.turns.map(
      (t) =>
        tr(
          `${t.names.join(", ")} ในกลุ่มซิงค์ ${t.groupName} เล่น Program นี้สลับกับ ${m.name} แต่ ${t.alone.join(", ")} ไม่ได้สลับด้วย จอจะเล่นไม่ตรงจังหวะ`,
          `In sync Group ${t.groupName}, ${t.names.join(", ")} will alternate this Program with ${m.name} but ${t.alone.join(", ")} will not. The screens will play out of step.`,
        ),
    );
    if (m.placements.length === 0) return turns;
    const placements = m.placements.map((p) => tr(`${p.names.join(", ")} ในกลุ่มซิงค์ ${p.groupName}`, `${p.names.join(", ")} in sync Group ${p.groupName}`)).join(tr(" และ ", " and "));
    const line = tr(
      `Program นี้${m.selfDesc} แต่ ${placements} เล่น ${m.name} ${m.showLength ? "" : "ที่"}${m.otherDesc} ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ`,
      `This Program (${m.selfDesc}) airs at the same time as ${m.name} (${m.otherDesc}) on ${placements}. The screens will play out of step.`,
    );
    return [...turns, line];
  });
  return mismatches.length > MAX_LINES ? [...lines, tr(`และอีก ${mismatches.length - MAX_LINES} Program`, `and ${mismatches.length - MAX_LINES} more`)] : lines;
}

/**
 * What a surface shows for a check: its lines, "checking" while the calls or this Program's own
 * lengths (`undefined` = still loading) are pending, or "failed". Rows with no own length to wait
 * for show at once. `mootIds`: overlaps that never show (`readOverlaps`), so no screen takes turns.
 */
export function syncPhaseView(
  state: SyncPhaseRows,
  ownZoneSeconds: readonly number[] | null | undefined,
  mootIds?: ReadonlySet<string>,
  tr: Tr = thai,
): string[] | "checking" | "failed" {
  if (state.status === "failed" || state.status === "checking") return state.status;
  if (state.status === "idle") return [];
  if (state.rows.length > 0 && ownZoneSeconds === undefined) return "checking";
  return syncPhaseLines(syncPhaseMismatches(state.self, ownZoneSeconds ?? null, state.rows, mootIds, tr), tr);
}

export function syncSplitNeutralLine(programName: string, groupNames: readonly string[]): string {
  return `${programName} อยู่ในกลุ่มซิงค์ ${groupNames.join(", ")} แค่บางจอ — ถ้าความยาวเปลี่ยน จอในกลุ่มนี้อาจเล่นไม่ตรงจังหวะ`;
}
