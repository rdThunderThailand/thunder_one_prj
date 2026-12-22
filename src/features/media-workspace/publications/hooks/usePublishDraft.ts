"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { classifyApiError, describeApiError, UserFacingError, scheduleEndedMessage } from "@/lib/api/api-error";
import type { Tr, Words } from "@/lib/shell-tr";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { basicInfoToForm, draftItemsToContentItems, targetsFromSelection } from "../draft-mapping";
import { DraftSaveError, draftSavePolicy, requireCompleteDraftSave, type DraftPersistResult } from "../draft-save-policy";
import { computeEligibility, programGateInputFromDraft } from "../publish-eligibility";
import { formatDmy } from "../schedule";
import { hasAiringLeft, lastAiring } from "../schedule-airing";
import { draftToSchedule, toStoredSchedule } from "../schedule-preset";
import {
  activatePublication,
  fetchPublication,
  saveBasicInfo,
  savePublicationContent,
  savePublicationSchedule,
} from "../services/publications-api";
import { validateStep } from "../step-validation";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { usePublishRefs } from "./usePublishRefs";
import { useScheduleConflicts } from "./useScheduleConflicts";
import { useWizardFailure } from "./useWizardFailure";

export const SAVE_FAILED: Words = ["บันทึก draft ไม่สำเร็จ กรุณาลองใหม่", "Could not save the draft. Please try again."];
const PUBLISH_FAILED: Words = ["เผยแพร่ Program ไม่สำเร็จ กรุณาลองใหม่", "Could not publish the Program. Please try again."];

