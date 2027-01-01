import { requestApi } from "@/lib/api/media-api";
import { hasEnded } from "../overlap-outcome";
import { buildPublicationListQuery } from "../publication-list-query";
import { withEndedWhenNoRoundLeft } from "../publication-status";

// Shared media endpoints live in the lib layer; re-exported so existing call sites
// keep importing from this service.
export { fetchCampaigns, fetchMediaAssets, fetchTags } from "@/lib/api/media-api";
import type {
  BasicInfoForm,
  ContentItem,
  Priority,
  Publication,
  PublicationDetail,
  PublicationListItem,
  PublicationListParams,
  PublicationSchedule,
  PublicationsPage,
  PublicationTarget,
  Recurrence,
  ScheduleConflict,
  SchedulePayload,
} from "../types";

function cleanBasicInfoBody(
  form: BasicInfoForm,
  publicationId: string | null
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: form.name.trim(),
  };

  if (publicationId) {
    body.publication_id = publicationId;
  }
  if (form.description?.trim()) {
    body.description = form.description.trim();
  }
  if (form.publication_type) {
    body.publication_type = form.publication_type;
  }
  if (form.playlist_id?.trim()) {
    body.playlist_id = form.playlist_id.trim();
  }
  if (form.composition_id?.trim()) {
    body.composition_id = form.composition_id.trim();
  }
  if (form.priority) {
    body.priority = form.priority;
  }
  // Always sent, even when empty: the backend treats a missing `tags` as
  // "leave untouched", so an empty array is the only way to clear them.
  body.tags = form.tags ?? [];
  // Left out when absent: the backend keeps the stored `metadata` then.
  if (form.metadata) body.metadata = form.metadata;

  return body;
}

export async function saveBasicInfo(
  form: BasicInfoForm,
  publicationId: string | null,
  targets?: PublicationTarget[],
  expectedRevision?: number | null,
  idempotencyKey?: string
): Promise<Publication> {
  const body = cleanBasicInfoBody(form, publicationId);
  // PATCH replaces every field it receives, so the caller must always post the
  // whole form. `targets` is the exception: omitting the key leaves the saved
  // targets untouched, which is what steps 1 and 2 want.
  if (targets) {
    body.targets = targets;
  }
  // Only meaningful on an update — a fresh draft (POST) has no revision to
  // race against yet. `media_publication_upsert` skips the check when omitted.
  if (publicationId && expectedRevision != null) {
    body.expected_revision = expectedRevision;
  }
  // Only sent on create: PATCH already addresses the row by publication_id and
  // never needs a dedupe key.
  if (!publicationId && idempotencyKey) {
    body.idempotency_key = idempotencyKey;
  }
  const method = publicationId ? "PATCH" : "POST";
  return requestApi<Publication>(method, "/media/publications", body);
}

export async function fetchPublications(
  status?: "draft" | "active" | "cancelled"
): Promise<PublicationListItem[]> {
  // The RPC takes a null status and returns every row (media_publications_list,
  // predicate `pub.status = p_status OR p_status IS NULL`), so a status-less call
  // is one request the caller can filter client-side by `status`.
  const query = status ? `?status=${status}` : "";
  const data = await requestApi<
    { publications?: PublicationListItem[] } | PublicationListItem[]
  >("GET", `/media/publications${query}`);
  if (Array.isArray(data)) {
    return data.map(withEndedWhenNoRoundLeft);
  }
  if (
    data &&
    typeof data === "object" &&
    "publications" in data &&
    Array.isArray(data.publications)
  ) {
    return data.publications.map(withEndedWhenNoRoundLeft);
  }
  return [];
}

/** The paged, filtered read behind the Programs list (BE-1). `fetchPublications` stays for the
 *  callers that want every row. */
export async function fetchPublicationsPage(
  params: PublicationListParams
): Promise<PublicationsPage> {
  const page = await requestApi<PublicationsPage>(
    "GET",
    `/media/publications${buildPublicationListQuery(params)}`
  );
  return { ...page, publications: page.publications.map(withEndedWhenNoRoundLeft) };
}

export async function fetchPublication(id: string): Promise<PublicationDetail> {
  return withEndedWhenNoRoundLeft(await requestApi<PublicationDetail>("GET", `/media/publications/${id}`));
}

