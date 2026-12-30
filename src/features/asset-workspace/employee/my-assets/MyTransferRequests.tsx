import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import { TransferWaitingBadge } from "../../components/transfer-dialogs/TransferWaitingBadge";
import { TH_TRANSFER, UNNAMED_HOLDER } from "../../components/transfer-dialogs/transfer-dialogs-th";
import type { TransferRequestDetail } from "../../domain/asset-transfer-request";
import { requestLine, TH_MY_TRANSFER } from "./my-transfers-th";

const text = TH_MY_TRANSFER.card;

/** The caller's waiting transfer requests. No request: no card. */
export function MyTransferRequests({ requests, pending, onCancel, onRetry }: {
  /** null: the read failed, which must not look like "no requests". */
  requests: TransferRequestDetail[] | null;
  /** The page is being read again, so what is shown may be closed already. */
  pending: boolean;
  onCancel: (request: TransferRequestDetail, trigger: HTMLElement) => void;
  onRetry: () => void;
}) {
  if (!requests) {
    return (
      <div role="alert" className="flex max-w-140 flex-wrap items-center gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
        <p className="min-w-0 flex-1">{text.failed}</p>
        <Button size="sm" variant="outline" disabled={pending} className="max-sm:h-10" onClick={onRetry}>{TH_TRANSFER.retry}</Button>
      </div>
    );
  }
  if (!requests.length) return null;
  return (
    <Card aria-busy={pending} className="w-full max-w-140 space-y-2.5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm leading-6 font-semibold">{text.title}</h2>
        <TransferWaitingBadge />
      </div>
      {/* Several requests scroll here, so the table keeps its room. */}
      <ul
        tabIndex={requests.length > 1 ? 0 : undefined}
        aria-label={text.title}
        className="max-h-45 space-y-2 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-ring"
      >
        {requests.map((request) => {
          const heading = text.heading(request.assets.length, request.to.name || UNNAMED_HOLDER);
          return (
            <li key={request.batchId} className="space-y-1.5 rounded-md bg-accent px-3 py-2.5">
              <h3 className="text-xs leading-5 font-semibold wrap-anywhere">{heading}</h3>
              <p className="text-2xs leading-4.5 text-muted-foreground wrap-anywhere">{requestLine(request)}</p>
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                aria-label={text.cancelOf(heading)}
                className="bg-card max-sm:h-10"
                onClick={(event) => onCancel(request, event.currentTarget)}
              >
                {text.cancel}
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
