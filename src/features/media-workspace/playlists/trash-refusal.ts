import type { PlaylistPermanentDeleteResult } from "@/lib/api/media-api";

/** Why Permanent delete kept some playlists, worded for the person who asked; null when all went. */
export function permanentDeleteRefusalMessage(
  results: PromiseSettledResult<PlaylistPermanentDeleteResult>[],
): string | null {
  const refused = results.flatMap((result) => (result.status === "fulfilled" && !result.value.deleted ? [result.value] : []));
  const published = refused.filter((result) => result.reason === "published").length;
  const inLayout = refused.filter((result) => result.reason === "in_layout").length;
  const unexplained = refused.length - published - inLayout;
  const layoutNames = [...new Set(
    refused.flatMap((result) => (result.reason === "in_layout" ? (result.layouts ?? []).map((layout) => layout.name) : [])),
  )];
  const failed = results.filter((result) => result.status === "rejected").length + unexplained;
  const parts = [
    published ? `ลบถาวรไม่ได้ ${published} playlist เพราะเคยออกอากาศแล้ว ระบบเก็บไว้เป็นประวัติ` : "",
    inLayout
      ? `ลบถาวรไม่ได้ ${inLayout} playlist เพราะยังถูกใช้ใน Layout${layoutNames.length ? `: ${layoutNames.join(", ")}` : ""}`
      : "",
    failed ? `ลบไม่สำเร็จ ${failed} playlist กรุณาลองใหม่` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
