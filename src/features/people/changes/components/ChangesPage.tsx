"use client";

import { useMemo, useState } from "react";
import { LoadFailure } from "@/features/people/shared";
import { changeStatTiles, changeTabs } from "../core-mapper";
import type { ChangeCounts, ChangeRow, ChangeTab } from "../types";
import { ChangeDetailPanel } from "./ChangeDetailPanel";
import { ChangeTable } from "./ChangeTable";
import { ChangeTableControls } from "./ChangeTableControls";
import { ChangesFilterBar } from "./ChangesFilterBar";
import { ChangesHeader } from "./ChangesHeader";
import { ChangesStatTilesRow } from "./ChangesStatTilesRow";
import { ChangesTabs } from "./ChangesTabs";

const NO_COUNTS: ChangeCounts = {
  total: 0,
  "pending-approval": 0,
  "in-progress": 0,
  "needs-info": 0,
  completed: 0,
  cancelled: 0,
};

interface ChangesPageProps {
  /** Core's change requests (`GET /tenants/:id/changes`, see ../core-mapper.ts). `null` when the fetch failed or
   *  no tenant/session was resolved. */
  rows: ChangeRow[] | null;
  counts: ChangeCounts | null;
  /** For approve/reject. `null` hides them. */
  tenantId: string | null;
}

// HR Manager — change requests roster + approve/reject detail panel (`/people/changes`). Tabs filter the loaded
// requests client-side; tiles and tab counts are Core's tenant-wide counts. Approve/Reject write to Core and
// refresh the page (ChangeDetailPanel).
export function ChangesPage({ rows, counts, tenantId }: ChangesPageProps) {
  const [activeTab, setActiveTab] = useState<ChangeTab["id"]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const tally = counts ?? NO_COUNTS;

  const visibleRows = useMemo(
    () => (activeTab === "all" ? (rows ?? []) : (rows ?? []).filter((row) => row.status === activeTab)),
    [rows, activeTab]
  );
  const selectedChange = rows?.find((row) => row.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <ChangesHeader />
      <ChangesStatTilesRow tiles={changeStatTiles(tally)} />
      <ChangesTabs tabs={changeTabs(tally)} active={activeTab} onChange={setActiveTab} />
      <ChangesFilterBar />
      <ChangeTableControls shown={visibleRows.length} total={tally.total} />

      {rows === null ? (
        <LoadFailure message="ไม่สามารถโหลดข้อมูลการเปลี่ยนแปลงได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ChangeTable rows={visibleRows} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div className="lg:col-span-2">
            <ChangeDetailPanel change={selectedChange} tenantId={tenantId} onClose={() => setSelectedId(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
