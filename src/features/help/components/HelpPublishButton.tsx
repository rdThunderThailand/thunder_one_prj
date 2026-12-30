"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { publishHelpGuide } from "../actions";

/** Publish one Guide, after a confirmation. Render it only when `canPublish` says so. */
export function HelpPublishButton({ slug, name, languages }: { slug: string; name: string; languages: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: boolean) {
    if (pending) return;
    setOpen(next);
    setError(null);
  }

  function publish() {
    setError(null);
    startTransition(async () => {
      const result = await publishHelpGuide(slug).catch(() => ({ error: "Could not publish the guide. Try again." }));
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        size="sm"
        onClick={() => change(true)}
        aria-label={`Publish ${name}`}
      >
        Publish
      </Button>
      <Dialog
        open={open}
        onOpenChange={change}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish this guide?</DialogTitle>
            <DialogDescription>
              {name}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 text-sm">
            <p>
              {languages.length > 0 ? `Languages to publish: ${languages.join(", ")}.` : "Its published languages become visible."}
            </p>
            <p>
              Readers of Help can then see it. This page cannot unpublish it, and a later change to the text counts as a new revision.
            </p>
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-xs"
              >
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => change(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              onClick={publish}
              disabled={pending}
            >
              {pending ? "Publishing…" : "Publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
