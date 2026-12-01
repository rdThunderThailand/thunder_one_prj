"use client";

// Scanning inside one task (PO 05 §4.5: verification supports QR / barcode scan). The camera is the Scan Asset one;
// what a code opens is decided by MyTaskView. A code outside the task never says whether the asset exists (AC-032).
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, ScanIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { ScanAssetCamera } from "../../components/scan-asset/ScanAssetCamera";
import type { SessionAsset } from "../../domain/inventory";
import { INVENTORY_RESULT_TONE } from "../../domain/status-tone";

export function MyTaskCamera({ onScanned, onClose }: { onScanned: (code: string) => void; onClose: () => void }) {
  return (
    // Same width as the Scan Asset dialog, so the frame stays readable and the list stays in view.
    <Card className="w-full max-w-md space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Scan an asset label</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={onClose}
        >
          Close camera
        </Button>
      </div>
      <ScanAssetCamera onDecoded={onScanned} />
    </Card>
  );
}

export function ScanButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
    >
      <ScanIcon className="size-4" />
      Scan with camera
    </Button>
  );
}

/** A scan of an asset that already has a result: changing it is a choice, so a repeat scan never reopens Verify. */
export function AlreadyChecked({ row, onChange, onDismiss }: {
  row: SessionAsset;
  onChange: () => void;
  onDismiss: () => void;
}) {
  return (
    <Card
      role="status"
      className="flex flex-wrap items-start gap-3 p-4"
    >
      <CheckCircleIcon
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-success"
      />
      <div className="min-w-48 flex-1 space-y-1">
        <p className="text-sm font-medium text-foreground">Already checked</p>
        <p className="flex flex-wrap items-center gap-2 text-sm wrap-anywhere text-muted-foreground">
          {row.name} ({row.assetTag})
          {row.result && (
            <Badge
              variant="pill"
              color={INVENTORY_RESULT_TONE[row.result]}
            >
              {row.result}
            </Badge>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onDismiss}
        >
          Dismiss
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onChange}
        >
          Change result
        </Button>
      </div>
    </Card>
  );
}

/**
 * `partial`: the QR names an asset that is not on this page of a longer list, so the tag must be searched instead.
 * `label`: the code is an asset label link; the person reads the Asset Tag printed on the label instead.
 */
export function NotInTask({ code, partial, label, onReport, onDismiss }: {
  code: string;
  partial: boolean;
  label: boolean;
  onReport: () => void;
  onDismiss: () => void;
}) {
  return (
    <Card
      role="status"
      className="flex flex-wrap items-start gap-3 p-4"
    >
      <WarningTriangleIcon
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-warning"
      />
      <div className="min-w-48 flex-1 space-y-1">
        <p className="text-sm font-medium text-foreground">{partial ? "Not on this page" : "Not in your task"}</p>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {partial
            ? "Scan the barcode or type the Asset Tag to search all your assets."
            : label
              ? "The asset on this label is not in your task. If the item is here, report it as unexpected with the Asset Tag printed on the label."
              : `"${code}" is not in your task. If the item is here, report it as unexpected.`}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onDismiss}
        >
          Dismiss
        </Button>
        {!partial && (
          <Button
            size="sm"
            onClick={onReport}
          >
            Report Unexpected
          </Button>
        )}
      </div>
    </Card>
  );
}
