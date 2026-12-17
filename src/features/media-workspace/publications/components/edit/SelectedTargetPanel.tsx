import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../delivery-copy";
import type { PublicationTarget } from "../../types";

/** Right column of Change Target: what Apply will store, plus the Target Summary (Channels + Locations). */
export function SelectedTargetPanel({
  rows,
  summary,
  groupChannelCount,
  onClear,
  onRemove,
}: {
  rows: PublicationTarget[];
  summary: { channels: number; locations: number };
  groupChannelCount: (groupId: string) => number;
  onClear: () => void;
  onRemove: (target: PublicationTarget) => void;
}) {
  const tr = trFor(useAppLocale());
  return (
    <aside className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">{tr(`เป้าหมายที่เลือก (${rows.length})`, `Selected Target (${rows.length})`)}</p>
        <button
          type="button"
          className="text-xs font-medium text-primary"
          onClick={onClear}
        >
          {tr("ล้างทั้งหมด", "Clear all")}
        </button>
      </div>
      <ul className="flex max-h-[16rem] flex-col gap-1 overflow-y-auto">
        {rows.map((target) => {
          const id = (target.channel_id ?? target.group_id)!;
          return (
            <li
              key={`${target.target_type}:${id}`}
              className="flex items-center justify-between gap-2 rounded-md bg-muted px-2.5 py-1.5 text-sm"
            >
              <span className="truncate">
                {target.target_type === "group"
                  ? tr(`ทั้งกลุ่ม ${target.name ?? id} · ${groupChannelCount(id)} Channel`, `Whole group ${target.name ?? id} · ${groupChannelCount(id)} channels`)
                  : (target.name ?? id)}
              </span>
              <button
                type="button"
                aria-label={tr(`ลบ ${target.name ?? id}`, `Remove ${target.name ?? id}`)}
                className="text-muted-foreground hover:text-foreground"
                onClick={() => onRemove(target)}
              >
                ×
              </button>
            </li>
          );
        })}
        {rows.length === 0 && <li className="text-xs text-muted-foreground">{tr("ยังไม่ได้เลือก", "Nothing selected.")}</li>}
      </ul>
      <div className="mt-auto rounded-lg border border-border p-3">
        <p className="mb-2 text-sm font-semibold text-foreground">{tr("สรุปเป้าหมาย", "Target Summary")}</p>
        <dl className="grid grid-cols-2 gap-2 text-center">
          <div>
            <dd className="text-xl font-semibold text-foreground">{summary.channels}</dd>
            <dt className="text-xs text-muted-foreground">Channels</dt>
          </div>
          <div>
            <dd className="text-xl font-semibold text-foreground">{summary.locations}</dd>
            <dt className="text-xs text-muted-foreground">{tr("สถานที่", "Locations")}</dt>
          </div>
        </dl>
      </div>
    </aside>
  );
}
