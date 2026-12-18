/** Add Item's Advanced choice: the 1-based spot the picked media take, how many times each is added, and the
 *  one Remove on time they all get (ADR 0139). */
export type AddPlacement = { position: number; quantity: number; removeAt?: string };

/** The same choice as typed — either number may still be empty or out of range. */
export type AddPlacementDraft = { position: string; quantity: string; removeAt?: string };

/** A typo guard, not a Core limit: 1000 instead of 10 would fill the Playlist in one click. */
export const MAX_ADD_QUANTITY = 100;

/** The typed whole number when it is between 1 and `max`, else null. */
export function parseCount(text: string, max: number): number | null {
  const value = /^\d+$/.test(text) ? Number(text) : 0;
  return value >= 1 && value <= max ? value : null;
}

/** Null while either number is invalid. `itemCount + 1` is the end of the Playlist. */
export function parsePlacement(draft: AddPlacementDraft, itemCount: number): AddPlacement | null {
  const position = parseCount(draft.position, itemCount + 1);
  const quantity = parseCount(draft.quantity, MAX_ADD_QUANTITY);
  if (position === null || quantity === null) return null;
  return { position, quantity, ...(draft.removeAt ? { removeAt: draft.removeAt } : {}) };
}
