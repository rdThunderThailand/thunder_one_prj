import Link from "next/link";
import { FolderX } from "lucide-react";
import { Button } from "@/components/ui/lovable/button";
import { CategoryState, stateButton } from "./CategoryState";
import { TH_DETAIL } from "./category-th";

/** A wrong or removed category, or one of another organization. */
export function CategoryNotFound({ listHref }: { listHref: string }) {
  return (
    <CategoryState
      icon={FolderX}
      iconClassName="size-14 text-muted-foreground"
      label={TH_DETAIL.missingLabel}
      heading="h1"
      title={TH_DETAIL.missingTitle}
      body={TH_DETAIL.missingHint}
      action={
        <Button
          asChild
          variant="primary"
          className={stateButton}
        >
          <Link href={listHref}>{TH_DETAIL.back}</Link>
        </Button>
      }
    />
  );
}
