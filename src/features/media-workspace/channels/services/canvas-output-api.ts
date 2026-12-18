import { parseScreenCanvas, type CanvasOutputRequest, type ScreenCanvas } from "../canvas-output.ts";

/** Core `GET /media/screens/{id}`: only its `canvas` block. `undefined` from a Core without canvas output. */
export async function fetchScreenCanvas(screenId: string): Promise<ScreenCanvas | undefined> {
  const { requestApi } = await import("../../../../lib/api/media-api.ts");
  const data = await requestApi<unknown>("GET", `/media/screens/${encodeURIComponent(screenId)}`);
  return parseScreenCanvas(data !== null && typeof data === "object" ? (data as Record<string, unknown>).canvas : undefined);
}

/** Core `PUT` / `DELETE /media/screens/{id}/canvas-output`. Returns the saved block; `none` sends nothing. */
export async function applyCanvasOutput(screenId: string, request: CanvasOutputRequest): Promise<ScreenCanvas | undefined> {
  if (request.kind === "none") return undefined;
  const { requestApi } = await import("../../../../lib/api/media-api.ts");
  const path = `/media/screens/${encodeURIComponent(screenId)}/canvas-output`;
  const data = request.kind === "clear"
    ? await requestApi<unknown>("DELETE", path)
    : await requestApi<unknown>("PUT", path, request.body);
  return parseScreenCanvas(data);
}
