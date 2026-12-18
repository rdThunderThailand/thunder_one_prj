"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NoAccess } from "@/components/ui/NoAccess";
import { ArrowLeftIcon, ArrowRightIcon, PaperPlaneIcon } from "@/components/ui/icons";
import { wizardSteps } from "../mock-data";
import { useHasHydratedDraft, useIsDraftDirty, usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { Modal } from "@/components/ui/Modal";
import { usePublishDraft } from "../hooks/usePublishDraft";
import { useLayoutAspectRatio } from "../hooks/useLayoutAspectRatio";
import { useCannotPlayChannels } from "../hooks/useCannotPlayChannels";
import { useEmptyGroups } from "../hooks/useEmptyGroups";
import { useNowTick } from "../hooks/useNowTick";
import { useScreenRefresh } from "../hooks/useScreenRefresh";
import { useLayoutPublishBlock } from "../hooks/useLayoutPublishBlock";
import { publishCauseFix } from "../publish-cause-fix";
import { LayoutNotActiveNotice } from "./LayoutNotActiveNotice";
import { WizardProblemTargetsNotice } from "./ProblemTargetsNotice";
import { useRefreshProblemTargets } from "../hooks/useWizardProblemTargets";
import { PublishErrorFix } from "./PublishErrorFix";
import { fetchPublication } from "../services/publications-api";
import { fetchPlaylist } from "@/features/media-workspace/playlists";
import { detailToDraft } from "../detail-mapping";
import { classifyApiError, type ClassifiedError } from "@/lib/api/api-error";
import type { PlaylistDetail } from "../types";
import { attemptNext, isResumePending, resumeStep } from "../next-transition";
import { publicationSeedFromParams } from "../seed-resolver";
import { requireCompleteDraftSave } from "../draft-save-policy";
import { useCreateDraftEntry } from "../hooks/useCreateDraftEntry";
import { DraftResumePrompt } from "./DraftResumePrompt";
import { CreateCancelButton } from "./CreateCancelButton";
import { Button as LovableButton } from "@/components/ui/Button";
import { type WizardStepId } from "../step-validation";
import { ContentStep } from "./ContentStep";
import { PrepareContentStep } from "./PrepareContentStep";
import { ProgramStep } from "./ProgramStep";
import { PublicationStepper } from "./PublicationStepper";
import { PublishStep } from "./PublishStep";
import { ReviewStep } from "./ReviewStep";

// A re-opened draft lands where it left off (#199) and keeps every step before it reachable.
function landOnResumeStep() {
  const step = resumeStep(usePublicationDraftStore.getState());
  usePublicationDraftStore.setState({ step, furthestStep: step });
}

// Shared by the `?id=` resume effect and the revision-conflict banner's "โหลดใหม่" action — both fully
// overwrite local state from the server, on the premise that any local edits are not worth keeping.
async function loadDraft(id: string): Promise<void> {
  const detail = await fetchPublication(id);
  let playlist: PlaylistDetail | null = null;
  if (detail.playlist?.id) {
    try {
      playlist = await fetchPlaylist(detail.playlist.id);
    } catch {
      // Ignore playlist error per spec
    }
  }
  usePublicationDraftStore.getState().openDraft(detailToDraft(detail, playlist));
}

// The five ver02 Create steps (ADR 0072 §2):
//   1 Choose Content · 2 Prepare Content · 3 Program · 4 Review · 5 Publish
const MAX_BUILT_STEP = 5;

export function CreatePublicationPage({ draftOwner }: { draftOwner: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const seed = useMemo(
    () => publicationSeedFromParams({
      assetId: searchParams.get("assetId"),
      playlistId: searchParams.get("playlistId"),
      compositionId: searchParams.get("compositionId"),
    }),
    [searchParams],
  );

  const hasHydrated = useHasHydratedDraft(draftOwner);
  const isDirty = useIsDraftDirty();
  const step = usePublicationDraftStore((s) => s.step);
  const furthestStep = usePublicationDraftStore((s) => s.furthestStep);
  const publicationId = usePublicationDraftStore((s) => s.publicationId);
  const draftName = usePublicationDraftStore((s) => s.basicInfo.name);
  const goNextAction = usePublicationDraftStore((s) => s.goNext);
  const goBack = usePublicationDraftStore((s) => s.goBack);

  const setStep = usePublicationDraftStore((s) => s.setStep);
  const compositionId = usePublicationDraftStore((s) => s.compositionId);
  const playlistId = usePublicationDraftStore((s) => s.playlistId);
  const publicationType = usePublicationDraftStore((s) => s.basicInfo.publicationType);
  // ADR 0114: a Layout that is not Active is caught wherever the operator came from, not only in the picker.
  const layoutGate = useLayoutPublishBlock(compositionId, step);
  useRefreshProblemTargets({ hasHydrated, idParam });
  const { aspectRatio: layoutAspectRatio, failed: fitCheckFailed } = useLayoutAspectRatio(compositionId);

  const [resumedId, setResumedId] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [resumeFailure, setResumeFailure] = useState<ClassifiedError | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  // ADR 0123 rule 2: a refused stepper jump shows its error beside the stepper, not in the footer below the step.
  const [isStepperError, setIsStepperError] = useState(false);
  const loadedIdRef = useRef<string | null>(null);

  // Derived, not state: `resumedId` only settles once the fetch has finished, so
  // the wizard never paints the *previous* draft's values before ?id= replaces
  // them. Starting from a boolean that flips inside the effect would show one
  // frame of the wrong publication.
  const resumePending = isResumePending(idParam, resumedId, publicationId);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!idParam) return;
    // Read, not a dependency: the load itself sets publicationId, and re-running on that
    // would cancel this very effect before it lands on the resume step (#199).
    if (idParam === usePublicationDraftStore.getState().publicationId) return;
    if (loadedIdRef.current === idParam) return;

    loadedIdRef.current = idParam;
    let alive = true;

    const load = async () => {
      setResumeFailure(null);
      try {
        await loadDraft(idParam);
        if (!alive) return;
        landOnResumeStep();
      } catch (err) {
        if (!alive) return;
        setResumeFailure(classifyApiError(err, "โหลด draft ไม่สำเร็จ"));
      } finally {
        // Marks the attempt finished either way, so a failure shows the error
        // instead of hanging on the loading branch forever.
        if (alive) setResumedId(idParam);
      }
    };

    load();

    return () => {
      alive = false;
    };
  }, [hasHydrated, idParam]);

  const [retrying, setRetrying] = useState(false);

  const handleRetryResume = async () => {
    if (!idParam || retrying) return;
    setRetrying(true);
    setResumeFailure(null);
    try {
      await loadDraft(idParam);
      landOnResumeStep();
    } catch (err) {
      setResumeFailure(classifyApiError(err, "โหลด draft ไม่สำเร็จ"));
    } finally {
      setRetrying(false);
    }
  };

  const {
    channels,
    channelsError,
    tags,
    assets,
    reloadAssets,
    reloadChannels,
    assetsLoading,
    assetsError,
    loadingRefs,
    saving,
    error,
    errorCause,
    setError,
    showFailure,
    publishedId,
    conflicts,
    checkingConflicts,
    conflictsError,
    syncPhase,
    revisionConflict,
    setRevisionConflict,
    publishNow,
    canPublish,
    eligibilityChecks,
    persistDraft,
    isStaleDraft,
    saveDraft,
    saveStatus,
    setSaveStatus,
    savingNext,
    setSavingNext,
  } = usePublishDraft();
  const cannotPlay = useCannotPlayChannels(channels, assets, step >= 4);
  const emptyGroups = useEmptyGroups(loadingRefs || channelsError ? null : channels, reloadChannels);
  useScreenRefresh(step >= 4, reloadChannels);
  // A schedule can run out while the page is open: each tick re-reads the checks above.
  const now = useNowTick(10_000);
  const isPublishReady =
    canPublish && !layoutGate.reason && !cannotPlay.isLoading && cannotPlay.names.length === 0 && !emptyGroups.hasNoScreen;

  const entry = useCreateDraftEntry({
    hasHydrated, idParam, seed, assets, assetsLoading, assetsError,
    loadingChannels: loadingRefs, channelsError, revisionConflict, setRevisionConflict, persistDraft, isStaleDraft,
  });

  const persistForNavigation = async () => {
    const isFirstSave = !usePublicationDraftStore.getState().publicationId;
    const result = await persistDraft(false);
    if (result.kind === "skipped") {
      if (step !== 1 || publicationId) requireCompleteDraftSave(result);
      return false;
    }
    router.replace(`/media-workspace/program/create?id=${encodeURIComponent(result.publicationId)}`);
    // #426: Next / a stepper jump creates the Draft without Save draft (ADR 0086), so say so once, when the row first appears.
    if (isFirstSave) toast.success("บันทึกเป็น Draft แล้ว — ดูได้ที่หน้า Programs");
    // ADR 0086 §2: a withheld invalid schedule stays dirty but must not block the way back to fix it.
    if (!result.isComplete) return false;
    usePublicationDraftStore.getState().markSaved(result.draft);
    return true;
  };

  const [conflictBusy, setConflictBusy] = useState(false);

  const handleReloadFromServer = async () => {
    if (!publicationId) return;
    setConflictBusy(true);
    try {
      await loadDraft(publicationId);
      setRevisionConflict(null);
    } catch (err) {
      setResumeError(classifyApiError(err, "โหลด draft ไม่สำเร็จ").message);
    } finally {
      setConflictBusy(false);
    }
  };

  // Deliberately does not retry the save that hit the conflict — that action
  // (Save / Next / Publish) is a click the user makes again themselves, so an
  // overwrite is never silently auto-retried. Only re-arms the revision this
  // draft is holding, from the row's current value.
  const handleOverwrite = async () => {
    if (!publicationId) return;
    setConflictBusy(true);
    try {
      const detail = await fetchPublication(publicationId);
      usePublicationDraftStore.getState().setRevision(detail.revision ?? null);
      setRevisionConflict(null);
    } catch (err) {
      setResumeError(classifyApiError(err, "โหลดข้อมูลล่าสุดไม่สำเร็จ").message);
    } finally {
      setConflictBusy(false);
    }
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
      }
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
      setError(null); // clear a stale error from a prior failed attempt (e.g. Retry succeeding)
      goNextAction(MAX_BUILT_STEP);
    } else {
      setSaveStatus("error");
      const failure = classifyApiError(outcome.error, "Failed to save draft.");
      // The revision-conflict banner already shows this — avoid saying it twice.
      if (failure.kind !== "conflict") showFailure(failure);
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
        const failure = classifyApiError(err, "บันทึก draft ไม่สำเร็จ");
        // The revision-conflict banner already shows a conflict.
        if (failure.kind !== "conflict") showFailure(failure);
        return;
      } finally {
        setSavingNext(false);
      }
    }
    setError(null);
    setStep(target);
  };

  // ADR 0122 rule 17: saving first would return the refusal the fix is for, so the fix only jumps.
  // The edit stays in the local draft until the next save.
  const jumpToFix = (target: number) => {
    setError(null); // a jump to the fix leaves the old refusal behind
    setStep(target);
  };

  const isLastStep = step === wizardSteps.length;
  const nextStepLabel = wizardSteps[step]?.label ?? wizardSteps[wizardSteps.length - 1].label;
  const prevStepLabel = wizardSteps[step - 2]?.label;
  const nextButtonContent =
    saveStatus === "saving" ? (
      "กำลังบันทึก…"
    ) : (
      <>
        ถัดไป: {nextStepLabel} <ArrowRightIcon className="h-4 w-4" />
      </>
    );

  const displayError = error || resumeError || entry.seedError;

  const errorBlock = displayError && (
    <div className="flex items-center gap-2">
      <p className="text-xs font-medium text-error">{displayError}</p>
      <PublishErrorFix
        fix={error && errorCause ? publishCauseFix(errorCause, { type: publicationType, playlistId, compositionId }) : null}
        onStep={jumpToFix}
      />
      {saveStatus === "error" && !isStaleDraft && (
        <Button
          variant="outline"
          className="px-2.5 py-1 text-xs"
          onClick={handleNext}
          disabled={savingNext}
        >
          ลองอีกครั้ง
        </Button>
      )}
    </div>
  );

  // Avoid flashing step-1 defaults before a restored draft (possibly on a
  // later step) loads from localStorage.
  if (!hasHydrated) return null;
  if (resumePending || entry.isInitializing) {
    return (
      <Card className="p-6">
        <p className="text-center text-sm text-muted-foreground">กำลังโหลด draft…</p>
      </Card>
    );
  }

  if (resumeFailure) {
    return (
      <>
        {resumeFailure.kind === "forbidden" ? (
          <NoAccess message={resumeFailure.message} />
        ) : (
          <Card className="p-6">
            <p className="text-center text-sm text-error">{resumeFailure.message}</p>
          </Card>
        )}
        <div className="mt-4 flex justify-center gap-3">
          {resumeFailure.kind === "retryable" && (
            <Button variant="primary" onClick={handleRetryResume} disabled={retrying}>
              {retrying ? "กำลังโหลด…" : "ลองใหม่"}
            </Button>
          )}
          <Link href="/media-workspace/program" className={buttonClasses("secondary")}>
            กลับไปยังรายการ
          </Link>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col gap-4">
      <PageHeader
        titleInTopbar
        title="สร้าง Program"
        subtitle="สร้างและเผยแพร่ไปยัง Channel ของคุณ"
        actions={<CreateCancelButton disabled={saving || savingNext || conflictBusy} />}
      />

      <DraftResumePrompt {...entry.prompt} />

      <Modal
        open={(step === 1 || step === 3) && validationErrors.length > 0}
        onClose={() => setValidationErrors([])}
        title={step === 1 ? "ยังไม่ได้เลือกคอนเทนต์" : "ข้อมูล Program ยังไม่ครบ"}
        footer={<Button variant="primary" onClick={() => setValidationErrors([])}>ตกลง</Button>}
      >
        {validationErrors.map((err, idx) => (<p key={idx}>{err}</p>))}
      </Modal>

      {revisionConflict && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning-muted px-4 py-3 text-sm text-warning">
          <span>{revisionConflict}</span>
          <div className="flex shrink-0 gap-2">
            <Button
              variant="outline"
              className="px-3 py-1.5 text-xs"
              onClick={handleReloadFromServer}
              disabled={conflictBusy}
            >
              {conflictBusy ? "กำลังโหลด…" : "โหลดใหม่"}
            </Button>
            <Button
              variant="primary"
              className="px-3 py-1.5 text-xs"
              onClick={handleOverwrite}
              disabled={conflictBusy}
            >
              {conflictBusy ? "กำลังโหลด…" : "บันทึกทับ"}
            </Button>
          </div>
        </div>
      )}

      <Card className="px-5 py-3">
        <PublicationStepper currentStep={step} furthestStep={furthestStep} onStepSelect={(target) => void handleStepSelect(target)} />
      </Card>

      {/* Step 1 has no footer, so its errors show here, as does a refused stepper jump on any step. */}
      {(step === 1 || isStepperError) && errorBlock}

      {/* Step 1 — Choose Content */}
      {step === 1 && (
        <ContentStep
          busy={savingNext}
          assets={assets}
          tags={tags}
          reloadAssets={reloadAssets}
          assetsLoading={assetsLoading}
          assetsError={assetsError}
          onContentSelected={() => void handleNext()}
        />
      )}

      {compositionId && (step === 2 || step >= 4) && <LayoutNotActiveNotice compositionId={compositionId} gate={layoutGate} />}

      {/* Every step: once Program is reached, any save sends these targets (ADR 0122 rule 17). */}
      <WizardProblemTargetsNotice channels={loadingRefs || channelsError ? null : channels} />

      {/* Step 2 — Prepare Content */}
      {step === 2 && <PrepareContentStep assets={assets} tags={tags} showFieldErrors={showFieldErrors} />}

      {/* Step 3 — Program: Where / When / How + Additional Settings (ver02 Frame 3, #84) */}
      {step === 3 && (
        <ProgramStep
          channels={channels}
          loadingChannels={loadingRefs}
          channelsError={channelsError}
          aspectRatio={layoutAspectRatio}
          fitCheckFailed={fitCheckFailed}
          assets={assets}
          conflicts={conflicts}
          checkingConflicts={checkingConflicts}
          conflictsError={conflictsError}
          syncPhase={syncPhase}
          showFieldErrors={showFieldErrors}
        />
      )}

      {step === 4 && (
        <ReviewStep
          channels={channels}
          assets={assets}
          conflicts={conflicts}
          checkingConflicts={checkingConflicts}
          conflictsError={conflictsError}
          eligibilityChecks={eligibilityChecks}
          cannotPlay={cannotPlay.names}
          emptyGroups={emptyGroups.names}
          hasNoScreen={emptyGroups.hasNoScreen}
          isReady={isPublishReady}
          isLoading={loadingRefs || assetsLoading || cannotPlay.isLoading}
          aspectRatio={layoutAspectRatio}
          fitCheckFailed={fitCheckFailed}
          syncPhase={syncPhase}
          onEditProgram={() => setStep(3)}
        />
      )}

      {step === 5 && (
        <PublishStep
          channels={channels}
          assets={assets}
          conflicts={conflicts}
          eligibilityChecks={eligibilityChecks}
          cannotPlay={cannotPlay.names}
          emptyGroups={emptyGroups.hasNoScreen ? emptyGroups.names : []}
          isReady={isPublishReady}
          isLoading={loadingRefs || assetsLoading || cannotPlay.isLoading}
          isLayoutBlocked={!!layoutGate.reason}
          syncPhase={syncPhase}
          now={now}
          onStep={jumpToFix}
        />
      )}

      {step > 1 && (
        <Card className="mt-auto flex flex-col gap-2 p-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button
              variant="outline"
              className="mr-auto"
              onClick={goBack}
            >
              <ArrowLeftIcon className="h-4 w-4" /> {`กลับ: ${prevStepLabel}`}
            </Button>
            <LovableButton
              variant="outline"
              disabled={saving || !draftName.trim()}
              onClick={() => {
                setIsStepperError(false);
                void saveDraft();
              }}
            >
              {saving ? "กำลังบันทึก…" : isStaleDraft ? "บันทึกเป็นแบบร่างใหม่" : "บันทึกแบบร่าง"}
            </LovableButton>
            {isLastStep ? (
              <Button
                variant="primary"
                onClick={() => {
                  setIsStepperError(false);
                  void publishNow();
                }}
                disabled={saving || !isPublishReady}
              >
                <PaperPlaneIcon className="h-4 w-4" /> {saving ? "กำลังเผยแพร่…" : "เผยแพร่"}
              </Button>
            ) : (
              <Button variant="primary" onClick={handleNext} disabled={savingNext || step >= MAX_BUILT_STEP}>
                {nextButtonContent}
              </Button>
            )}
          </div>
          {!isStepperError && errorBlock}
          {publishedId && (
            <p className="text-xs font-medium text-success">
              เผยแพร่แล้ว (ID: {publishedId})
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
