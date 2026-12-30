import { Badge } from "@/components/ui/Badge";
import { RETURN_REQUESTED_TONE } from "../../domain/asset-return-request";
import { TRANSFER_WAITING } from "./transfer-dialogs-th";

/** Beside the asset ID while a transfer request waits. The status itself stays Assigned. */
export function TransferWaitingBadge() {
  return (
    <Badge color={RETURN_REQUESTED_TONE} variant="pill" className="min-h-5.5 max-w-full shrink-0 font-semibold whitespace-nowrap max-sm:whitespace-normal">
      {TRANSFER_WAITING}
    </Badge>
  );
}
