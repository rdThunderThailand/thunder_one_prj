"use client";

// My Tasks › one task (EMP-03, UC-007, AC-016, AC-019, M5): the caller's checklist, Verify, Report Unexpected and
// their findings. No Submit (each verify marks the task Submitted), no Complete / Reconcile / Close.
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { AssetWorkspaceListPage, type ListColumn } from "../../components/list-page/AssetWorkspaceListPage";
import { ReportFilterBar } from "../../components/reports/ReportFilterBar";
import { useListUrlState } from "../../components/list-page/useListUrlState";
import {
  SESSION_ASSET_RESULTS,
  bangkokToday,
  dueHint,
  scanMatch,
  sessionProgress,
  type Findings,
  type SessionAsset,
  type SessionAssets,
  type SessionDetail,
} from "../../domain/inventory";
import { INVENTORY_RESULT_TONE, SESSION_STATUS_TONE } from "../../domain/status-tone";
import { MyFindings } from "./MyFindings";
import { MyReportUnexpectedDialog, MyVerifyDialog } from "./MyTaskDialogs";
import { AlreadyChecked, MyTaskCamera, NotInTask, ScanButton } from "./MyTaskScan";
import { readAssetQrValue } from "../../domain/asset-qr-reference";
import { TASK_CLOSED, taskOpen } from "./my-tasks";

