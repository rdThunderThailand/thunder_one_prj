"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppLocale } from "@/lib/use-app-locale";
import { PageHeader } from "@/components/layout/PageHeader";
import { ArrowLeftIcon } from "@/components/ui/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/EmptyState";
import {
  cancelPublication,
  deletePublication,
  droppedGroupsMessage,
  duplicatePublication,
} from "../services/publications-api";
import { useLeaveGuard } from "../../editor-lifecycle/useLeaveGuard";
import { trFor } from "../delivery-copy";
import { useContentBlock } from "../hooks/useContentBlock";
import { useEditCannotPlay } from "../hooks/useEditCannotPlay";
import { useLayoutPublishBlock } from "../hooks/useLayoutPublishBlock";
import { publishCauseFix, publishFixCard } from "../publish-cause-fix";
import { LayoutNotActiveNotice } from "./LayoutNotActiveNotice";
import { ProblemTargetsNotice } from "./ProblemTargetsNotice";
import { problemTargets, problemTargetText } from "../problem-targets";
import { PublishErrorFix } from "./PublishErrorFix";
import { useProgramEdit } from "../hooks/useProgramEdit";
import { cannotPlayReason } from "../publish-outcome";
import { publicationDrift } from "../publication-drift";
import { safeReturnTo } from "../return-to";
import { selectionFromTargets } from "../target-picker";
import { programEditSubtitle } from "../program-edit";
import { computeEligibility, strictWireSchedule } from "../publish-eligibility";
import { nowIn } from "../schedule-preset";
import { DEFAULT_TIMEZONE } from "../schedule";
import { CannotPlayNotice } from "./edit/CannotPlayNotice";
import { CONFIRM_COPY, CONFIRM_COPY_TH } from "./edit/confirm-copy";
import { editPageCopy } from "./edit/edit-page-copy";
import { ProgramBreadcrumb } from "./edit/ProgramBreadcrumb";
import { ProgramDetailsCard } from "./edit/ProgramDetailsCard";
import { ProgramEditMenu } from "./edit/ProgramEditMenu";
import { ProgramEditRail } from "./edit/ProgramEditRail";
import { ProgramEditSkeleton } from "./edit/ProgramEditSkeleton";
import { ProgramPreviewButton } from "./edit/ProgramPreviewButton";
import { PublishChangesDialog } from "./edit/PublishChangesDialog";
import { ContentSourceCard } from "./edit/ContentSourceCard";
import { ScheduleCard, TargetCard } from "./edit/ProgramSummaryCards";

