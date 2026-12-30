import { useRef, useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/lovable/button";
import { treeReference } from "../../domain/registration-reference-tree";
import { useReferenceTree } from "../../hooks/use-reference-tree";
import type { KeptReferenceTrees } from "../../services/kept-reference-trees";
import { referenceLabel } from "../../services/registration-selector-contract";
import { RegistrationTreeSelect } from "../register-asset/RegistrationTreeSelect";
import { TH_TRANSFER, TH_TRANSFER_LOCATION as text } from "./transfer-dialogs-th";

export type TransferLocation = { id: string; name: string };
type FieldProps = {
  /** `tenantId:userId`; the list of locations is open to every member. */
  context: string;
  /** null: the assets stay where they are. */
  value: TransferLocation | null;
  onChange: (value: TransferLocation | null) => void;
  /** Keeps the list while the dialog is open, so coming back to the fields does not read it again. */
  keptTrees?: KeptReferenceTrees;
  /** While the change is being sent. */
  disabled?: boolean;
};

const COPY = { one: "location", many: "locations", children: "Locations inside" };
/** The longest search the reference routes take. */
const SEARCH_MAX = 200;

/** The optional new location. When the list cannot be read, the transfer still works without one. */
export function TransferLocationField(props: FieldProps) {
  const [attempt, setAttempt] = useState(0);
  const { value, onChange, disabled } = props;
  const field = useRef<HTMLFieldSetElement>(null);
  return (
    // The list always opens below its field, so on a phone the field first leaves the bottom edge of the dialog.
    <fieldset
      ref={field}
      disabled={disabled}
      className="min-w-0 space-y-1.5"
      onClickCapture={() => field.current?.scrollIntoView({ block: "center" })}
    >
      <LocationTree key={attempt} {...props} retry={() => setAttempt((count) => count + 1)} />
      {value && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            // This button goes away, so the focus moves to the field first.
            field.current?.querySelector("button")?.focus();
            onChange(null);
          }}
        >
          {text.keep}
        </Button>
      )}
    </fieldset>
  );
}

function LocationTree({ context, value, onChange, keptTrees, retry }: FieldProps & { retry: () => void }) {
  const tree = useReferenceTree(context, "locations", keptTrees);
  if (tree === null) {
    return (
      <div role="status" aria-label={text.loading} className="space-y-1 motion-reduce:[&_*]:animate-none">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (tree === "failed") {
    return (
      <div className="space-y-1">
        <p className="text-xs font-medium">{text.label}</p>
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
          <p className="min-w-0 flex-1">
            {text.failed}
            {value && <span className="block">{text.chosen(value.name)}</span>}
          </p>
          <Button size="sm" variant="outline" onClick={retry}>{TH_TRANSFER.retry}</Button>
        </div>
      </div>
    );
  }
  return (
    <RegistrationTreeSelect
      name="transfer-location"
      label={text.label}
      kind="locations"
      copy={COPY}
      tree={tree}
      value={value?.id ?? ""}
      selectedLabel={value?.name}
      required={false}
      maxLength={SEARCH_MAX}
      text={text.tree}
      onChange={(node) => onChange({ id: node.id, name: referenceLabel(treeReference(tree, node, "locations"), "locations") })}
    />
  );
}