export function MyTaskView({ task, assets, findings }: {
  task: SessionDetail;
  /** `null` = the checklist read failed. */
  assets: SessionAssets | null;
  findings: Findings | null;
}) {
  const [verifying, setVerifying] = useState<SessionAsset | null>(null);
  const [reporting, setReporting] = useState<{ identifier?: string } | null>(null);
  const [camera, setCamera] = useState(false);
  // `label`: the code is an asset label link, so it is not shown and never sent as a tag, serial or barcode.
  const [qrMiss, setQrMiss] = useState<{ code: string; partial: boolean; label: boolean } | null>(null);
  // The last camera code sent to the search; a typed search that finds nothing only shows the list's empty state.
  const [scannedQ, setScannedQ] = useState<string | undefined>(undefined);
  const [qrChecked, setQrChecked] = useState<SessionAsset | null>(null);
  // Same rule as the admin session page: a searched or scanned code matching exactly one row opens Verify once.
  const url = useListUrlState();
  const q = url.get("q");
  const [dismissedQ, setDismissedQ] = useState<string | undefined>(undefined);
  const open = taskOpen(task.status);
  const settled = open && assets && !url.isPending && q !== dismissedQ;
  const hit = settled ? scanMatch(assets.data, q) : null;
  // Only an unchecked asset opens Verify by itself; a checked one shows "Already checked" with Change result.
  const shown = verifying ?? (hit && !hit.result ? hit : null);
  const checked = verifying ? null : qrChecked ?? (hit?.result ? hit : null);
  // With a Result filter on, an empty list does not mean the code is outside the task.
  const notInTask = qrMiss
    ?? (settled && q && q === scannedQ && !url.get("result") && assets.data.length === 0 ? { code: q, partial: false, label: false } : null);

  function scanned(code: string) {
    setCamera(false);
    setQrMiss(null);
    setQrChecked(null);
    // Scanning the same code again opens it again, even after its dialog or card was closed.
    setDismissedQ(undefined);
    const value = code.trim();
    const id = readAssetQrValue(value)?.assetId;
    // A barcode, tag or serial goes through the server search; a QR holds the asset id, matched on the loaded rows.
    if (!id) {
      setScannedQ(value);
      return url.set({ q: value });
    }
    const row = assets?.data.find((r) => r.assetId === id);
    if (row) return row.result ? setQrChecked(row) : setVerifying(row);
    setQrMiss({ code: value, partial: Boolean(assets && (q || url.get("result") || assets.total > assets.data.length)), label: true });
  }
  const progress = sessionProgress(task.counts);
  const hint = open ? dueHint(task.dueDate, bangkokToday()) : null;
  const locations = assets?.byLocation.map((l) => ({ id: l.id, name: l.name })) ?? [];

  const columns: ListColumn<SessionAsset>[] = [
    {
      key: "asset",
      header: "Asset",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere text-foreground">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.assetTag}</p>
        </div>
      ),
    },
    { key: "location", header: "Expected Location", render: (row) => row.expectedLocation?.name ?? "—", className: "hidden md:table-cell" },
    {
      key: "result",
      header: "Result",
      render: (row) => (
        <Badge
          variant="pill"
          color={row.result ? INVENTORY_RESULT_TONE[row.result] : "zinc"}
          className="whitespace-nowrap"
        >
          {row.result ?? "Remaining"}
        </Badge>
      ),
    },
    ...(open
      ? [{
          key: "verify",
          header: "",
          className: "text-right",
          render: (row: SessionAsset) => (
            <Button
              size="sm"
              variant={row.result ? "outline" : "default"}
              onClick={() => setVerifying(row)}
            >
              {row.result ? "Change" : "Verify"}
            </Button>
          ),
        }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <Link
        href="/asset-workspace/my-tasks"
        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <ArrowLeftIcon
          aria-hidden="true"
          className="h-4 w-4"
        />
        My Tasks
      </Link>
      <PageHeader
        title={task.name}
        subtitle={task.scopeLabel}
        actions={open
          ? (
              <>
                <ScanButton onClick={() => setCamera(true)} />
                <Button
                  variant="outline"
                  onClick={() => setReporting({})}
                >
                  Report Unexpected
                </Button>
              </>
            )
          : undefined}
      />
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
        <Badge
          variant="pill"
          color={SESSION_STATUS_TONE[task.status]}
        >
          {task.status}
        </Badge>
        {hint && <span className={hint.overdue ? "text-error" : "text-muted-foreground"}>{hint.text}</span>}
        <div className="flex min-w-48 flex-1 items-center gap-2">
          <span className="whitespace-nowrap tabular-nums">
            {progress.done.toLocaleString()} / {task.counts.expected.toLocaleString()} checked
          </span>
          <ProgressBar
            value={progress.pct}
            color={progress.pct >= 100 ? "emerald" : "indigo"}
          />
        </div>
      </Card>
      {!open && <p className="text-sm text-muted-foreground">{TASK_CLOSED}</p>}
      {open && camera && (
        <MyTaskCamera
          onScanned={scanned}
          onClose={() => setCamera(false)}
        />
      )}
      {checked && (
        <AlreadyChecked
          row={checked}
          onChange={() => {
            setQrChecked(null);
            setVerifying(checked);
          }}
          onDismiss={() => (qrChecked ? setQrChecked(null) : setDismissedQ(q))}
        />
      )}
      {notInTask && (
        <NotInTask
          code={notInTask.code}
          partial={notInTask.partial}
          label={notInTask.label}
          onReport={() => setReporting(notInTask.label ? {} : { identifier: notInTask.code })}
          onDismiss={() => (qrMiss ? setQrMiss(null) : setDismissedQ(q))}
        />
      )}

      <AssetWorkspaceListPage
        embedded
        title="Assets to check"
        filters={(url) => (
          <ReportFilterBar
            url={url}
            searchPlaceholder="Scan or search tag, serial, barcode or name"
            selects={[{ key: "result", label: "Result", options: SESSION_ASSET_RESULTS.map((value) => ({ value, label: value })) }]}
          />
        )}
        columns={columns}
        data={assets && { rows: assets.data, page: assets.page, pageSize: assets.pageSize, total: assets.total, totalPages: assets.totalPages }}
        getRowId={(row) => row.snapshotId}
        itemLabel="assets"
        emptyTitle="No assets to check"
        emptyBody="Nothing matches, or no assets are assigned to you in this task."
      />

      <MyFindings findings={findings} />

      {shown && (
        <MyVerifyDialog
          key={shown.snapshotId}
          taskId={task.id}
          row={shown}
          locations={locations}
          onClose={() => {
            setVerifying(null);
            setDismissedQ(q);
          }}
        />
      )}
      {reporting && (
        <MyReportUnexpectedDialog
          taskId={task.id}
          identifier={reporting.identifier}
          locations={locations}
          onClose={() => {
            setReporting(null);
            setQrMiss(null);
            setDismissedQ(q);
          }}
        />
      )}
    </div>
  );
}