type PendingAction = "discard" | "end" | "delete" | null;
const PROGRAM_HREF = "/media-workspace/program";
export function PublicationEditPage({ id }: { id: string }) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const copy = editPageCopy(tr);
  const confirmCopy = locale === "th" ? CONFIRM_COPY_TH : CONFIRM_COPY;
  const router = useRouter();
  // Set by Now & Next / Calendar so Go Back, Discard, End and a successful publish land where the operator started.
  const returnTo = safeReturnTo(useSearchParams().get("returnTo"));
  const exitHref = returnTo ?? PROGRAM_HREF;
  const edit = useProgramEdit(id);
  const { detail, state, displayStatus, isDirty, busy, failure } = edit;
  const layoutId = state?.content.type === "composition" ? state.content.compositionId : null;
  const layoutGate = useLayoutPublishBlock(layoutId, undefined, tr);
  const cannotPlay = useEditCannotPlay(state, edit.channels);
  // Core rebuilds the content on a first publish and on every published change, so both are checked.
  const { block: contentBlock, isLoading: isCheckingContent } = useContentBlock({ content: state?.content ?? null, isEnabled: !!displayStatus && displayStatus !== "ended", tr });
  const [pending, setPending] = useState<PendingAction>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  // Reload / tab close use the browser prompt; Go Back and any in-app link use the Discard dialog.
  useLeaveGuard(isDirty, (href) => {
    setLeaveTo(href);
    setPending("discard");
  });
  if (edit.loadError) {
    return (
      <ErrorState
        title={tr("เปิดหน้าแก้ไขไม่ได้", "Could not open the Edit page")}
        description={edit.loadError.message}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={edit.retryLoad}
          >
            {tr("ลองอีกครั้ง", "Try again")}
          </Button>
        }
      />
    );
  }
  if (!detail || !state || !displayStatus) {
    return <ProgramEditSkeleton />;
  }

  const isDraft = displayStatus === "draft";
  const isEnded = displayStatus === "ended";
  // ADR 0090: on air, only the schedule's end may move.
  const isOnAir = displayStatus === "live" || displayStatus === "publishing" || displayStatus === "failed";
  const canSave = state.name.trim().length > 0 && !busy;
  // A Draft's saved schedule starts at creation, so Draft Publish takes the strict rules; a published
  // Program keeps its past start and passes its schedule as is (ADR 0002 amendment).
  const tz = state.schedule?.timezone || DEFAULT_TIMEZONE;
  const now = nowIn(tz);
  const gate = computeEligibility({
    program: { ...state, schedule: isDraft ? strictWireSchedule(state.schedule, now.date, now.time) : state.schedule },
    basicInfoOk: state.name.trim().length > 0,
    assets: null,
    loadingRefs: false,
    tr,
  });
  // Only a first publish activates the Layout; a published Program's edits do not.
  const layoutBlock = isDraft ? layoutGate.reason : null;
  // Core refuses a first publish and published changes alike (Core ADR 0020 §8).
  const cannotPlayBlock = !isEnded && cannotPlay.length > 0 ? cannotPlayReason(cannotPlay, tr) : null;
  const problemChannels = isDraft ? problemTargets(state.targets) : [];
  const problemChannelBlock = problemChannels.length > 0 ? problemTargetText(problemChannels[0], tr) : null;
  const publishBlock = gate.blockReason ?? contentBlock?.reason ?? (isCheckingContent ? tr("กำลังตรวจสื่อ…", "Checking the content…") : null) ?? layoutBlock ?? problemChannelBlock ?? cannotPlayBlock;
  // A refusal with a named cause shows once, at page level, next to its fix button.
  const partError = (part: string) => (failure?.part === part && !failure.cause ? failure.message : undefined);
  const causeFix = failure?.cause
    ? publishCauseFix(failure.cause, { type: state.content.type, playlistId: state.content.playlistId, compositionId: state.content.compositionId }, tr)
    : null;
  const scrollToCard = (card: ReturnType<typeof publishFixCard>) =>
    document.getElementById(`edit-card-${card}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const goToCard = (step: 1 | 2 | 3) => {
    if (failure?.cause) scrollToCard(publishFixCard(failure.cause, step));
  };
  const pageError = failure?.kind === "conflict"
    ? copy.conflictPage
    : failure && (!failure.part || failure.cause)
      ? failure.message
      : undefined;

  // Drift is about the published content; after a swap here it says nothing about the new one.
  const isPublishedContent =
    state.content.playlistId === (detail.playlist?.id ?? null) &&
    state.content.compositionId === (detail.composition?.id ?? null);
  const drift = isPublishedContent ? publicationDrift(detail) : [];
  const contentNotes =
    state.content.type === "composition"
      ? drift.length > 0
        ? [copy.layoutDrift]
        : []
      : drift.some((finding) => finding.level === "playlist")
        ? [copy.playlistDrift]
        : [];

  const goBack = () => {
    setLeaveTo(null);
    return isDirty ? setPending("discard") : router.push(exitHref);
  };
  const confirmPending = () => {
    const action = pending;
    setPending(null);
    if (action === "discard") return router.push(leaveTo ?? exitHref);
    const run = action === "end" ? cancelPublication(id) : deletePublication(id);
    run.then(() => router.push(action === "delete" ? PROGRAM_HREF : exitHref)).catch(() => setActionError(copy.actionFailed));
  };
  const duplicate = () =>
    duplicatePublication(id)
      .then((duplicated) => {
        const dropped = droppedGroupsMessage(duplicated.dropped_groups, tr);
        if (dropped) toast.warning(dropped);
        router.push(`${PROGRAM_HREF}/${duplicated.publication_id}/edit`);
      })
      .catch(() => setActionError(copy.duplicateFailed));
  const confirmPublish = () =>
    (isDraft ? edit.saveDraft(true) : edit.publishChanges()).then((failed) => {
      // Only a `[publish]` failure is explained inside the modal; every other outcome closes it.
      if (failed?.part !== "publish") setPublishOpen(false);
      // Every successful publish lands on Detail, which is where the result is; it keeps `returnTo` for its Back link.
      if (failed === null) router.push(`${PROGRAM_HREF}/${id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`);
    });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={copy.title(detail.name)}
        subtitle={programEditSubtitle(state, tr)}
        titleInTopbar
      />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <ProgramBreadcrumb
          listHref={PROGRAM_HREF}
          name={detail.name}
          status={displayStatus}
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goBack}
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            {copy.goBack}
          </Button>
          <ProgramPreviewButton
            key={state.content.playlistId ?? state.content.compositionId ?? "items"}
            content={state.content}
            size="sm"
          />
          {isDraft && (
            <Button
              variant="outline"
              size="sm"
              disabled={!canSave || !isDirty}
              onClick={() => edit.saveDraft(false)}
            >
              {copy.save}
            </Button>
          )}
          {isDraft && (
            <Button
              size="sm"
              disabled={!canSave || !gate.canPublish || publishBlock !== null}
              title={publishBlock ?? undefined}
              onClick={() => setPublishOpen(true)}
            >
              {copy.publish}
            </Button>
          )}
          {!isDraft && !isEnded && (
            <Button
              size="sm"
              disabled={!canSave || !gate.canPublish || publishBlock !== null || !isDirty}
              title={publishBlock ?? undefined}
              onClick={() => setPublishOpen(true)}
            >
              {copy.publishChanges}
            </Button>
          )}
          <ProgramEditMenu
            isDraft={isDraft}
            isEnded={isEnded}
            detailHref={`${PROGRAM_HREF}/${id}`}
            onDuplicate={duplicate}
            onDelete={() => setPending("delete")}
            onEnd={() => setPending("end")}
          />
        </div>
      </header>

      {(pageError || actionError) && (
        <p
          role="alert"
          className="rounded-lg bg-error-muted px-4 py-3 text-sm text-error"
        >
          {pageError ?? actionError}{" "}
          <PublishErrorFix
            fix={causeFix}
            onStep={goToCard}
          />
        </p>
      )}
      {isDraft && layoutId && (
        <LayoutNotActiveNotice
          compositionId={layoutId}
          gate={layoutGate}
        />
      )}
      {contentBlock && (
        <p
          role="status"
          className="rounded-lg bg-warning-muted px-4 py-3 text-sm wrap-anywhere text-warning"
        >
          {contentBlock.reason}{" "}
          <PublishErrorFix
            fix={contentBlock.fix}
            onStep={() => scrollToCard("content")}
          />
        </p>
      )}
      {isDraft && (
        <ProblemTargetsNotice
          targets={problemChannels}
          onRemove={(channelId) => edit.patch({ targets: state.targets.filter((target) => target.channel_id !== channelId) })}
        />
      )}
      {cannotPlayBlock && (
        <CannotPlayNotice
          reason={cannotPlayBlock}
          onFix={() => scrollToCard("targets")}
          tr={tr}
        />
      )}
      {failure?.kind === "conflict" && (
        <p className="text-sm text-muted-foreground">
          {copy.conflictNote}{" "}
          <button
            type="button"
            className="text-primary underline"
            onClick={() => window.location.reload()}
          >
            {copy.reload}
          </button>
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <ProgramDetailsCard
            state={state}
            disabled={isEnded}
            error={partError("details")}
            onChange={edit.patch}
          />
          <div id="edit-card-content">
            <ContentSourceCard
              state={state}
              disabled={isEnded}
              error={partError("content")}
              onChange={(content) => edit.patch({ content })}
              onMutedChange={(isMuted) => edit.patch({ isMuted })}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div id="edit-card-targets">
              <TargetCard
                state={state}
                disabled={isEnded}
                channels={edit.channels}
                error={partError("targets")}
                onChange={(targets) => edit.patch({ targets })}
              />
            </div>
            <div id="edit-card-schedule">
              <ScheduleCard
                state={state}
                disabled={isEnded}
                isStartLocked={isOnAir}
                contentEndsAt={isPublishedContent ? detail.content_ends_at : null}
                error={partError("schedule")}
                onChange={(schedule) => edit.patch({ schedule })}
              />
            </div>
          </div>
        </div>
        <ProgramEditRail
          detail={detail}
          state={state}
          channels={edit.channels}
          status={displayStatus}
          isDirty={isDirty}
          readOnly={isEnded}
          onPriority={(priority) => edit.patch({ priority })}
        />
      </div>

      <PublishChangesDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        publicationId={id}
        schedule={state.schedule}
        priority={state.priority}
        content={state.content}
        isFirstPublish={isDraft}
        checkConflicts={edit.checkConflicts}
        removedTargets={isDraft ? [] : edit.removedTargets}
        contentNotes={isDraft ? [] : contentNotes}
        channels={edit.channels}
        selection={selectionFromTargets(state.targets)}
        publishError={failure?.part === "publish" ? failure.message : null}
        busy={busy}
        onConfirm={confirmPublish}
      />

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending && confirmCopy[pending].title}</AlertDialogTitle>
            <AlertDialogDescription>{pending && confirmCopy[pending].body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{pending === "discard" ? copy.stay : copy.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={confirmPending}
            >
              {pending && confirmCopy[pending].action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
