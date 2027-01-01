"use client";

import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ClockIcon, GridIcon, InfoIcon, LayoutIcon, MonitorIcon, UsersIcon } from "@/components/ui/icons";
import type { PreviewUrls } from "@/lib/api/media-api";
import { useAppLocale } from "@/lib/use-app-locale";
import { CompositionLibraryPreview } from "@/features/media-workspace/compositions/components/CompositionLibraryPreview";
import type { CompositionDetail, CompositionLibraryItem } from "@/features/media-workspace/compositions/types";
import { statusBadge } from "../../compositions/status-display";
import { compositionLayoutDisplayName, compositionLayoutTemplate, compositionOrientation } from "../composition-picker-filter";
import { pickerCopy } from "../picker-copy";
import { PickerDetailPanel, type PickerDetailField } from "./PickerPanels";

export const aspectRatioLabel = (resolution: string) => {
  const match = /^(\d+)x(\d+)$/.exec(resolution);
  if (!match) return resolution;
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const divisor = gcd(Number(match[1]), Number(match[2]));
  return `${Number(match[1]) / divisor}:${Number(match[2]) / divisor}`;
};

export function LayoutDetail({ item, detail, previews, expanded, onToggle }: { item: CompositionLibraryItem; detail: CompositionDetail | null; previews: PreviewUrls; expanded: boolean; onToggle: () => void }) {
  const copy = pickerCopy(useAppLocale());
  const text = copy.layout;
  const orientation = compositionOrientation(item.referenceResolution);
  const template = compositionLayoutTemplate(item);
  const badge = statusBadge(item.status);
  const resolution = item.referenceResolution ?? "—";
  const description = typeof detail?.metadata?.description === "string" ? detail.metadata.description : text.templateDescription(template);
  const tags = detail?.tags ?? item.tags ?? [];
  const fields: PickerDetailField[] = [
    { icon: <LayoutIcon />, label: text.layoutName, value: compositionLayoutDisplayName(item, text.custom) },
    { icon: <MonitorIcon />, label: text.aspectRatio, value: resolution === "—" ? resolution : `${template?.aspectRatio ?? aspectRatioLabel(resolution)} (${resolution.replace("x", " × ")})` },
    { icon: <MonitorIcon className="h-4 w-4 rotate-90" />, label: text.orientation, value: orientation ? text[orientation] : "—" },
    { icon: <GridIcon />, label: "Zones", value: text.zones(item.zone_count) },
    { icon: <UsersIcon />, label: copy.createdBy, value: item.createdBy?.displayName ?? "—" },
    { icon: <ClockIcon />, label: copy.updated, value: copy.dateTime(item.updated_at ?? item.created_at) },
    { icon: <InfoIcon />, label: copy.status, value: <Badge color={badge.color} variant="pill">{badge.label}</Badge> },
  ];

  return (
    <PickerDetailPanel
      preview={<CompositionLibraryPreview zones={item.previewZones} referenceResolution={item.referenceResolution} previews={previews} className="w-full rounded-lg" />}
      fields={fields}
      tags={tags}
      description={description}
      detailLabel={text.seeZones(item.zone_count)}
      expanded={expanded}
      onToggle={onToggle}
    >
      {detail ? (
        <ul className="mt-2 space-y-1 rounded-lg bg-muted p-3">
          {detail.zones.map((zone) => (
            <li key={zone.layout_zone_id} className="flex justify-between gap-3 text-xs">
              <span className="truncate text-muted-foreground">{zone.position + 1}. {zone.name}</span>
              <span className="shrink-0 text-muted-foreground">{zone.playlist_id ? text.bound : text.unbound}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Skeleton className="mt-2 h-20 w-full" />
      )}
    </PickerDetailPanel>
  );
}

type CardProps = { item: CompositionLibraryItem; selected: boolean; previews: PreviewUrls; onSelect: () => void };

export function LayoutGridCard({ item, selected, previews, onSelect }: CardProps) {
  const text = pickerCopy(useAppLocale()).layout;
  const badge = statusBadge(item.status);
  return (
    <button type="button" onClick={onSelect} className={`overflow-hidden rounded-xl border text-left ${selected ? "border-primary ring-2 ring-primary" : "border-border"}`}>
      <CompositionLibraryPreview zones={item.previewZones} referenceResolution={item.referenceResolution} previews={previews} className="w-full" />
      <div className="space-y-1 p-2">
        <p className="truncate text-xs font-semibold text-foreground">{item.name}</p>
        <p className="text-2xs text-muted-foreground">{compositionLayoutDisplayName(item, text.custom)} · {text.zones(item.zone_count)}</p>
        <Badge color={badge.color} variant="pill">{badge.label}</Badge>
      </div>
    </button>
  );
}

export function LayoutRow({ item, selected, previews, onSelect }: CardProps) {
  const copy = pickerCopy(useAppLocale());
  const text = copy.layout;
  const badge = statusBadge(item.status);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`grid w-full grid-cols-[1.5rem_5rem_minmax(0,1fr)_7rem] items-center gap-3 rounded-xl border p-2 text-left transition-colors ${selected ? "border-primary bg-accent ring-1 ring-primary/30" : "border-border hover:border-border hover:bg-muted"}`}
    >
      <span className={`grid h-5 w-5 place-items-center rounded-full border text-2xs ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
        {selected ? "✓" : ""}
      </span>
      <CompositionLibraryPreview zones={item.previewZones} referenceResolution={item.referenceResolution} previews={previews} className="h-12 w-20 rounded-lg" />
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{item.name}</span>
          {item.tags?.[0] && <span className="shrink-0 rounded-full bg-t1-purple-50 px-2 py-0.5 text-2xs font-medium text-t1-purple-700">{item.tags[0].name}</span>}
        </span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-ui text-muted-foreground">
          <span>{compositionLayoutDisplayName(item, text.custom)}</span>
          <span>{text.zones(item.zone_count)}</span>
          <span>{item.referenceResolution ?? text.noResolution}</span>
          <span>{copy.updatedOn(item.updated_at ?? item.created_at)}</span>
        </span>
      </span>
      <span className="text-right">
        <Badge color={badge.color} variant="pill">{badge.label}</Badge>
        <span className="mt-1 block truncate text-2xs text-muted-foreground">{item.createdBy?.displayName ?? "—"}</span>
      </span>
    </button>
  );
}
