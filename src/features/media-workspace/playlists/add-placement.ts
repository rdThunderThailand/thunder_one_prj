/** Add Item's Advanced choice: the 1-based spot the picked media take, and how many times each is added. */
export type AddPlacement = { position: number; quantity: number };

/** The same choice as typed — either field may still be empty or out of range. */
export type AddPlacementDraft = { position: string; quantity: string };

/** A typo guard, not a Core limit: 1000 instead of 10 would fill the Playlist in one click. */
export const MAX_ADD_QUANTITY = 100;

/** The typed whole number when it is between 1 and `max`, else null. */
export function parseCount(text: string, max: number): number | null {
  const value = /^\d+$/.test(text) ? Number(text) : 0;
  return value >= 1 && value <= max ? value : null;
}

/** Null while either field is invalid. `itemCount + 1` is the end of the Playlist. */
export function parsePlacement(draft: AddPlacementDraft, itemCount: number): AddPlacement | null {
  const position = parseCount(draft.position, itemCount + 1);
  const quantity = parseCount(draft.quantity, MAX_ADD_QUANTITY);
  return position !== null && quantity !== null ? { position, quantity } : null;
}
