import { newRegistrationState, type RegistrationState } from "./registration-draft.ts";
import { registrationInitialConditions } from "./registration-initial-state.ts";
import type { RegistrationOptions } from "../services/asset-registration-contract.ts";
import type { ReferenceItem } from "../services/registration-selector-contract.ts";

/** Saved work always wins; a category or location link supplies defaults only to a fresh draft. */
export function initialRegistrationState(saved: RegistrationState | null, options: RegistrationOptions, category?: ReferenceItem,
  location?: ReferenceItem, identifier?: string) {
  if (saved) return saved;
  const state = newRegistrationState();
  state.draft.tagMode = options.tagGeneration.modes.includes("automatic") ? "automatic" : "manual";
  state.draft.condition = registrationInitialConditions(state.draft, options)[0] ?? "Good";
  if (category) {
    state.draft.categoryId = category.id;
    state.draft.selectedReferences.categories = { ...category };
  }
  if (location) {
    state.draft.locationId = location.id;
    state.draft.selectedReferences.locations = { ...location };
  }
  // Scan Not Found (05 §4.7): a manual-tag tenant typed this tag on its label; otherwise it is the maker's serial.
  if (identifier) {
    if (state.draft.tagMode === "manual") state.draft.assetCode = identifier.slice(0, 100);
    else state.draft.serialNumber = identifier.slice(0, 250);
  }
  return state;
}

export function needsCategoryDraftChoice(prefill: ReferenceItem | undefined, draftCategory: string,
  hasSavedWork: boolean, locked: boolean) {
  return Boolean(prefill && hasSavedWork && prefill.id !== draftCategory && !locked);
}
