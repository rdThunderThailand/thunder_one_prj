"use client";

import { useEffect, useState } from "react";

/** The current time, refreshed every `everyMs`, so "5 seconds ago" keeps moving between polls. */
export function useNowTick(everyMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
