import type { PublishCause } from "@/lib/api/api-error";
import { thai, type Tr } from "./delivery-copy.ts";
import { FOCUS_UNKNOWN_LENGTH } from "../playlists/duration.ts";

/**
 * ADR 0114: what a refused publish should offer next. `api-error.ts` knows the cause but not the
 * Program's type or ids, so the page's own context decides whether the fix is a wizard step or a
 * link to the Playlist / Layout / Channels (opened in a new tab, the Draft is kept).
 */
export type PublishFix =
  | { kind: "step"; step: 1 | 2 | 3; label: string }
  | { kind: "link"; href: string; label: string }
  | { kind: "retry"; onRetry: () => void; label: string };

export type PublishFixContext = {
  /** "image" | "video" | "playlist" | "composition" — `publicationType` in the draft store. */
  type: string;
  playlistId: string | null;
  compositionId: string | null;
};

const CHANNELS_HREF = "/media-workspace/channels";

/** Where the Playlist or Layout that holds the content lives; image / video files live in step 2. */
function contentFix(ctx: PublishFixContext, tr: Tr): PublishFix | null {
  if (ctx.type === "composition" && ctx.compositionId) {
    return { kind: "link", href: `/media-workspace/layouts/${ctx.compositionId}`, label: tr("เปิด Layout", "Open Layout") };
  }
  if (ctx.type === "playlist" && ctx.playlistId) {
    return { kind: "link", href: `/media-workspace/playlists/${ctx.playlistId}`, label: tr("เปิด Playlist", "Open Playlist") };
  }
  if (ctx.type === "image" || ctx.type === "video" || ctx.type === "web") return { kind: "step", step: 2, label: tr("ไปขั้นตอนเตรียมเนื้อหา", "Go to Prepare Content") };
  return null;
}

export function publishCauseFix(cause: PublishCause, ctx: PublishFixContext, tr: Tr = thai): PublishFix | null {
  switch (cause) {
    case "schedule-ended":
    case "schedule-invalid":
      return { kind: "step", step: 3, label: tr("แก้กำหนดเวลา", "Fix the schedule") };
    case "targets":
    case "channels-deleted":
      return { kind: "step", step: 3, label: tr("แก้ปลายทาง", "Fix the targets") };
    case "no-content":
      return { kind: "step", step: 1, label: tr("เลือกเนื้อหา", "Choose content") };
    case "layout-not-active":
    case "zones-unbound":
      return ctx.compositionId
        ? { kind: "link", href: `/media-workspace/layouts/${ctx.compositionId}`, label: tr("เปิด Layout", "Open Layout") }
        : null;
    case "nothing-playable":
      return contentFix(ctx, tr);
    case "files": {
      // The editor jumps to a row it flags itself (CU-14ynqxzqht6); with none flagged the link just opens it.
      const fix = contentFix(ctx, tr);
      return fix?.kind === "link" && ctx.type === "playlist" ? { ...fix, href: `${fix.href}?focus=${FOCUS_UNKNOWN_LENGTH}` } : fix;
    }
    case "channels-inactive":
    case "channels-no-web":
    case "no-screens":
      return { kind: "link", href: CHANNELS_HREF, label: tr("เปิดหน้า Channels", "Open Channels") };
    case "signed-out":
      return { kind: "link", href: "/login", label: tr("ล็อกอินใหม่", "Sign in again") };
  }
}

/** The Edit page has cards, not steps: the card a step jump lands on. */
export function publishFixCard(cause: PublishCause, step: 1 | 2 | 3): "content" | "targets" | "schedule" {
  if (step !== 3) return "content";
  return cause === "targets" || cause === "channels-deleted" ? "targets" : "schedule";
}
