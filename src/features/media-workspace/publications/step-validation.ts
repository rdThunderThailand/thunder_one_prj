import type { DraftFields } from "./store/usePublicationDraftStore";
// Explicit .ts extension so next-transition.check.mts can load this module
// under Node's ESM resolver, which does no extension guessing.
import { validateDraftNow } from "./schedule-preset.ts";
import { thai, type Tr } from "./delivery-copy.ts";
import { PUBLICATION_LIMITS } from "../../../config/limits.ts";
import { publicationTypes } from "./mock-data.ts";

// The five ver02 Create steps (ADR 0072 §2). 4 (Review) and 5 (Publish) carry no
// gate of their own — everything they show has already been validated by step 3.
export type WizardStepId = 1 | 2 | 3 | 4 | 5;

export interface StepValidationResult {
  valid: boolean;
  errors: string[];
}

export type BasicInfoFieldId = "name" | "publicationType" | "description";

export type BasicInfoErrors = Partial<Record<BasicInfoFieldId, string>>;

export function validateBasicInfo(basicInfo: DraftFields["basicInfo"], tr: Tr = thai): BasicInfoErrors {
  const errors: BasicInfoErrors = {};

  // Program name: required, and must not exceed the limit
  if (!basicInfo.name.trim()) {
    errors.name = tr("กรุณากรอกชื่อ Program", "Enter a Program name");
  } else if (basicInfo.name.length > PUBLICATION_LIMITS.nameMaxLength) {
    errors.name = tr(
      `ชื่อ Program ยาวเกิน ${PUBLICATION_LIMITS.nameMaxLength} ตัวอักษร`,
      `The Program name is longer than ${PUBLICATION_LIMITS.nameMaxLength} characters`,
    );
  }

  // Publication type must be one of the known types
  if (!publicationTypes.some((t) => t.id === basicInfo.publicationType)) {
    errors.publicationType = tr("กรุณาเลือกประเภทคอนเทนต์", "Choose a content type");
  }

  // Description over-limit (unchanged from today)
  if (basicInfo.description.length > PUBLICATION_LIMITS.descriptionMaxLength) {
    errors.description = tr(
      `คำอธิบายยาวเกิน ${PUBLICATION_LIMITS.descriptionMaxLength} ตัวอักษร`,
      `The description is longer than ${PUBLICATION_LIMITS.descriptionMaxLength} characters`,
    );
  }

  return errors;
}

function validateContentSelection(state: DraftFields, tr: Tr): string[] {
  const errors: string[] = [];
  if (state.basicInfo.publicationType === "composition") {
    // Contract word is "composition"; the operator-facing error still says "Layout" (ADR 0052 §1).
    if (!state.compositionId) errors.push(tr("กรุณาเลือก Layout", "Choose a Layout"));
  } else if (state.basicInfo.publicationType === "playlist") {
    if (!state.playlistId) errors.push(tr("กรุณาเลือก Playlist", "Choose a Playlist"));
  } else if (state.assetItems.length === 0) {
    errors.push(tr("กรุณาเลือกสื่ออย่างน้อย 1 รายการ", "Choose at least 1 item"));
  }
  return errors;
}

export function validateStep(step: WizardStepId, state: DraftFields, tr: Tr = thai): StepValidationResult {
  const errors: string[] = [];

  if (step === 1) {
    errors.push(...validateContentSelection(state, tr));
  } else if (step === 2) {
    errors.push(...Object.values(validateBasicInfo(state.basicInfo, tr)));
  } else if (step === 3) {
    // A Channel picked directly and one reached through a Channel Group are independent
    // intents (ADR 0074 §6) — either alone is a complete target selection.
    if (state.channelIds.length === 0 && state.groupIds.length === 0) {
      errors.push(tr("กรุณาเลือกช่องทางอย่างน้อย 1 ช่องทาง", "Choose at least 1 Channel"));
    }
    errors.push(...Object.values(validateDraftNow(state.schedule, false, tr)));
  }
  // steps 4 and 5: no gate.

  return {
    valid: errors.length === 0,
    errors,
  };
}
