"use client";

import { Suspense, use } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/lovable/button";
import type { OpenRecall } from "../../domain/asset-recall";
import { RETURN_REQUESTED_TONE } from "../../domain/asset-return-request";
import { LIST_FILTER_KEYS, type AssetsListUrlState } from "../../hooks/use-assets-list-url";
import type { WaitingReturnsData } from "../../services/assets-list-seed";
import { TH_RECALL } from "./recall-dialogs-th";
import { TH_RETURN } from "./return-dialogs-th";

const FILTERS = [
  { key: "return_requested", count: "toReceive", label: TH_RETURN.waiting },
  { key: "return_recalled", count: "toAnswer", label: TH_RETURN.waitingHolder },
] as const;
const number = new Intl.NumberFormat("en-GB");
// The counts are for every asset, so a press clears the other filters and the list has as many.
const NO_FILTERS = Object.fromEntries([...LIST_FILTER_KEYS, "include_child_categories"].map((key) => [key, undefined]));

type OnAnswer = (batchId: string, trigger: HTMLElement) => void;

function Count({ value }: { value: number }) {
  return (
    <Badge color={RETURN_REQUESTED_TONE} variant="pill" className="font-semibold">
      {number.format(value)}
    </Badge>
  );
}

/** Assets page: open return requests as filters, and the Asset Admin's own recall to answer. Nothing while none waits. */
export function WaitingReturns(props: { waiting: Promise<WaitingReturnsData>; url: AssetsListUrlState; onAnswer: OnAnswer }) {
  return (
    <Suspense fallback={null}>
      <Buttons {...props} />
    </Suspense>
  );
}

function Buttons({ waiting, url, onAnswer }: Parameters<typeof WaitingReturns>[0]) {
  const data = use(waiting);
  // One at a time: the next one shows after the answer.
  const [recall] = data.recalls;
  return (
    <>
      {FILTERS.map(({ key, count, label }) => {
        const pressed = url.get(key) === "true";
        return data[count] > 0 && (
          <Button
            key={key}
            variant="outline"
            size="sm"
            aria-pressed={pressed}
            className="aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary max-sm:h-10"
            onClick={() => url.set(pressed ? { [key]: undefined } : { ...NO_FILTERS, [key]: "true" })}
          >
            {label}
            <Count value={data[count]} />
          </Button>
        );
      })}
      {recall && (
        <Button
          variant="outline"
          size="sm"
          className="max-sm:h-10"
          onClick={(event) => onAnswer(recall.batchId, event.currentTarget)}
        >
          {TH_RECALL.open.answer}
          <Count value={recall.count} />
        </Button>
      )}
    </>
  );
}

/** My Assets: the recall that waits longest for the holder's answer; the next one follows after it. */
export function RecallToAnswer({ recalls, disabled, onAnswer }: { recalls: OpenRecall[]; disabled: boolean; onAnswer: OnAnswer }) {
  const [recall, ...later] = recalls;
  if (!recall) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled}
      className="max-w-full max-sm:h-auto max-sm:min-h-10 max-sm:shrink max-sm:py-1.5 max-sm:text-left max-sm:whitespace-normal"
      onClick={(event) => onAnswer(recall.batchId, event.currentTarget)}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-warning" />
      <span>
        {TH_RECALL.open.asked(recall.count)}
        {later.length > 0 && ` (${TH_RECALL.open.later(later.length)})`}
        {" · "}
        <span className="text-primary">{TH_RECALL.open.check}</span>
      </span>
    </Button>
  );
}
