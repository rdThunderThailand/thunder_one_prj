"use client";

// Alerts & Notifications (option b, 2026-11-02): the same expiring-warranty and In Maintenance rows as
// Assets Needing Attention, shown as alerts with days left / days in maintenance. No data of its own;
// platform notifications stay in the Shell bell (02 §4.2).
import Link from "next/link";
import { useState } from "react";
import { ToolIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { IconChip } from "../IconChip";
import { TH } from "./overview-th";

export interface AlertItem {
  key: string;
  kind: "Warranty" | "Maintenance";
  title: string;
  detail: string;
  href: string;
  /** "เหลือ 3 วัน", "ซ่อมมาแล้ว 12 วัน" … */
  due: string;
}

const TABS = [
  { key: "All", label: TH.tabAll },
  { key: "Warranty", label: TH.tabWarranty },
  { key: "Maintenance", label: TH.tabMaintenance },
] as const;

const KIND_ICON = {
  Warranty: { Icon: WarningTriangleIcon, chip: "bg-error-muted text-error" },
  Maintenance: { Icon: ToolIcon, chip: "bg-warning-muted text-t1-amber-700" },
} as const;

export function AlertsPanel({ items }: { items: AlertItem[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("All");
  const shown = tab === "All" ? items : items.filter((a) => a.kind === tab);

  return (
    <div>
      <div
        role="tablist"
        className="mb-2 flex gap-3 border-b border-border text-2xs leading-4.5"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={tab === key ? "border-b-2 border-primary pb-1.5 font-semibold text-primary" : "pb-1.5 text-muted-foreground hover:text-foreground"}
          >
            {label} ({key === "All" ? items.length : items.filter((a) => a.kind === key).length})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{TH.noAlerts}</p>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((alert) => {
            const { Icon, chip } = KIND_ICON[alert.kind];
            return (
              <li
                key={alert.key}
                className="flex items-start gap-3 py-2 text-2xs leading-4.5"
              >
                <IconChip
                  icon={Icon}
                  className={chip}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={alert.href}
                    className="line-clamp-2 break-words font-semibold text-foreground hover:underline"
                  >
                    {alert.title}
                  </Link>
                  <p className="truncate text-muted-foreground">{alert.detail}</p>
                </div>
                <span className="shrink-0 font-semibold text-t1-amber-700">{alert.due}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
