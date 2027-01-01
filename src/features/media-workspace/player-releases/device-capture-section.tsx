"use client";

import { CAPTURE_INTERVALS } from "./device-state";

/** ADR 0134: how often this Player takes a picture of its screen. An older Core sends no value, and nothing shows. */
export function DeviceCaptureSection({ capabilities, value, isDisabled, onChange }: {
  capabilities: Record<string, unknown> | null | undefined;
  value: number | undefined;
  isDisabled: boolean;
  onChange: (seconds: number) => void;
}) {
  if (value === undefined) return null;
  return (
    <section className="grid justify-items-start gap-2">
      <h3 className="text-sm font-semibold">ภาพหน้าจอ</h3>
      {capabilities?.channel_capture_v1 === true ? (
        <>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            ถ่ายเองทุก
            <select
              value={value}
              disabled={isDisabled}
              onChange={(event) => onChange(Number(event.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {CAPTURE_INTERVALS.map((seconds) => (
                <option
                  key={seconds}
                  value={seconds}
                >
                  {seconds ? `${seconds / 60} นาที` : "ปิด"}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-muted-foreground">ปิดแล้วยังกดขอภาพได้</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Player รุ่นนี้ยังไม่รองรับ</p>
      )}
    </section>
  );
}