export async function deletePublication(id: string): Promise<void> {
  await requestApi<unknown>("DELETE", `/media/publications/${id}`);
}

/** Stops an active publication. Devices drop it on their next poll. */
export async function cancelPublication(id: string): Promise<void> {
  await requestApi<unknown>("POST", `/media/publications/${id}/cancel`);
}

export async function duplicatePublication(
  id: string
): Promise<{
  publication_id: string;
  playlist_id: string | null;
  /** Deleted Groups the copy did not keep (ADR 0132 rule 6); absent from an older Core. */
  dropped_groups?: { id: string; name: string }[];
}> {
  return requestApi("POST", `/media/publications/${id}/duplicate`);
}

/** The warning for a copy that lost deleted Groups; `null` when nothing was dropped (ADR 0132 rule 6). */
export function droppedGroupsMessage(
  droppedGroups: { name: string }[] | undefined,
  tr: (th: string, en: string) => string = (th) => th,
): string | null {
  if (!droppedGroups?.length) return null;
  const names = droppedGroups.map((group) => group.name).join(", ");
  return tr(
    `Group ${names} ถูกลบแล้ว จึงไม่ได้ copy ไปด้วย — เลือกปลายทางใหม่ใน Program นี้`,
    `Group ${names} was deleted, so it was not copied. Choose new targets in this Program.`,
  );
}

export async function savePublicationContent(
  id: string,
  items: ContentItem[]
): Promise<{ playlist_id: string; item_count: number; revision: number }> {
  return requestApi<{ playlist_id: string; item_count: number; revision: number }>(
    "PUT",
    `/media/publications/${id}/content`,
    { items }
  );
}

export async function savePublicationSchedule(
  id: string,
  payload: SchedulePayload
): Promise<PublicationSchedule & { revision: number }> {
  return requestApi<PublicationSchedule & { revision: number }>(
    "PUT",
    `/media/publications/${id}/schedule`,
    payload
  );
}

/**
 * Step 5. Activates a draft: builds the publish jobs that real screens poll.
 * The RPC refuses a publication with no playlist or no targets.
 */
export async function activatePublication(id: string): Promise<{ job_id?: string }> {
  return requestApi<{ job_id?: string }>(
    "POST",
    `/media/publications/${id}/activate`
  );
}

/**
 * Re-publishes an active publication in place: a fresh snapshot and a fresh job, same
 * publication id (ADR 0053). This is the action a drift indicator offers — never a partial
 * update, so nothing reaches a screen without a deliberate publish (ADR 0049 §7).
 */
export async function republishPublication(id: string): Promise<{ job_id?: string }> {
  return requestApi<{ job_id?: string }>(
    "POST",
    `/media/publications/${id}/republish`
  );
}

/** Publish changes on a Scheduled/Live Program (ADR 0080): the whole Program in, a new Job out.
 *  Continue from the returned `revision` without reloading. */
export async function updatePublishedPublication(
  id: string,
  body: Record<string, unknown>
): Promise<{
  publication_id: string;
  revision: number;
  job_id: string;
  target_device_count: number;
}> {
  return requestApi("POST", `/media/publications/${id}/update-published`, body);
}

/** Retries failed/offline-stuck targets. Omit deviceIds to retry every eligible target. */
export async function retryPublicationTargets(
  id: string,
  deviceIds?: string[]
): Promise<{ retried_count: number; skipped_count: number }> {
  return requestApi<{ retried_count: number; skipped_count: number }>(
    "POST",
    `/media/publications/${id}/retry`,
    deviceIds ? { device_ids: deviceIds } : {}
  );
}

export async function checkScheduleConflicts(payload: {
  publication_id: string | null;
  device_ids: string[];
  starts_at: string;
  ends_at: string | null;
  recurrence?: Recurrence;
  timezone?: string;
  priority?: Priority;
}): Promise<ScheduleConflict[]> {
  if (payload.device_ids.length === 0) return [];
  const data = await requestApi<ScheduleConflict[]>(
    "POST",
    "/media/publications/conflicts",
    payload
  );
  return Array.isArray(data) ? data.filter((conflict) => !hasEnded(conflict)) : [];
}
