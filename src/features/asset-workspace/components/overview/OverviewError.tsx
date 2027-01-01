"use client";

// Overview error (v4 frame D): the shared ErrorState with Lucide's triangle, no icon in the retry button, and Thai copy.
// Client component: an icon cannot be passed as a prop from the server page to the shared client ErrorState.
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TH } from "./overview-th";

export function OverviewError({ title = TH.widgetErrorTitle, body = TH.widgetErrorBody }: { title?: string; body?: string }) {
  const router = useRouter();
  return (
    <EmptyState
      icon={TriangleAlert}
      title={title}
      detail={body}
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.refresh()}
        >
          {TH.retry}
        </Button>
      }
    />
  );
}
