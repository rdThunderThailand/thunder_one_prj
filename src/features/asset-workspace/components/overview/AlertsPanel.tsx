"use client";

// Alerts & Notifications (option b, 2026-11-02): the same warranty and In Maintenance rows as
// Assets Needing Attention, shown as alerts with days left / days in maintenance. No data of its own;
// platform notifications stay in the Shell bell (02 §4.2). v4 also has an Inspection tab: it waits for Core to have that data.
import Link from "next/link";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { IconChip } from "../IconChip";
import { TH } from "./overview-th";

export interface AlertItem {
  key: string;
  kind: "Warranty" | "Maintenance";
  title: string;
  detail: string;
  href: string;
  /** "เหลือ 3 วัน", "หมดมา 5 วัน", "12 วัน" … */
  due: string;
  /** Red instead of yellow: the warranty has ended. */
  urgent?: boolean;
}

const TABS = [
  { key: "All", label: TH.tabAll },
  { key: "Warranty", label: TH.tabWarranty },
  { key: "Maintenance", label: TH.tabMaintenance },
] as const;

const KIND_LABEL = { Warranty: TH.tabWarranty, Maintenance: TH.tabMaintenance };

export function AlertsPanel({ items }: { items: AlertItem[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("All");
  const shown = tab === "All" ? items : items.filter((a) => a.kind === tab);

  return (
    <div>
      <div
        role="tablist"
        className="mb-1.5 flex gap-0.5 rounded-sm bg-muted p-0.5 text-xs leading-5 font-medium"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`cursor-pointer rounded-sm px-1.5 py-1 ${tab === key ? "bg-background text-foreground shadow-panel" : "text-muted-foreground hover:text-foreground"}`}
          >
            {label} ({key === "All" ? items.length : items.filter((a) => a.kind === key).length})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{TH.noAlerts}</p>
      ) : (
        // Five rows show, as in v4; the rest scroll.
        <ul className="max-h-69 divide-y divide-border overflow-y-auto">
          {shown.map((alert) => (
            <li
              key={alert.key}
              className="flex items-center gap-3 py-2"
            >
              <IconChip
                icon={TriangleAlert}
                className={`mt-0 h-7 w-7 rounded-full ${alert.urgent ? "bg-error-muted text-error" : "bg-warning-muted text-t1-amber-700"}`}
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={alert.href}
                  title={alert.title}
                  className="block truncate text-ui leading-5 font-semibold text-foreground hover:underline"
                >
                  {alert.title}
                </Link>
                <p className="truncate text-2xs leading-4.5 text-muted-foreground">{alert.detail}</p>
              </div>
              <span className="shrink-0 text-2xs text-muted-foreground">{alert.due}</span>
              <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-3xs leading-4 font-semibold text-foreground">
                {KIND_LABEL[alert.kind]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
