import { useRef, useState } from "react";
import { newRegistrationState, type RegistrationDraft, type RegistrationState } from "../domain/registration-draft";
import { firstInvalidRegistrationStep, registrationErrors, type RegistrationErrors } from "../domain/registration-validation";
import { initialRegistrationState } from "../domain/registration-category-prefill";
import type { ReferenceItem } from "../services/registration-selector-contract";
import { readRegistrationDraft, removeRegistrationDraft, saveRegistrationDraft } from "../services/asset-registration-draft-storage";
import type { RegistrationOptions } from "../services/asset-registration-contract";

export function useAssetRegistration(storageKey: string, options: RegistrationOptions, initialCategory?: ReferenceItem,
  initialLocation?: ReferenceItem, initialIdentifier?: string) {
  const [initial] = useState(() => readRegistrationDraft(storageKey));
  const [state, setState] = useState<RegistrationState>(() => initialRegistrationState(initial.state, options, initialCategory, initialLocation,
    initialIdentifier));
  const current = useRef(state);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [storageUnavailable, setStorageUnavailable] = useState(initial.unavailable);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [discardFailed, setDiscardFailed] = useState(false);

  function changeCancelOpen(open: boolean) {
    setCancelOpen(open);
    if (!open) setDiscardFailed(false);
  }

  function commit(next: RegistrationState) {
    setStorageUnavailable(!saveRegistrationDraft(storageKey, next));
    current.current = next;
    setState(next);
  }

  function patch(changes: Partial<RegistrationDraft> | ((draft: RegistrationDraft) => Partial<RegistrationDraft>)) {
    const previous = current.current;
    const update = typeof changes === "function" ? changes(previous.draft) : changes;
    const draft = { ...previous.draft, ...update };
    if (update.custodyType !== undefined) draft.custodyId = "";
    commit({ ...previous, draft });
    setErrors({});
  }

  /** `toReview` (default while editing) returns to Review; false moves to the next step and stays in editing mode. */
  function advance(currentOptions: RegistrationOptions = options, toReview = state.editing): boolean {
    const conditionInvalid = state.step >= 2 && registrationErrors(state.draft, currentOptions, 0).condition;
    let invalid: number | null = null;
    if (conditionInvalid) invalid = 0;
    else if (toReview || state.step === 3) invalid = firstInvalidRegistrationStep(state.draft, currentOptions, true);
    const target = invalid ?? state.step;
    const found = registrationErrors(state.draft, currentOptions, target);
    setErrors(found);
    if (Object.keys(found).length) {
      if (target !== state.step) commit({ ...state, step: target });
      return false;
    }
    const nextStep = toReview ? 4 : Math.min(state.step + 1, 4);
    commit({ ...state, step: nextStep, editing: state.editing && nextStep < 4, reviewed: state.reviewed || nextStep === 4 });
    return true;
  }

  function edit(step: number) {
    if (!Number.isInteger(step) || step < 0 || step >= 4) return;
    if (!state.reviewed && step >= state.step) return;
    // Early edits keep normal Next navigation; "Back to review" is reserved for edits made from Review.
    commit({ ...state, step, editing: state.reviewed });
    setErrors({});
  }

  function back() {
    const step = Math.max(0, state.step - 1);
    commit({ ...state, step, editing: state.reviewed });
    setErrors({});
  }

  function validateForConfirmation(draft: RegistrationDraft, validatedOptions: RegistrationOptions, step: number | null) {
    // Called after the confirmation's awaits, so read the latest state rather than this render's.
    commit({ ...current.current, draft, ...(step === null ? {} : { step, editing: true, reviewed: true }) });
    setErrors(step === null ? {} : registrationErrors(draft, validatedOptions, step));
  }

  function discard(): boolean {
    const removed = removeRegistrationDraft(storageKey);
    setStorageUnavailable(!removed);
    setDiscardFailed(!removed);
    if (!removed) setCancelOpen(true);
    return removed;
  }

  const dirty = JSON.stringify(state.draft) !== JSON.stringify(newRegistrationState().draft);
  return { state, restored: Boolean(initial.state), restoreUnavailable: initial.unavailable, errors, storageUnavailable, cancelOpen, setCancelOpen: changeCancelOpen, discardFailed, dirty, patch, advance, edit, back, discard, validateForConfirmation };
}
