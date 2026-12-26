"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getDeviceHistory } from "./actions";
import { reportLabel, thaiError } from "./device-detail";
import { formatThaiTime } from "./device-state";

type History = Awaited<ReturnType<typeof getDeviceHistory>>;

const formatBytes = (bytes: number | null) => (bytes === null ? "ไม่ทราบ" : `${(bytes / 1024 ** 3).toFixed(1)} GB`);

/** ADR 0029 amendment 1 item 7: read-only. The latest update check and the last 50 update reports of one device. */
export function DeviceHistory({ assetId, reportedAt }: {
  assetId: string;
  /** Time of the newest report the page knows: a newer one loads the history again. */
  reportedAt: string | null;
}) {
  const [history, setHistory] = useState<History | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    void getDeviceHistory(assetId).then((result) => {
      if (isCurrent) setHistory(result);
    });
    return () => { isCurrent = false; };
  }, [assetId, reportedAt, attempt]);

  if (!history) return <p role="status" className="text-sm text-muted-foreground">กำลังโหลดประวัติการอัปเดต…</p>;
  if ("error" in history) {
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-error">โหลดประวัติการอัปเดตไม่สำเร็จ {thaiError(history.error)}</p>
        <Button variant="outline" onClick={() => { setHistory(null); setAttempt((count) => count + 1); }}>ลองอีกครั้ง</Button>
      </div>
    );
  }

  const { last_check: check, reports } = history.data;
  return (
    <>
      <section className="grid gap-2 text-sm">
        <h3 className="font-semibold">การเช็คอัปเดตล่าสุด</h3>
        {check ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            {([
              ["เวลา", formatThaiTime(check.checked_at)],
              ["เวอร์ชัน", check.app_version],
              ["Track", check.update_track],
              ["โหมดติดตั้ง", check.update_install_mode],
              ["ตัวอัปเดต", check.updater_version ?? "ไม่ทราบ"],
              ["ระบบปฏิบัติการ", check.os_version ?? "ไม่ทราบ"],
              ["พื้นที่ว่าง", formatBytes(check.free_bytes)],
              ["ติดตั้งโดยไม่ต้องมีคนกด", check.silent_install_supported === null ? "ไม่ทราบ" : check.silent_install_supported ? "ได้" : "ไม่ได้"],
            ] as const).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="text-muted-foreground">เครื่องนี้ยังไม่เคยเช็คอัปเดต</p>}
      </section>

      <section className="grid gap-2 text-sm">
        <h3 className="font-semibold">ประวัติการอัปเดต</h3>
        {reports.length === 0 ? <p className="text-muted-foreground">ยังไม่มีรายงาน</p> : (
          <ol className="grid rounded-lg border border-border">
            {reports.map((report) => (
              <li key={report.id} className="border-b border-border px-3 py-2 last:border-0">
                <p className="font-medium">{reportLabel(report.state)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatThaiTime(report.received_at)}
                  {report.from_version && ` · จาก ${report.from_version} เป็น ${report.target_version ?? "ไม่ทราบ"}`}
                  {report.running_version && ` · ใช้อยู่ ${report.running_version}`}
                </p>
                {(report.error_stage || report.error_code) && (
                  <p className="text-xs text-error">{[report.error_stage, report.error_code].filter(Boolean).join(" · ")}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
