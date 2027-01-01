"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/** Fetches the page's data again. The rest of the page stays in place while it runs. */
export function RetryButton({ inline = false }: { inline?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
      className={
        inline
          ? "cursor-pointer hover:text-foreground hover:underline disabled:opacity-60"
          : "figma-label h-8 text-[14px]! cursor-pointer rounded-md border border-border bg-card px-3 text-foreground underline hover:bg-muted disabled:opacity-60"
      }
    >
      ลองอีกครั้ง
    </button>
  );
}
