import type { Tr } from "@/lib/shell-tr";

/** The link in the Playlist and Layout editors, and the title of the list it opens (ADR 0078 §9). It counts
 *  the Programs that Publish Changes updates; the "in use" tag beside it also counts Drafts (ADR 0120). */
export function publishedInLabel(count: number, tr: Tr = (th) => th): string {
  return tr(`เผยแพร่อยู่ใน ${count} Program`, `Published in ${count} ${count === 1 ? "Program" : "Programs"}`);
}
