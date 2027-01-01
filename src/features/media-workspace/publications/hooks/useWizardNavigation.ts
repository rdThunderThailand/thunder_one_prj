"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Tr } from "@/lib/shell-tr";
import { requireCompleteDraftSave } from "../draft-save-policy";
import { attemptNext } from "../next-transition";
import type { WizardStepId } from "../step-validation";
import { useIsDraftDirty, usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { SAVE_FAILED, type usePublishDraft } from "./usePublishDraft";

// The five ver02 Create steps (ADR 0072 §2):
//   1 Choose Content · 2 Prepare Content · 3 Program · 4 Review · 5 Publish
export const MAX_BUILT_STEP = 5;

type PublishDraft = ReturnType<typeof usePublishDraft>;

/** Moving between steps: Next and a stepper jump both save first. */
export function useWizardNavigation({
  tr,
  persistDraft,
  isStaleDraft,
  clearError,
  showFailure,
  savingNext,
  setSavingNext,
  setSaveStatus,
}: { tr: Tr } & Pick<PublishDraft, "persistDraft" | "isStaleDraft" | "clearError" | "showFailure" | "savingNext" | "setSavingNext" | "setSaveStatus">) {
  const router = useRouter();
  const isDirty = useIsDraftDirty();
  const step = usePublicationDraftStore((s) => s.step);
  const publicationId = usePublicationDraftStore((s) => s.publicationId);
  const goNextAction = usePublicationDraftStore((s) => s.goNext);
  const setStep = usePublicationDraftStore((s) => s.setStep);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  // ADR 0123 rule 2: a refused stepper jump shows its error beside the stepper, not in the footer below the step.
  const [isStepperError, setIsStepperError] = useState(false);

  const persistForNavigation = async () => {
    const isFirstSave = !usePublicationDraftStore.getState().publicationId;
    const result = await persistDraft(false);
    if (result.kind === "skipped") {
      if (step !== 1 || publicationId) requireCompleteDraftSave(result);
      return false;
    }
    router.replace(`/media-workspace/program/create?id=${encodeURIComponent(result.publicationId)}`);
    // #426: Next / a stepper jump creates the Draft without Save draft (ADR 0086), so say so once, when the row first appears.
    if (isFirstSave) toast.success(tr("บันทึกเป็น Draft แล้ว — ดูได้ที่หน้า Programs", "Saved as a Draft — find it on the Programs page"));
    // ADR 0086 §2: a withheld invalid schedule stays dirty but must not block the way back to fix it.
    if (!result.isComplete) return false;
    usePublicationDraftStore.getState().markSaved(result.draft);
    return true;
  };

  const handleNext = async () => {
    if (savingNext) return;
    setIsStepperError(false);
    let didSave = false;
    const outcome = await attemptNext(
      step as WizardStepId,
      usePublicationDraftStore.getState(),
      async () => {
        // Only reached when the step validates, so the "saving" flip and the
        // stale-error clear both land at the same moment they used to.
        setValidationErrors([]);
        setShowFieldErrors(false);
        setSavingNext(true);
        setSaveStatus("saving");
        didSave = await persistForNavigation();
      },
      tr,
    );

    if (outcome.kind === "invalid") {
      setValidationErrors(outcome.errors);
      // Prepare Content (name) and Program (schedule) show their errors inline.
      if (step === 2 || step === 3) setShowFieldErrors(true);
      return;
    }
    setSavingNext(false);
    if (outcome.kind === "saved") {
      setSaveStatus(didSave ? "saved" : "idle");
      clearError(); // clear a stale error from a prior failed attempt (e.g. Retry succeeding)
      goNextAction(MAX_BUILT_STEP);
    } else {
      setSaveStatus("error");
      showFailure(outcome.error, SAVE_FAILED);
    }
  };

  // #226: a stepper jump on a server draft saves first, like Next — otherwise a content change
  // made before the jump lives only in this browser.
  const handleStepSelect = async (target: number) => {
    setIsStepperError(true);
    // ADR 0086 §10: a stale id has no row to save to; the jump lets step 1 reach Save as new draft.
    if (publicationId && isDirty && !isStaleDraft) {
      // ADR 0124 §1: Cancel stays disabled until this save lands.
      setSavingNext(true);
      try {
        await persistForNavigation();
      } catch (err) {
        showFailure(err, SAVE_FAILED);
        return;
      } finally {
        setSavingNext(false);
      }
    }
    clearError();
    setStep(target);
  };

  // ADR 0122 rule 17: saving first would return the refusal the fix is for, so the fix only jumps.
  // The edit stays in the local draft until the next save.
  const jumpToFix = (target: number) => {
    clearError(); // a jump to the fix leaves the old refusal behind
    setStep(target);
  };

  return {
    validationErrors,
    clearValidationErrors: () => setValidationErrors([]),
    showFieldErrors,
    isStepperError,
    clearStepperError: () => setIsStepperError(false),
    handleNext,
    handleStepSelect,
    jumpToFix,
  };
}
