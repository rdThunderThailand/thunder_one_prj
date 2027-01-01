"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { useCannotPlayChannels } from "../hooks/useCannotPlayChannels";
import { useContentBlock } from "../hooks/useContentBlock";
import { useCreateDraftEntry } from "../hooks/useCreateDraftEntry";
import { useDraftResume } from "../hooks/useDraftResume";
import { useEmptyGroups } from "../hooks/useEmptyGroups";
import { useLayoutAspectRatio } from "../hooks/useLayoutAspectRatio";
import { useLayoutPublishBlock } from "../hooks/useLayoutPublishBlock";
import { useNowTick } from "../hooks/useNowTick";
import { usePublishDraft } from "../hooks/usePublishDraft";
import { useScreenRefresh } from "../hooks/useScreenRefresh";
import { useWizardNavigation } from "../hooks/useWizardNavigation";
import { useRefreshProblemTargets, useWizardProblemTargets } from "../hooks/useWizardProblemTargets";
import { publishCauseFix } from "../publish-cause-fix";
import { publicationSeedFromParams } from "../seed-resolver";
import { useHasHydratedDraft, usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { ContentStep } from "./ContentStep";
import { CreateCancelButton } from "./CreateCancelButton";
import { DraftResumeFailure, RevisionConflictBanner } from "./DraftLoadNotices";
import { DraftResumePrompt } from "./DraftResumePrompt";
import { LayoutNotActiveNotice } from "./LayoutNotActiveNotice";
import { PrepareContentStep } from "./PrepareContentStep";
import { WizardProblemTargetsNotice } from "./ProblemTargetsNotice";
import { ProgramStep } from "./ProgramStep";
import { PublicationStepper } from "./PublicationStepper";
import { PublishErrorFix } from "./PublishErrorFix";
import { PublishStep } from "./PublishStep";
import { ReviewStep } from "./ReviewStep";
import { WizardFooter } from "./WizardFooter";

export function CreatePublicationPage({ draftOwner }: { draftOwner: string }) {
  const tr = trFor(useAppLocale());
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
  const step = usePublicationDraftStore((s) => s.step);
  const furthestStep = usePublicationDraftStore((s) => s.furthestStep);
  const setStep = usePublicationDraftStore((s) => s.setStep);
  const compositionId = usePublicationDraftStore((s) => s.compositionId);
  const playlistId = usePublicationDraftStore((s) => s.playlistId);
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  const publicationType = usePublicationDraftStore((s) => s.basicInfo.publicationType);
  // ADR 0114: a Layout that is not Active is caught wherever the operator came from, not only in the picker.
  const layoutGate = useLayoutPublishBlock(compositionId, step, tr);
  useRefreshProblemTargets({ hasHydrated, idParam });
  const { aspectRatio: layoutAspectRatio, failed: fitCheckFailed } = useLayoutAspectRatio(compositionId);

  const draft = usePublishDraft();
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
    publishedId,
    conflicts,
    checkingConflicts,
    conflictsError,
    syncPhase,
    revisionConflict,
    clearRevisionConflict,
    publishNow,
    canPublish,
    eligibilityChecks,
    persistDraft,
    isStaleDraft,
    saveDraft,
    saveStatus,
    savingNext,
  } = draft;
  const resume = useDraftResume({ hasHydrated, idParam, clearRevisionConflict, tr });
  const nav = useWizardNavigation({ tr, ...draft });
  const cannotPlay = useCannotPlayChannels(channels, assets, step >= 4);
  const isContentChosen = eligibilityChecks.some((check) => check.id === "content" && check.status === "pass");
  const content = useContentBlock({
    content: { type: publicationType, playlistId, compositionId, items: assetItems },
    library: assets,
    isEnabled: step >= 4 && !assetsLoading && isContentChosen,
    tr,
  });
  const listedChannels = loadingRefs || channelsError ? null : channels;
  const emptyGroups = useEmptyGroups(listedChannels, reloadChannels);
  const { hasProblems: hasProblemChannels } = useWizardProblemTargets(listedChannels);
  useScreenRefresh(step >= 4, reloadChannels);
  // A schedule can run out while the page is open: each tick re-reads the checks above.
  const now = useNowTick(10_000);
  const isChecking = loadingRefs || assetsLoading || content.isLoading || cannotPlay.isLoading;
  const isPublishReady =
    canPublish && !isChecking && !layoutGate.reason && !content.block && cannotPlay.names.length === 0 && !emptyGroups.hasNoScreen && !hasProblemChannels;

  const entry = useCreateDraftEntry({
    hasHydrated, idParam, seed, assets, assetsLoading, assetsError,
    loadingChannels: loadingRefs, channelsError, revisionConflict, clearRevisionConflict, persistDraft, isStaleDraft,
  });

  const displayError = error || resume.resumeError || entry.seedError;

  const errorBlock = displayError && (
    <div className="flex items-center gap-2">
      <p className="text-xs font-medium text-error">{displayError}</p>
      <PublishErrorFix
        fix={error && errorCause ? publishCauseFix(errorCause, { type: publicationType, playlistId, compositionId }, tr) : null}
        onStep={nav.jumpToFix}
      />
      {saveStatus === "error" && !isStaleDraft && (
        <Button
          variant="outline"
          className="px-2.5 py-1 text-xs"
          onClick={() => void nav.handleNext()}
          disabled={savingNext}
        >
          {tr("ลองอีกครั้ง", "Try again")}
        </Button>
      )}
    </div>
  );

  // Avoid flashing step-1 defaults before a restored draft (possibly on a
  // later step) loads from localStorage.
  if (!hasHydrated) return null;
  if (resume.resumePending || entry.isInitializing) {
    return (
      <Card className="p-6">
        <p className="text-center text-sm text-muted-foreground">{tr("กำลังโหลด draft…", "Loading the draft…")}</p>
      </Card>
    );
  }

  if (resume.resumeFailure) {
    return <DraftResumeFailure failure={resume.resumeFailure} retrying={resume.retrying} onRetry={() => void resume.handleRetryResume()} />;
  }

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col gap-4">
      <PageHeader
        titleInTopbar
        title={tr("สร้าง Program", "Create Program")}
        subtitle={tr("สร้างและเผยแพร่ไปยัง Channel ของคุณ", "Create a Program and publish it to your Channels")}
        actions={<CreateCancelButton disabled={saving || savingNext || resume.conflictBusy} />}
      />

      <DraftResumePrompt {...entry.prompt} />

      <Modal
        open={(step === 1 || step === 3) && nav.validationErrors.length > 0}
        onClose={nav.clearValidationErrors}
        title={step === 1 ? tr("ยังไม่ได้เลือกคอนเทนต์", "No content chosen yet") : tr("ข้อมูล Program ยังไม่ครบ", "The Program is not complete yet")}
        footer={<Button variant="primary" onClick={nav.clearValidationErrors}>{tr("ตกลง", "OK")}</Button>}
      >
        {nav.validationErrors.map((err, idx) => (<p key={idx}>{err}</p>))}
      </Modal>

      {revisionConflict && (
        <RevisionConflictBanner
          message={revisionConflict}
          busy={resume.conflictBusy}
          onReload={() => void resume.handleReloadFromServer()}
          onOverwrite={() => void resume.handleOverwrite()}
        />
      )}

      <Card className="px-5 py-3">
        <PublicationStepper currentStep={step} furthestStep={furthestStep} onStepSelect={(target) => void nav.handleStepSelect(target)} />
      </Card>

      {/* Step 1 has no footer, so its errors show here, as does a refused stepper jump on any step. */}
      {(step === 1 || nav.isStepperError) && errorBlock}

      {/* Step 1 — Choose Content */}
      {step === 1 && (
        <ContentStep
          busy={savingNext}
          assets={assets}
          tags={tags}
          reloadAssets={reloadAssets}
          assetsLoading={assetsLoading}
          assetsError={assetsError}
          onContentSelected={() => void nav.handleNext()}
        />
      )}

      {compositionId && (step === 2 || step >= 4) && <LayoutNotActiveNotice compositionId={compositionId} gate={layoutGate} />}

      {/* Every step: once Program is reached, any save sends these targets (ADR 0122 rule 17). */}
      <WizardProblemTargetsNotice channels={listedChannels} />

      {/* Step 2 — Prepare Content */}
      {step === 2 && <PrepareContentStep assets={assets} tags={tags} showFieldErrors={nav.showFieldErrors} />}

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
          showFieldErrors={nav.showFieldErrors}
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
          contentBlock={content.block}
          cannotPlay={cannotPlay.names}
          emptyGroups={emptyGroups.names}
          hasProblemChannels={hasProblemChannels}
          hasNoScreen={emptyGroups.hasNoScreen}
          isReady={isPublishReady}
          isLoading={isChecking}
          aspectRatio={layoutAspectRatio}
          fitCheckFailed={fitCheckFailed}
          syncPhase={syncPhase}
          onEditProgram={() => setStep(3)}
          onStep={nav.jumpToFix}
        />
      )}

      {step === 5 && (
        <PublishStep
          channels={channels}
          assets={assets}
          conflicts={conflicts}
          eligibilityChecks={eligibilityChecks}
          contentBlock={content.block}
          cannotPlay={cannotPlay.names}
          emptyGroups={emptyGroups.hasNoScreen ? emptyGroups.names : []}
          isReady={isPublishReady}
          isLoading={isChecking}
          noticeAbove={layoutGate.reason ? "layout" : hasProblemChannels ? "channels" : null}
          syncPhase={syncPhase}
          now={now}
          onStep={nav.jumpToFix}
        />
      )}

      {step > 1 && (
        <WizardFooter
          saving={saving}
          isSavingStep={saveStatus === "saving"}
          savingNext={savingNext}
          isStaleDraft={isStaleDraft}
          isPublishReady={isPublishReady}
          publishedId={publishedId}
          onSaveDraft={() => {
            nav.clearStepperError();
            void saveDraft();
          }}
          onPublish={() => {
            nav.clearStepperError();
            void publishNow();
          }}
          onNext={() => void nav.handleNext()}
        >
          {!nav.isStepperError && errorBlock}
        </WizardFooter>
      )}
    </div>
  );
}
