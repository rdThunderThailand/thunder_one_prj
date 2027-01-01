"use client";

import { Fragment, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

export interface ShellStatus {
  autoRefresh: boolean;
  /** HH:MM:SS in Bangkok time. */
  updatedAt: string;
  isSample: boolean;
}

const bangkokTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Bangkok",
});

const noSubscribe = () => () => {};
let lastLoad: { pathname: string; time: string } | null = null;

/** When this browser opened the current page; null until hydrated, as only the browser knows it. */
function usePageLoadTime(): string | null {
  const pathname = usePathname();
  return useSyncExternalStore(
    noSubscribe,
    () => {
      if (lastLoad?.pathname !== pathname) lastLoad = { pathname, time: bangkokTime.format(new Date()) };
      return lastLoad.time;
    },
    () => null,
  );
}

export function PlatformShellStatusBar({ status }: { status?: ShellStatus }) {
  const loadedAt = usePageLoadTime();
  const parts = [
    // Nothing in the shell refreshes by itself, so real pages say so.
    `รีเฟรชอัตโนมัติ: ${status?.autoRefresh ? "เปิด" : "ปิด"}`,
    `อัปเดตล่าสุด: ${status?.updatedAt ?? loadedAt ?? "—"}`,
  ];

  return (
    <footer
      data-shell="status"
      className="figma-caption flex h-[35px] shrink-0 items-center gap-[8.5px] overflow-hidden whitespace-nowrap border-t border-border bg-background px-1 text-muted-foreground"
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-success"
      />
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <span aria-hidden="true">·</span>}
          <span>{part}</span>
        </Fragment>
      ))}
      {/* Phones have no room for the time zone beside the badge. */}
      <span
        aria-hidden="true"
        className="hidden sm:inline"
      >
        ·
      </span>
      <span className="hidden sm:inline">เขตเวลา: Asia/Bangkok (UTC+7)</span>
      {status?.isSample && (
        <span className="figma-nav figma-snap-box-thai flex h-[26px] shrink-0 items-center rounded-md bg-muted px-[11px]">ข้อมูลตัวอย่าง</span>
      )}
    </footer>
  );
}
