import { useEffect } from "react";

const REFRESH_MS = 30_000;

/** Re-reads the Channels every 30 s while `isActive`, so a screen that drops off while the page is open is told. */
export function useScreenRefresh(isActive: boolean, reloadChannels: () => void) {
  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => {
      if (!document.hidden) reloadChannels();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [isActive, reloadChannels]);
}
