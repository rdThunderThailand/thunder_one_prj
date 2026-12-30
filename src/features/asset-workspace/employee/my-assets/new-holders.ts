import { z } from "zod";

// The people a holder can propose, read from Core's member list. That list carries emails, roles and HR fields;
// only what this file names may go to the browser.

export type NewHolder = {
  id: string;
  /** null: the account has no name. */
  name: string | null;
  /** Tells two people with the same name apart. */
  jobTitle: string | null;
};
/** `more`: Core has more matches than it sent. */
export type NewHolders = { people: NewHolder[]; more: boolean };

const PAGE = 20;
export const HOLDER_SEARCH_MAX = 100;
/** Core puts this in place of a missing name. */
const NO_NAME = "Unknown";

/** null: not a search text. Core builds a filter from it, in which these characters have a meaning of their own. */
export function newHoldersQuery(search: unknown): string | null {
  const text = z.string().max(HOLDER_SEARCH_MAX).safeParse(search);
  if (!text.success) return null;
  const words = text.data.replace(/[,()"\\%*]/g, " ").replace(/\s+/g, " ").trim();
  return new URLSearchParams({ ...(words ? { search: words } : {}), status: "active", limit: String(PAGE) }).toString();
}

const membersSchema = z.object({
  count: z.number(),
  data: z.array(z.object({
    // The person; the member's own `id` is another one.
    user_id: z.string().min(1),
    job_title: z.string().nullish(),
    user: z.object({ full_name: z.string().nullish() }),
  })),
});

/** null: an answer of another shape. The caller holds the assets already, so they are left out. */
export function newHoldersFrom(members: unknown, callerId: string): NewHolders | null {
  const parsed = membersSchema.safeParse(members);
  if (!parsed.success) return null;
  const { count, data } = parsed.data;
  return {
    people: data.filter((member) => member.user_id !== callerId).map(({ user_id, job_title, user }) => {
      const name = user.full_name?.trim();
      return { id: user_id, name: name && name !== NO_NAME ? name : null, jobTitle: job_title?.trim() || null };
    }),
    more: count > data.length,
  };
}