export function usePublishDraft() {
  const router = useRouter();
  const tr = trFor(useAppLocale());
  const { channelsRequest, ...refs } = usePublishRefs(tr);
  const { channels, assets, assetsLoading, loadingRefs } = refs;
  const { showRevisionConflict, showMessage, ...failure } = useWizardFailure(tr);
  const { clearError, showFailure } = failure;
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [savingNext, setSavingNext] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  // ADR 0086 §10: the id a save found dead. Keyed by id, so a save as new or a discard ends it.
  const [staleDraftId, setStaleDraftId] = useState<string | null>(null);

  const publicationId = usePublicationDraftStore((s) => s.publicationId);
  const isStaleDraft = staleDraftId !== null && staleDraftId === publicationId;
  const idempotencyKey = usePublicationDraftStore((s) => s.idempotencyKey);
  const step = usePublicationDraftStore((s) => s.step);
  const furthestStep = usePublicationDraftStore((s) => s.furthestStep);
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const schedule = usePublicationDraftStore((s) => s.schedule);
  const playlistId = usePublicationDraftStore((s) => s.playlistId);
  const compositionId = usePublicationDraftStore((s) => s.compositionId);
  const isMuted = usePublicationDraftStore((s) => s.isMuted);

  const draft = { publicationId, idempotencyKey, step, furthestStep, basicInfo, assetItems, playlistId, compositionId, channelIds, groupIds, groupNamesById, schedule, isMuted };
  const { conflicts, checkingConflicts, conflictsError, syncPhase } = useScheduleConflicts(channels);
  const eligibility = computeEligibility({
    program: programGateInputFromDraft(draft, channels),
    // Step 2 (Prepare Content) owns the name/type gate after the ver02 re-cut (ADR 0072 §2).
    basicInfoOk: validateStep(2, draft).valid,
    assets,
    conflicts,
    conflictsError,
    // Assets not being in yet must read as "not ready to publish", the same as the
    // other refs — otherwise a held assetItem briefly shows as unverifiable.
    loadingRefs: loadingRefs || assetsLoading,
    checkingConflicts,
  });
  const canPublish = eligibility.canPublish;
  const eligibilityChecks = eligibility.checks;

  /**
   * Persists basic info → content → schedule with the fields captured for this request.
   * `forPublish` forces the targets and the schedule to be sent regardless of
   * which step the user is on: activation is refused without either. On a plain
   * draft save, targets go once Program has been reached — the backend treats a
   * received `targets` as authoritative, so sending an empty array earlier would
   * wipe targets that were already saved. `asNew` lets a stale id be saved as a new draft.
   */
  const persistDraft = async (forPublish: boolean, options: { asNew?: boolean } = {}): Promise<DraftPersistResult> => {
    const state = usePublicationDraftStore.getState();
    const policy = draftSavePolicy(state, forPublish);
    // A composition draft may be saved before step 2 picks a Composition — the backend allows it
    // (media_publication_upsert, ADR 0049 §12, revised 2026-08-26) exactly like an unpicked
    // Playlist. Publishing still requires it; that guard stays.
    if (forPublish && state.basicInfo.publicationType === "composition" && !state.compositionId) {
      throw new UserFacingError(["กรุณาเลือก Layout ก่อนบันทึก", "Choose a Layout before you save"]);
    }
    // ver02 (ADR 0072 §2) runs Choose Content (step 1) before Prepare Content (step 2), where
    // the name is entered. `media_publication_upsert` refuses an empty name, so a draft with no
    // name yet has nothing to persist server-side — the selection lives in the localStorage
    // draft until step 2. Mirrors the same guard in `saveDraft`.
    if (!policy.shouldPersist) return { kind: "skipped", reason: state.basicInfo.name.trim() ? "content" : "name" };
    const channelResult = policy.sendTargets ? await channelsRequest.current : null;
    if (policy.sendTargets && (!channelResult || channelResult.failed)) {
      throw new DraftSaveError(["โหลด Channels ไม่สำเร็จ กรุณาโหลดหน้าใหม่ก่อนบันทึก", "Could not load Channels. Reload the page before you save."]);
    }
    const targets =
      policy.sendTargets
        ? targetsFromSelection(state.channelIds, state.groupIds, state.groupNamesById, channelResult?.channels ?? [])
        : undefined;

    const basicForm = basicInfoToForm(state.basicInfo, state.playlistId, state.compositionId, state.isMuted);
    let res;
    try {
      res = await saveBasicInfo(basicForm, state.publicationId, targets, state.revision, state.idempotencyKey);
    } catch (err) {
      // The draft id lives in localStorage forever, but the row it points at can be
      // deleted (or leave `draft` via cancel/activate) elsewhere. ADR 0086 §10: a new
      // row only when the operator chose Save as new after reading this message.
      const refusal = classifyApiError(err, SAVE_FAILED);
      if (state.publicationId && refusal.reason === "stale-draft") {
        if (!options.asNew) {
          setStaleDraftId(state.publicationId);
          throw new DraftSaveError(["draft เดิมถูกลบ ยกเลิก หรือเผยแพร่ไปแล้ว จึงบันทึกลงไปไม่ได้", "This draft was deleted, cancelled or published, so it cannot be saved."]);
        }
        // Re-minting first: reusing the old key would resolve the retry back to
        // the same dead row instead of creating a fresh draft (docs/adr/0007 media).
        state.resetIdempotencyKey();
        res = await saveBasicInfo(basicForm, null, targets, undefined, usePublicationDraftStore.getState().idempotencyKey);
      } else {
        // Surfaced as a dedicated banner (CreatePublicationPage), not the generic
        // error text — "reload" / "overwrite" are actions, not just a message.
        if (refusal.kind === "conflict") showRevisionConflict(err);
        throw err;
      }
    }
    const newId = res.publication_id || res.id || state.publicationId;
    if (!newId) {
      throw new Error("No publication ID returned from backend.");
    }
    state.setPublicationId(newId);
    if (typeof res.revision === "number") {
      state.setRevision(res.revision);
    }

    const contentItems = draftItemsToContentItems(state.assetItems);
    const savedContent = contentItems.length > 0;
    if (savedContent && state.basicInfo.publicationType !== "playlist") {
      // The RPC deletes every item of the linked playlist before inserting, so calling it with a
      // playlist the operator owns empties that playlist (ADR 0011).
      await savePublicationContent(newId, contentItems);
    }

    const savedSchedule = policy.sendSchedule;
    if (savedSchedule) {
      await savePublicationSchedule(newId, draftToSchedule(state.schedule));
    }

    // `set_content`/`set_schedule` bump `revision` server-side too (ADR 0003) but
    // don't return it, so re-fetch to keep the client's expected_revision from
    // going stale and self-conflicting on the next save.
    if (savedContent || savedSchedule) {
      const fresh = await fetchPublication(newId);
      if (typeof fresh.revision === "number") {
        state.setRevision(fresh.revision);
      }
    }

    return { kind: "saved", publicationId: newId, draft: state, isComplete: policy.isComplete };
  };

  const saveDraft = async (): Promise<string | null> => {
    // The name is the one field the publications endpoint refuses to take empty,
    // and Save as Draft skips the step gate that Next runs — so a brand-new draft
    // would reach the API with `name: ""` and come back as a schema error. Nothing
    // else is required here: a draft should save with as little filled in as the
    // backend will accept.
    if (!usePublicationDraftStore.getState().basicInfo.name.trim()) {
      const say = (tr: Tr) => tr("กรุณากรอกชื่อ Program ก่อนบันทึกร่าง", "Enter a Program name before you save the draft");
      showMessage(say);
      toast.error(say(tr));
      return null;
    }
    setSaving(true);
    clearError();
    // ADR 0086 §10: once a save found the id stale, the same button reads "บันทึกเป็นแบบร่างใหม่".
    const asNew = isStaleDraft;
    try {
      const result = await persistDraft(false, { asNew });
      if (result.kind === "saved") router.replace(`/media-workspace/program/create?id=${encodeURIComponent(result.publicationId)}`);
      const complete = requireCompleteDraftSave(result);
      usePublicationDraftStore.getState().markSaved(complete.draft);
      toast.success(asNew ? tr("บันทึกเป็น draft ใหม่แล้ว", "Saved as a new draft") : tr("บันทึกร่างแล้ว", "Draft saved"));
      return complete.publicationId;
    } catch (err) {
      const refusal = showFailure(err, SAVE_FAILED);
      if (refusal) toast.error(refusal.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const publishNow = async (): Promise<void> => {
    const state = usePublicationDraftStore.getState();
    // ponytail: an incomplete schedule is null here; step validation and Core still decide.
    const stored = toStoredSchedule(state.schedule);
    if (stored && !hasAiringLeft(stored)) {
      const end = lastAiring(stored);
      const label = end ? `${formatDmy(end.date)} ${end.time}` : undefined;
      showMessage((tr) => scheduleEndedMessage(label, tr), "schedule-ended");
      return;
    }
    setSaving(true);
    clearError();
    try {
      const result = requireCompleteDraftSave(await persistDraft(true));
      const newId = result.publicationId;
      await activatePublication(newId);
      setPublishedId(newId);
      state.cancelDraft();
      router.push(`/media-workspace/program/${newId}`);
    } catch (err) {
      const refusal = describeApiError(err, PUBLISH_FAILED, tr);
      // A retry after a timed-out publish lands here: the backend refused because
      // the first attempt already activated it, so this is a success reaching us late.
      if (refusal.kind === "already-active" && state.publicationId) {
        setPublishedId(state.publicationId);
        state.cancelDraft();
        router.push(`/media-workspace/program/${state.publicationId}`);
        return;
      }
      showFailure(err, PUBLISH_FAILED);
    } finally {
      setSaving(false);
    }
  };

  return {
    ...refs,
    ...failure,
    saving,
    publishedId,
    conflicts,
    checkingConflicts,
    conflictsError,
    syncPhase,
    saveDraft,
    publishNow,
    canPublish,
    eligibilityChecks,
    persistDraft,
    isStaleDraft,
    saveStatus,
    setSaveStatus,
    savingNext,
    setSavingNext,
  };
}
