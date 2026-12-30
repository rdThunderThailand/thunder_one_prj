import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LockIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { cn } from "@/lib/utils";
import { thError } from "../assets-list/assets-th";
import { TH } from "./category-th";

/** Size of the button inside a message. */
export const stateButton = "h-10 px-4 text-xs";

/** A message instead of the content, centred in its card as designed. The parent must be a flex column. */
export function CategoryState({ icon: Icon, iconClassName, label, error, heading: Heading = "h2", title, body, action }: {
  icon?: ComponentType<{ className?: string }>;
  iconClassName?: string;
  label?: string;
  error?: boolean;
  /** "h1" where the page has no other heading. */
  heading?: "h1" | "h2";
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role={error ? "alert" : undefined}
      className="flex min-h-80 shrink-0 grow flex-col items-center justify-center gap-3 p-6 text-center"
    >
      {Icon && (
        <span
          aria-hidden="true"
          className={cn("grid size-13 place-items-center rounded-full bg-muted", iconClassName)}
        >
          <Icon className="size-6" />
        </span>
      )}
      {label && (
        <Badge
          color={error ? "red" : "zinc"}
          variant="pill"
          className={error ? "px-2.5 py-1 font-semibold" : "px-2.5 py-1 text-xs"}
        >
          {label}
        </Badge>
      )}
      <Heading className="text-base font-bold">{title}</Heading>
      {body && <p className="text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}

export function CategoryErrorState({ title, heading, onRetry }: { title: string; heading?: "h1"; onRetry: () => void }) {
  return (
    <CategoryState
      error
      label={TH.errorLabel}
      heading={heading}
      title={title}
      body={TH.errorHint}
      action={
        <Button
          variant="primary"
          className={stateButton}
          onClick={onRetry}
        >
          {TH.retry}
        </Button>
      }
    />
  );
}

/** Signed out (401) or no access (403). */
export function CategoryBlockedState({ status, heading, action }: { status: 401 | 403; heading?: "h1"; action?: ReactNode }) {
  return (
    <CategoryState
      icon={LockIcon}
      heading={heading}
      title={status === 401 ? TH.signInTitle : TH.denied}
      body={thError(status)}
      action={status === 403 ? action : (
        <Button
          asChild
          variant="outline"
          className={stateButton}
        >
          <Link href="/login">{TH.signIn}</Link>
        </Button>
      )}
    />
  );
}
