"use client";

import type { AppLocale } from "@/lib/app-locale";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  CheckIcon,
  ClockIcon,
  RetireIcon,
  UploadIcon,
  WarningTriangleIcon,
  XIcon,
  type Icon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { formatAgo } from "../delivery-copy";
import { programBarText, type ProgramBar } from "../delivery-download";
import type { DeliveryHeadline as Headline, StepTone } from "../delivery-headline";
import { TONE_BORDER, TONE_DOT, TONE_SOFT, TONE_TEXT } from "../delivery-tone";
import { detailCopy } from "../detail-copy";

const ICONS: Record<Headline["icon"], Icon> = {
  check: CheckIcon,
  clock: ClockIcon,
  alert: WarningTriangleIcon,
  error: XIcon,
  send: UploadIcon,
  stop: RetireIcon,
};

const STEP_BAR: Record<StepTone, string> = {
  success: TONE_DOT.success,
  warning: TONE_DOT.warning,
  error: TONE_DOT.error,
  "in-progress": TONE_DOT["in-progress"],
  neutral: TONE_DOT.neutral,
  pending: "bg-border",
};

const STEP_TEXT: Record<StepTone, string> = {
  success: TONE_TEXT.success,
  warning: TONE_TEXT.warning,
  error: TONE_TEXT.error,
  "in-progress": TONE_TEXT["in-progress"],
  neutral: TONE_TEXT.neutral,
  pending: "text-muted-foreground",
};

/** The answer first: one sentence about all screens, what to do about it, and the three steps (ADR 0138 decisions 3, 4). */
export function DeliveryHeadline({
  headline,
  bar,
  checkedAt,
  isStale,
  now,
  locale,
  isBusy,
  onRetry,
  onDuplicate,
}: {
  headline: Headline;
  bar: ProgramBar | null;
  checkedAt: Date | null;
  isStale: boolean;
  now: Date;
  locale: AppLocale;
  isBusy: boolean;
  onRetry: () => void;
  onDuplicate: () => void;
}) {
  const copy = detailCopy(locale);
  const Glyph = ICONS[headline.icon];
  const barText = bar && programBarText(bar, locale);
  const ago = checkedAt ? formatAgo(checkedAt.toISOString(), now, locale) : null;

  return (
    <Card className={cn("p-5", TONE_BORDER[headline.tone])}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", TONE_SOFT[headline.tone])}>
            <Glyph className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold tracking-tight text-foreground">{headline.title}</h2>
            {headline.detail && <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">{headline.detail}</p>}
          </div>
        </div>
        {headline.action === "retry" && (
          <Button
            onClick={onRetry}
            disabled={isBusy}
          >
            {isBusy ? copy.retrying : copy.retry}
          </Button>
        )}
        {headline.action === "duplicate" && (
          <Button
            onClick={onDuplicate}
            disabled={isBusy}
          >
            {copy.duplicate}
          </Button>
        )}
      </div>

      {bar && barText && (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm font-semibold text-foreground">{barText.label}</span>
            {barText.note && <span className="text-xs text-muted-foreground">{barText.note}</span>}
          </div>
          <ProgressBar
            value={bar.percent}
            color="in-progress"
            aria-label={barText.label}
          />
        </div>
      )}

      <ol className="mt-5 grid grid-cols-1 gap-3 empty:hidden sm:grid-cols-3">
        {headline.steps.map((step) => (
          <li key={step.label}>
            <span className={cn("block h-0.5 rounded-full", STEP_BAR[step.tone])} />
            <p className="mt-2 text-sm font-semibold text-foreground">{step.label}</p>
            <p className={cn("text-xs", STEP_TEXT[step.tone])}>{step.caption}</p>
          </li>
        ))}
      </ol>

      {(ago || isStale) && (
        <p
          role="status"
          className={cn("mt-4 text-xs", isStale ? "text-warning" : "text-muted-foreground")}
        >
          {isStale ? copy.updateFailed(ago) : copy.checkedAgo(ago ?? "")}
        </p>
      )}
    </Card>
  );
}
