import type { ReactNode } from "react";
import { FolderIcon, SearchIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { CategoryBlockedState, CategoryErrorState, CategoryState, stateButton } from "./CategoryState";
import { TH } from "./category-th";

export type CategoriesListStateKind = "signedOut" | "denied" | "invalid" | "error" | "empty" | "noMatch";

/** What the list shows when it has no rows to show. */
export function CategoriesListState({ kind, addButton, onRetry, onClear }: {
  kind: CategoriesListStateKind;
  addButton: ReactNode;
  onRetry: () => void;
  onClear: () => void;
}) {
  if (kind === "signedOut") return <CategoryBlockedState status={401} />;
  if (kind === "denied") return <CategoryBlockedState status={403} />;
  if (kind === "error") {
    return (
      <CategoryErrorState
        title={TH.listFailed}
        onRetry={onRetry}
      />
    );
  }
  if (kind === "empty") {
    return (
      <CategoryState
        icon={FolderIcon}
        iconClassName="bg-accent"
        label={TH.emptyLabel}
        title={TH.emptyTitle}
        body={TH.emptyHint}
        action={addButton}
      />
    );
  }
  return (
    <CategoryState
      icon={SearchIcon}
      title={kind === "invalid" ? TH.invalidTitle : TH.noMatchTitle}
      body={kind === "invalid" ? TH.invalidHint : TH.noMatchHint}
      action={
        <Button
          variant="outline"
          className={stateButton}
          onClick={onClear}
        >
          {TH.clear}
        </Button>
      }
    />
  );
}
