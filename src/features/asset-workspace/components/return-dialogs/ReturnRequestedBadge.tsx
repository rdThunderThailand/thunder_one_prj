import { Badge } from "@/components/ui/Badge";
import { RETURN_REQUESTED_TONE, type ReturnState } from "../../domain/asset-return-request";
import { TH_RETURN } from "./return-dialogs-th";

/** Beside the asset ID: who the return waits for. The status itself stays Assigned. */
export function ReturnRequestedBadge({ state }: { state: ReturnState }) {
  return (
    <Badge color={RETURN_REQUESTED_TONE} variant="pill" className="min-h-5.5 max-w-full shrink-0 font-semibold whitespace-nowrap max-sm:whitespace-normal">
      {state === "awaiting_holder" ? TH_RETURN.waitingHolder : TH_RETURN.waiting}
    </Badge>
  );
}
