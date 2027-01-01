"use client";

import { useMemo, useState } from "react";
import { LoadFailure } from "@/features/people/shared";
import { departureStatTiles, departureTabs, matchesTab } from "../core-mapper";
import type { DepartureCounts, DepartureRow, DepartureTab } from "../types";
import { DepartureDetailPanel } from "./DepartureDetailPanel";
import { DepartureTable } from "./DepartureTable";
import { DepartureTableControls } from "./DepartureTableControls";
import { DeparturesFilterBar } from "./DeparturesFilterBar";
import { DeparturesHeader } from "./DeparturesHeader";
import { DeparturesStatTilesRow } from "./DeparturesStatTilesRow";
import { DeparturesTabs } from "./DeparturesTabs";

const NO_COUNTS: DepartureCounts = { total: 0, inProgress: 0, dueSoon: 0, completed: 0, cancelled: 0 };

interface DeparturesPageProps {
  /** Core's offboarding cases (`GET /tenants/:id/offboardings`, see ../core-mapper.ts). `null` when the fetch
   *  failed or no tenant/session was resolved — same "explicit error state, not fake content" discipline as
   *  people/personnel. */
  rows: DepartureRow[] | null;
  counts: DepartureCounts | null;
  /** For the step and close calls. `null` makes the panel read-only. */
  tenantId: string | null;
}

// HR Manager — departures roster + offboarding detail panel (`/people/departures`). Tabs filter the loaded
// cases client-side; tiles and tab counts are Core's tenant-wide counts.
export function DeparturesPage({ rows, counts, tenantId }: DeparturesPageProps) {
  const [activeTab, setActiveTab] = useState<DepartureTab["id"]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const tally = counts ?? NO_COUNTS;

  const visibleRows = useMemo(() => (rows ?? []).filter((row) => matchesTab(row, activeTab)), [rows, activeTab]);
  const selected = rows?.find((row) => row.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <DeparturesHeader />
      <DeparturesStatTilesRow tiles={departureStatTiles(tally)} />
      <DeparturesTabs tabs={departureTabs(tally)} active={activeTab} onChange={setActiveTab} />
      <DeparturesFilterBar />
      <DepartureTableControls shown={visibleRows.length} total={tally.total} />

      {rows === null ? (
        <LoadFailure message="ไม่สามารถโหลดข้อมูลการออกจากองค์กรได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <DepartureTable rows={visibleRows} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div className="lg:col-span-2">
            <DepartureDetailPanel departure={selected} tenantId={tenantId} onClose={() => setSelectedId(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
