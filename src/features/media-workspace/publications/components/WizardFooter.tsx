"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ArrowLeftIcon, ArrowRightIcon, PaperPlaneIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { MAX_BUILT_STEP } from "../hooks/useWizardNavigation";
import { wizardSteps } from "../mock-data";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";

/** Back, Save draft and Next / Publish, on every step after the first. */
export function WizardFooter({ saving, isSavingStep, savingNext, isStaleDraft, isPublishReady, publishedId, onSaveDraft, onPublish, onNext, children }: {
  saving: boolean;
  isSavingStep: boolean;
  savingNext: boolean;
  isStaleDraft: boolean;
  isPublishReady: boolean;
  publishedId: string | null;
  onSaveDraft: () => void;
  onPublish: () => void;
  onNext: () => void;
  /** The error of the last action. */
  children: ReactNode;
}) {
  const tr = trFor(useAppLocale());
  const step = usePublicationDraftStore((s) => s.step);
  const draftName = usePublicationDraftStore((s) => s.basicInfo.name);
  const goBack = usePublicationDraftStore((s) => s.goBack);
  const isLastStep = step === wizardSteps.length;
  const nextStep = wizardSteps[step] ?? wizardSteps[wizardSteps.length - 1];
  const prevStep = wizardSteps[step - 2];

  return (
    <Card className="mt-auto flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button
          variant="outline"
          className="mr-auto"
          onClick={goBack}
        >
          <ArrowLeftIcon className="h-4 w-4" /> {prevStep && tr(`กลับ: ${prevStep.label}`, `Back: ${prevStep.labelEn}`)}
        </Button>
        <Button
          variant="outline"
          disabled={saving || !draftName.trim()}
          onClick={onSaveDraft}
        >
          {saving ? tr("กำลังบันทึก…", "Saving…") : isStaleDraft ? tr("บันทึกเป็นแบบร่างใหม่", "Save as a new draft") : tr("บันทึกแบบร่าง", "Save draft")}
        </Button>
        {isLastStep ? (
          <Button
            variant="primary"
            onClick={onPublish}
            disabled={saving || !isPublishReady}
          >
            <PaperPlaneIcon className="h-4 w-4" /> {saving ? tr("กำลังเผยแพร่…", "Publishing…") : tr("เผยแพร่", "Publish")}
          </Button>
        ) : (
          <Button variant="primary" onClick={onNext} disabled={savingNext || step >= MAX_BUILT_STEP}>
            {isSavingStep ? (
              tr("กำลังบันทึก…", "Saving…")
            ) : (
              <>
                {tr(`ถัดไป: ${nextStep.label}`, `Next: ${nextStep.labelEn}`)} <ArrowRightIcon className="h-4 w-4" />
              </>
            )}
          </Button>
        )}
      </div>
      {children}
      {publishedId && (
        <p className="text-xs font-medium text-success">
          {tr("เผยแพร่แล้ว", "Published")} (ID: {publishedId})
        </p>
      )}
    </Card>
  );
}
