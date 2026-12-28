import { Skeleton } from "@/components/ui/Skeleton";
import { treeReference, type ReferenceTreeKind } from "../../domain/registration-reference-tree";
import { useReferenceTree } from "../../hooks/use-reference-tree";
import type { RegistrationOptions } from "../../services/asset-registration-contract";
import type { KeptReferenceTrees } from "../../services/kept-reference-trees";
import type { ReferenceItem } from "../../services/registration-selector-contract";
import { RegistrationReferenceSelect, type ReferenceSelectText } from "./RegistrationReferenceSelect";
import { RegistrationTreeSelect, type TreeSelectCopy, type TreeSelectText } from "./RegistrationTreeSelect";

const COPY: Record<ReferenceTreeKind, TreeSelectCopy> = {
  categories: { one: "category", many: "categories", children: "Subcategories", adminPage: "Categories" },
  locations: { one: "location", many: "locations", children: "Locations inside", adminPage: "Locations" },
  orgUnits: { one: "organizational unit", many: "organizational units", children: "Units inside" },
};

/** Words of a page that is not in English: the tree, and the select shown when the tree cannot be read. */
export interface TreeFieldText { loading: string; hint?: string; tree: TreeSelectText; fallback: ReferenceSelectText }

/** Tree dropdown when the whole list can be read; otherwise the registration options select (one level at a time). */
export function RegistrationTreeField({ kind, name, label, value, selectedLabel, required = true, context, rules, error, onChange, keptTrees, checking, text }: {
  kind: ReferenceTreeKind; name: string; label: string; value: string; selectedLabel: string; required?: boolean;
  context: string; rules: RegistrationOptions["referenceSelectors"]; error?: string; onChange: (item: ReferenceItem) => void;
  keptTrees?: KeptReferenceTrees;
  /** Keeps the loading box while a value from a link or a saved draft is first checked: the step cannot be passed yet. */
  checking?: boolean;
  text?: TreeFieldText;
}) {
  const tree = useReferenceTree(context, kind, keptTrees);
  const hint = text ? text.hint : kind === "orgUnits" ? "Department, division, section or branch" : undefined;
  if (tree === null || checking) {
    return (
      <div role="status" aria-label={text?.loading ?? `Loading ${COPY[kind].many}`} className="space-y-1 motion-reduce:[&_*]:animate-none">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full" />
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    );
  }
  if (tree === "failed") {
    // shortcut: the fallback select always marks itself required; give it a required prop if an optional field needs it.
    return (
      <RegistrationReferenceSelect name={name} label={label} value={value} kind={kind} selectedLabel={selectedLabel}
        context={context} rules={rules} error={error} hint={hint} onChange={onChange} text={text?.fallback} />
    );
  }
  return (
    <RegistrationTreeSelect name={name} label={label} kind={kind} copy={COPY[kind]} tree={tree} value={value} selectedLabel={selectedLabel}
      required={required} error={error} hint={hint} text={text?.tree}
      maxLength={rules.search.maxLength} onChange={(node) => onChange(treeReference(tree, node, kind))} />
  );
}
