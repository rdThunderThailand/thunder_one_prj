import Link from "next/link";
import { FolderX } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import { TH_DETAIL } from "./category-th";

/** A wrong or removed category, or one of another organization. Larger than the shared state, as designed. */
export function CategoryNotFound({ listHref }: { listHref: string }) {
  return (
    <Card className="flex min-h-80 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
        <FolderX
          aria-hidden="true"
          className="size-6"
        />
      </span>
      <Badge
        color="zinc"
        variant="pill"
        className="px-2.5 py-1 text-xs"
      >
        {TH_DETAIL.missingLabel}
      </Badge>
      <h1 className="text-base font-bold">{TH_DETAIL.missingTitle}</h1>
      <p className="text-sm text-muted-foreground">{TH_DETAIL.missingHint}</p>
      <Button
        asChild
        variant="primary"
        className="h-10 px-4 text-xs"
      >
        <Link href={listHref}>{TH_DETAIL.back}</Link>
      </Button>
    </Card>
  );
}
