import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/lovable/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/lovable/dialog";
import { XIcon } from "@/components/ui/icons";

/** The window of Add and Edit Category: title, scrolling fields and a footer that stays in view. */
export function CategoryFormDialog({ title, busy, notice, noticeAction, footer, children, onSubmit, onClose, onRestoreFocus }: {
  title: string;
  busy: boolean;
  notice: string | null;
  noticeAction?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
  /** Resolves to true when the form was saved. */
  onSubmit: () => Promise<boolean>;
  onClose: () => void;
  onRestoreFocus: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [failures, setFailures] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!await onSubmit()) setFailures((count) => count + 1);
  }

  // After the render that shows the problem, so the message or field exists and is enabled.
  useEffect(() => {
    if (!failures) return;
    const invalid = body.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
    (message.current ?? invalid)?.focus();
  }, [failures]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[34rem] flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 motion-reduce:animate-none"
        overlayClassName="motion-reduce:animate-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (body.current?.querySelector("input") ?? heading.current)?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <DialogTitle ref={heading} tabIndex={-1} className="text-base leading-snug">
            {title}
          </DialogTitle>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="ปิด" disabled={busy} onClick={onClose}>
            <XIcon aria-hidden="true" className="size-4" />
          </Button>
        </header>
        <form noValidate onSubmit={submit} aria-busy={busy} className="flex min-h-0 flex-col">
          <div ref={body} className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
            {notice && (
              <div className="space-y-2 rounded-control border border-error/30 bg-error-muted p-3 text-sm text-error">
                <p ref={message} role="alert" tabIndex={-1}>{notice}</p>
                {noticeAction}
              </div>
            )}
            {children}
          </div>
          <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-muted/40 px-5 py-3">
            {footer}
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}
