import type { ComponentProps } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/utils";

/** Files on their way to the screens. A screen reports only about every 16 s, so the stripes show that the job still
 *  runs, and the fill glides to each new number. `!` because `.progress-stripes` sits outside Tailwind's layers. */
export function DownloadBar({ className, ...props }: Omit<ComponentProps<typeof ProgressBar>, "color" | "animated">) {
  return (
    <ProgressBar
      color="indigo"
      animated
      className={cn("[&>div]:duration-2000 [&>div]:[animation-direction:reverse]! motion-reduce:[&>div]:transition-none", className)}
      {...props}
    />
  );
}
