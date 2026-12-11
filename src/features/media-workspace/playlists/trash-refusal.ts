import type { ContentPermanentDeleteResult } from "@/lib/api/media-api";

/** Why Permanent delete kept some rows, naming what holds them (ADR 0137); null when all went. */
export function permanentDeleteRefusalMessage(
  results: PromiseSettledResult<ContentPermanentDeleteResult>[],
  noun: "playlist" | "layout" = "playlist",
): string | null {
  const refused = results.flatMap((result) => (result.status === "fulfilled" && !result.value.deleted ? [result.value] : []));
  const inProgram = refused.filter((result) => result.programs?.length);
  const inLayout = refused.filter((result) => result.reason === "in_layout");
  const failed = results.filter((result) => result.status === "rejected").length + refused.length - inProgram.length - inLayout.length;
  const programNames = uniqueNames(inProgram.flatMap((result) => result.programs ?? []));
  const layoutNames = uniqueNames(inLayout.flatMap((result) => result.layouts ?? []));
  const parts = [
    inProgram.length ? `ลบถาวรไม่ได้ ${inProgram.length} ${noun} เพราะยังถูกใช้ใน Program: ${programNames}` : "",
    inLayout.length ? `ลบถาวรไม่ได้ ${inLayout.length} ${noun} เพราะยังถูกใช้ใน Layout${layoutNames ? `: ${layoutNames}` : ""}` : "",
    failed ? `ลบไม่สำเร็จ ${failed} ${noun} กรุณาลองใหม่` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

const uniqueNames = (rows: { name: string }[]) => [...new Set(rows.map((row) => row.name))].join(", ");
