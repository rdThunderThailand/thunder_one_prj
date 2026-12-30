import type { ReactNode } from "react";
import { InfoIcon } from "@/components/ui/icons";
import { Textarea } from "@/components/ui/lovable/textarea";
import { TRANSFER_REASON_MAX } from "../../domain/asset-transfer-request";
import { ReturnAssetName, ReturnError, type ReturnAsset } from "../return-dialogs/ReturnDialogFrame";
import { TH_RETURN } from "../return-dialogs/return-dialogs-th";
import type { TransferOutcome } from "./transfer-outcomes";

// Parts that the direct transfer and the request dialog share.

export function TransferAssets({ assets }: { assets: readonly ReturnAsset[] }) {
  return (
    <section aria-label={TH_RETURN.selected(assets.length)} className="rounded-md bg-background px-3 py-2.5">
      <p className="text-xs leading-5 font-semibold">{TH_RETURN.selected(assets.length)}</p>
      {/* A long selection scrolls here, so the fields and the note stay in view. Three assets fit. */}
      <ul
        tabIndex={assets.length > 3 ? 0 : undefined}
        aria-label={TH_RETURN.selected(assets.length)}
        className="mt-1.5 max-h-45 space-y-3 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-ring"
      >
        {assets.map((asset) => (
          <li key={asset.id}>
            <ReturnAssetName asset={asset} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TransferSummary({ title, rows }: { title: string; rows: readonly { label: string; value: ReactNode }[] }) {
  return (
    <section className="space-y-2 px-3.5 py-3 text-xs leading-5">
      <h3 className="font-semibold">{title}</h3>
      <dl className="space-y-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="grid grid-cols-[6rem_1fr] gap-3 sm:grid-cols-[10.625rem_1fr]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function TransferNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2 rounded-md bg-accent px-3 py-2.5 text-xs leading-5">
      <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 wrap-anywhere">{children}</p>
    </div>
  );
}

export function TransferReason({ id, label, value, placeholder, required = false, disabled, onChange }: {
  id: string; label: string; value: string; placeholder?: string; required?: boolean; disabled: boolean; onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs leading-5 font-semibold">
        {label}
        {required && <span aria-hidden="true" className="ml-0.5 text-error">*</span>}
      </label>
      <Textarea
        id={id}
        value={value}
        placeholder={placeholder}
        maxLength={TRANSFER_REASON_MAX}
        rows={3}
        disabled={disabled}
        aria-required={required}
        aria-describedby={`${id}-count`}
        className="resize-none text-xs md:text-xs"
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-count`} className="text-right text-2xs leading-4.5 text-muted-foreground">{value.length}/{TRANSFER_REASON_MAX}</p>
    </div>
  );
}

// The body scrolls, so an error below a long list would be out of sight.
const intoView = (node: HTMLDivElement | null) => node?.scrollIntoView({ block: "nearest" });

export function TransferError({ outcome }: { outcome: TransferOutcome }) {
  return (
    <div ref={intoView}>
      <ReturnError>
        <span className="block">{outcome.text}</span>
        {outcome.lines.map((line) => <span key={line} className="mt-1 block font-medium">{line}</span>)}
      </ReturnError>
    </div>
  );
}
