"use client";

import { usePathname } from "next/navigation";

// Pages that use the Grid / Breakpoints page margin; the other Asset Workspace pages keep the shared one.
const STANDARD_MARGIN = /^\/asset-workspace(\/(locations|inventory|reports|settings)(\/.*)?)?$/;

/** Marker for the page margin in (dashboard)/layout.tsx. */
export function PageMarginMarker() {
  if (!STANDARD_MARGIN.test(usePathname())) return null;
  return (
    <span
      hidden
      data-asset-workspace
    />
  );
}
