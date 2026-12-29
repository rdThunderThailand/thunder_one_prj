import { Badge } from "@/components/ui/Badge";
import { RETURN_REQUESTED_TONE } from "../../domain/asset-return-request";
import { TH_RETURN } from "./return-dialogs-th";

/** Beside the asset ID: the holder asked to return it. The status itself stays Assigned. */
export function ReturnRequestedBadge() {
  return (
    <Badge color={RETURN_REQUESTED_TONE} variant="pill" className="h-5.5 shrink-0 font-semibold whitespace-nowrap">
      {TH_RETURN.waiting}
    </Badge>
  );
}
