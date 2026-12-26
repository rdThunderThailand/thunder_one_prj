"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { NoAccess } from "@/components/ui/NoAccess";
import { classifyApiError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { publicationPreviewTarget } from "@/features/media-workspace/preview/publication-preview-target";
import { mediaStatus } from "../../media-status";
import { programHeadline } from "../delivery-headline";
import { buildScreens, isProgramEnded, screenContext } from "../delivery-progress";
import { trFor } from "../delivery-copy";
import { detailCopy } from "../detail-copy";
import { useChannelNames } from "../hooks/useChannelNames";
import { useDeliveryProgress } from "../hooks/useDeliveryProgress";
import { useNowTick } from "../hooks/useNowTick";
import { useOutranking } from "../hooks/useOutranking";
import { useProgramFiles } from "../hooks/useProgramFiles";
import { newScreenDrift, publicationDrift } from "../publication-drift";
import { backLink, safeReturnTo } from "../return-to";
import { DEFAULT_TIMEZONE } from "../schedule";
import {
  cancelPublication,
  deletePublication,
  droppedGroupsMessage,
  duplicatePublication,
  republishPublication,
  retryPublicationTargets,
} from "../services/publications-api";
import type { PublicationDetail } from "../types";
import { DeliveryHeadline } from "./DeliveryHeadline";
import { DeliveryScreens } from "./DeliveryScreens";
import { DetailSummaryRail } from "./DetailSummaryRail";
import { DriftCard } from "./DriftCard";
import { useContentSummary } from "./edit/use-content-summary";
import { ProgramDetailActions, type ActionKind } from "./ProgramDetailActions";

const PROGRAM_HREF = "/media-workspace/program";

export function PublicationDetailPage({ id }: { id: string }) {
  const locale = useAppLocale();
  const copy = detailCopy(locale);
  const progress = useDeliveryProgress(id);
  const returnTo = safeReturnTo(useSearchParams().get("returnTo"));

  if (progress.detail) {
    return (
      <DetailBody
        id={id}
        detail={progress.detail}
        returnTo={returnTo}
        progress={progress}
      />
    );
  }
  if (progress.loadError) {
    return (
      <>
        {progress.loadError.kind === "forbidden" ? (
          <NoAccess message={progress.loadError.message} />
        ) : (
          <Card className="p-6">
            <p className="text-center text-sm text-error">{progress.loadError.message}</p>
          </Card>
        )}
        <div className="mt-4 flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={progress.refresh}
          >
            {copy.reload}
          </Button>
          <Link
            href={PROGRAM_HREF}
            className={buttonClasses("secondary")}
          >
            {copy.backToList}
          </Link>
        </div>
      </>
    );
  }
  return (
    <Card className="p-6">
      <p className="text-center text-sm text-muted-foreground">{copy.loading}</p>
    </Card>
  );
}

function DetailBody({
  id,
  detail,
  returnTo,
  progress,
}: {
  id: string;
  detail: PublicationDetail;
  returnTo: string | null;
  progress: ReturnType<typeof useDeliveryProgress>;
}) {
  const router = useRouter();
  const locale = useAppLocale();
  const copy = detailCopy(locale);
  const now = useNowTick(5000);
  const channels = useChannelNames();
  const [isBusy, setIsBusy] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const tz = detail.schedule?.timezone || DEFAULT_TIMEZONE;
  const content = {
    type: detail.publication_type,
    name: (detail.publication_type === "composition" ? detail.composition?.name : detail.playlist?.name) ?? null,
    playlistId: detail.playlist?.id ?? null,
    compositionId: detail.composition?.id ?? null,
    items: [],
  };
  const { summary } = useContentSummary(content, detail.activated_at);
  const isWeb = detail.publication_type === "web" || detail.publication_type === "html";
  const known = useProgramFiles(content.playlistId, content.compositionId, isWeb, detail.activated_at);

  // The stored `status` gates what can be done; the badge is Core's `display_status`, absent only on a Core that
  // predates ADR 0080 (then no badge shows rather than a guessed one). Ended by schedule and cancelled both read
  // as Ended, the same as the Programs list (ADR 0138 decision 9).
  const isEnded = isProgramEnded(detail);
  const kind: ActionKind = detail.status === "draft" ? "draft" : isEnded ? "ended" : "active";
  const status = detail.display_status ? mediaStatus(detail.display_status) : null;
  const ctx = screenContext(detail, now);
  const rows = buildScreens(detail, progress.proof, channels, now);
  const headline = programHeadline(detail, rows, isEnded, locale, now, useOutranking(id, detail, rows, now));
  const drift = [...publicationDrift(detail), ...newScreenDrift(detail, channels)];
  const back = backLink(returnTo);
  const editHref =
    kind === "draft"
      ? `${PROGRAM_HREF}/create?id=${id}`
      : `${PROGRAM_HREF}/${id}/edit${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  const previewHref = publicationPreviewTarget(detail) ? `/media-workspace/preview/publication/${id}` : null;

  const title = useMemo(
    () => (
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">{detail.name}</span>
        {status && (
          <Badge
            color={status.color}
            variant="pill"
            className="shrink-0"
          >
            {status.label}
          </Badge>
        )}
      </span>
    ),
    [detail.name, status],
  );

  async function run(work: () => Promise<void>): Promise<boolean> {
    setIsBusy(true);
    setActionError(null);
    try {
      await work();
      return true;
    } catch (err) {
      setActionError(classifyApiError(err, copy.actionFailed).message);
      return false;
    } finally {
      setIsBusy(false);
      setRetryingId(null);
    }
  }

  const retry = (deviceIds: string[]) =>
    run(async () => {
      await retryPublicationTargets(id, deviceIds);
      progress.refresh();
    });
  const retryAll = () => retry(rows.filter((row) => row.code === "error").map((row) => row.target.device_id));
  const retryOne = (deviceId: string) => {
    setRetryingId(deviceId);
    return retry([deviceId]);
  };
  // A fresh snapshot and a fresh job, so every recorded revision and the whole delivery list are new: re-read at once.
  const republish = () =>
    run(async () => {
      await republishPublication(id);
      progress.refresh();
    });
  const end = () =>
    run(async () => {
      await cancelPublication(id);
      progress.refresh();
    });
  const remove = () =>
    run(async () => {
      await deletePublication(id);
      router.push(PROGRAM_HREF);
    });
  const duplicate = () =>
    run(async () => {
      const copyOf = await duplicatePublication(id);
      const dropped = droppedGroupsMessage(copyOf.dropped_groups, trFor(locale));
      if (dropped) toast.warning(dropped);
      router.push(`${PROGRAM_HREF}/create?id=${copyOf.publication_id}`);
    });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        titleInTopbar
        title={title}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={back.href}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          {copy.backTo(back.page)}
        </Link>
        <ProgramDetailActions
          kind={kind}
          editHref={editHref}
          previewHref={previewHref}
          locale={locale}
          isBusy={isBusy}
          onDuplicate={duplicate}
          onEnd={end}
          onDelete={remove}
        />
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-lg bg-error-muted px-4 py-3 text-sm text-error"
        >
          {actionError}
        </p>
      )}

      <DriftCard
        detail={detail}
        drift={kind === "active" ? drift : []}
        locale={locale}
        isBusy={isBusy}
        onRepublish={republish}
        onEdit={() => router.push(editHref)}
      />

      {/* A draft has never been activated: there are no publish jobs to report on and nothing to poll for. */}
      {kind !== "draft" && (
        <DeliveryHeadline
          headline={headline}
          bar={isEnded ? null : progress.bar}
          checkedAt={progress.checkedAt}
          isStale={progress.isStale}
          now={now}
          locale={locale}
          isBusy={isBusy}
          onRetry={retryAll}
          onDuplicate={duplicate}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        {kind === "draft" ? (
          <Card className="p-5">
            <h2 className="text-xl font-extrabold tracking-tight text-foreground">{copy.draftTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{copy.draftDetail}</p>
          </Card>
        ) : (
          <DeliveryScreens
            rows={rows}
            known={known}
            proof={progress.proof}
            ctx={ctx}
            tz={tz}
            locale={locale}
            now={now}
            retryingId={retryingId}
            onRetry={retryOne}
          />
        )}
        <DetailSummaryRail
          detail={detail}
          summary={summary}
          tz={tz}
          locale={locale}
        />
      </div>
    </div>
  );
}
