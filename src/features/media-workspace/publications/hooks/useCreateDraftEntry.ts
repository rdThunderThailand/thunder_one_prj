"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { fetchComposition } from "../../compositions/services/compositions-api";
import { fetchPlaylist } from "@/features/media-workspace/playlists";
import { useAppLocale } from "@/lib/use-app-locale";
import { classifyApiError, UserFacingError } from "@/lib/api/api-error";
import { trFor } from "../delivery-copy";
import { hasUnfinishedDraft, shouldShowResumePrompt } from "../resume-prompt";
import { resolveSeed, type PublicationSeed, type ReadySeed } from "../seed-resolver";
import { DraftSaveError, draftSavePolicy, type DraftPersistResult } from "../draft-save-policy";
import { assetKind } from "../asset-filter";
import { isDraftDirty, usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { MediaAsset } from "../types";

const CREATE_URL = "/media-workspace/program/create";
type Entry = { seed: PublicationSeed | null; isEditMode: boolean; unfinished: boolean; hasServerDraft: boolean; dropsSchedule: boolean };

export function useCreateDraftEntry(input: {
  hasHydrated: boolean;
  idParam: string | null;
  seed: PublicationSeed | null;
  assets: MediaAsset[];
  assetsLoading: boolean;
  assetsError: string | null;
  loadingChannels: boolean;
  channelsError: string | null;
  revisionConflict: string | null;
  clearRevisionConflict: () => void;
  persistDraft: (forPublish: boolean, options?: { asNew?: boolean }) => Promise<DraftPersistResult>;
  isStaleDraft: boolean;
}) {
  const router = useRouter();
  const tr = trFor(useAppLocale());
  const captured = useRef(false);
  const resolved = useRef(false);
  const saving = useRef(false);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [readySeed, setReadySeed] = useState<ReadySeed | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [hasSeedFailed, setHasSeedFailed] = useState(false);
  const [conflict, setConflict] = useState(false);

  useEffect(() => {
    if (!input.hasHydrated || captured.current) return;
    captured.current = true;
    const state = usePublicationDraftStore.getState();
    const initial: Entry = {
      seed: input.seed,
      isEditMode: Boolean(input.idParam),
      unfinished: hasUnfinishedDraft(state, isDraftDirty(state)),
      hasServerDraft: Boolean(state.publicationId),
      dropsSchedule: Boolean(state.publicationId) && !draftSavePolicy(state, false).isComplete,
    };
    // ADR 0086 §5: capture once; our own URL replacements never start a new visit.
    void Promise.resolve().then(() => {
      if (!initial.isEditMode && !initial.seed && !initial.unfinished && initial.hasServerDraft) state.cancelDraft();
      setEntry(initial);
    });
  }, [input.hasHydrated, input.idParam, input.seed]);

  // #228: only an Asset seed reads the list; Composition/Playlist seeds must not refetch on every list update.
  const isAssetSeed = entry?.seed?.kind === "asset";
  const assets = isAssetSeed ? input.assets : null;
  const assetsError = isAssetSeed ? input.assetsError : null;
  const assetsLoading = isAssetSeed ? input.assetsLoading : false;

  useEffect(() => {
    if (!entry || !entry.seed || resolved.current) return;
    const seed = entry.seed;
    if (entry.isEditMode) {
      resolved.current = true;
      router.replace(`${CREATE_URL}?id=${encodeURIComponent(input.idParam ?? "")}`);
      return;
    }
    if (seed.kind === "asset" && assetsLoading) return;
    let alive = true;
    const loadSeed = async (): Promise<ReadySeed> => {
      if (seed.kind === "composition") {
        const detail = await fetchComposition(seed.id);
        return { name: detail.name, publicationType: "composition" };
      }
      if (seed.kind === "playlist") {
        const detail = await fetchPlaylist(seed.id);
        return { name: detail.name, publicationType: "playlist" };
      }
      const asset = assets?.find((item) => item.id === seed.id);
      if (assetsError || !asset) throw new UserFacingError("ไม่พบ media ที่เลือก");
      return { name: asset.title ?? asset.file?.original_filename ?? asset.id, publicationType: assetKind(asset) };
    };
    void loadSeed().then((ready) => {
      if (!alive || resolved.current) return;
      setReadySeed(ready);
      if (resolveSeed({ seedPresent: true, isEditMode: false, draftHasUnfinishedWork: entry.unfinished, choice: null }) === "apply") {
        resolved.current = true;
        usePublicationDraftStore.getState().applySeed(seed, ready);
        setDismissed(true);
        router.replace(CREATE_URL);
      }
    }).catch(() => {
      if (!alive || resolved.current) return;
      // ADR 0086 §6: the old draft survives even a clean-draft seed failure.
      resolved.current = true;
      setHasSeedFailed(true);
      setDismissed(true);
      router.replace(CREATE_URL);
    });
    return () => { alive = false; };
  }, [entry, assets, assetsError, assetsLoading, input.idParam, router]);

  const continueDraft = () => {
    if (saving.current) return;
    resolved.current = true;
    setDismissed(true);
    if (entry?.seed) router.replace(CREATE_URL);
  };

  // Saving the old draft and discarding its edits leave the prompt the same way.
  const leaveOldDraft = () => {
    resolved.current = true;
    if (entry?.seed && readySeed) usePublicationDraftStore.getState().applySeed(entry.seed, readySeed);
    else usePublicationDraftStore.getState().cancelDraft();
    setDismissed(true);
    if (entry?.seed) router.replace(CREATE_URL);
  };

  // ADR 0086 §9: drops only the local edits; nothing is sent to or deleted from the server.
  const discardChanges = () => {
    if (saving.current || !entry || (entry.seed && !readySeed)) return;
    input.clearRevisionConflict();
    leaveOldDraft();
    toast.success(tr("ทิ้งการแก้ไขที่ยังไม่บันทึกแล้ว", "Unsaved changes discarded"));
  };

  const handleUseContent = async () => {
    if (saving.current || !entry || (entry.seed && !readySeed)) return;
    saving.current = true;
    setBusy(true);
    setPromptError(null);
    try {
      const state = usePublicationDraftStore.getState();
      const savesOldDraft = Boolean(state.publicationId);
      // ADR 0086 §10: a new row only after the first save showed why and relabelled the button.
      const asNew = input.isStaleDraft;
      if (savesOldDraft) {
        if (input.loadingChannels) throw new DraftSaveError(tr("กำลังโหลด Channels กรุณารอสักครู่", "Channels are still loading. Please wait a moment."));
        if (input.channelsError) throw new DraftSaveError(input.channelsError);
        if (!state.basicInfo.name.trim()) throw new DraftSaveError(tr("กรุณากรอกชื่อ Program ก่อนบันทึกร่าง", "Enter a Program name before you save the draft"));
        // ADR 0086 §3: save like a stepper jump, without validateStep. An invalid schedule is
        // dropped rather than blocking: choosing the new content overrides it.
        const saved = await input.persistDraft(false, { asNew });
        if (saved.kind === "skipped") throw new DraftSaveError(tr("กรุณากรอกชื่อ Program ก่อนบันทึกร่าง", "Enter a Program name before you save the draft"));
        state.markSaved(saved.draft);
        if (isDraftDirty(usePublicationDraftStore.getState())) {
          throw new DraftSaveError(tr("มีการแก้ไขระหว่างบันทึก กรุณาลองอีกครั้งหรือทำต่อจาก draft เดิม", "Something changed while saving. Try again or continue the previous draft."));
        }
      }
      leaveOldDraft();
      // ADR 0123 rules 1 and 5: the save this prompt made reports itself.
      if (savesOldDraft) toast.success(asNew ? tr("บันทึกเป็น draft ใหม่แล้ว", "Saved as a new draft") : tr("บันทึก draft เดิมแล้ว", "Previous draft saved"));
    } catch (error) {
      const classified = classifyApiError(error, tr("บันทึก draft เดิมไม่สำเร็จ กรุณาลองอีกครั้ง", "Could not save the previous draft. Please try again."));
      setPromptError(error instanceof DraftSaveError || classified.kind === "conflict"
        ? classified.message : tr("บันทึก draft เดิมไม่สำเร็จ กรุณาลองอีกครั้ง", "Could not save the previous draft. Please try again."));
      setConflict(classified.kind === "conflict");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const seedName = readySeed?.name || (entry?.seed?.kind === "composition" ? tr("Layout ที่เพิ่งเผยแพร่", "the published Layout")
    : entry?.seed?.kind === "playlist" ? tr("Playlist ที่เพิ่งเผยแพร่", "the published Playlist") : tr("สื่อที่เพิ่งเผยแพร่", "the published media"));
  const nextAction = entry?.seed ? tr(`แล้วใช้ ${seedName}`, `and use ${seedName}`) : tr("แล้วเริ่มใหม่", "and start new");
  const saveLabel = input.isStaleDraft ? tr("บันทึกเป็น draft ใหม่", "Save as new") : tr("บันทึก", "Save");
  const hasServerDraft = entry?.hasServerDraft ?? false;
  return {
    isInitializing: !entry || Boolean(!entry.unfinished && entry.seed && !entry.isEditMode && !dismissed),
    seedError: hasSeedFailed
      ? tr("โหลด content ที่ส่งมาจาก editor ไม่สำเร็จ กรุณาลองเลือกใหม่", "Could not load the content sent from the editor. Please choose it again.")
      : null,
    prompt: {
      open: shouldShowResumePrompt({ hadUnfinishedWorkAtHydration: entry?.unfinished ?? false, isEditMode: entry?.isEditMode ?? true, dismissed }),
      // ADR 0086 §9: beside Discard, the primary button must say that it saves.
      label: hasServerDraft ? `${saveLabel} ${nextAction}`
        : entry?.seed ? tr(`ใช้ ${seedName}`, `Use ${seedName}`) : tr("เริ่ม Program ใหม่", "Start a new Program"),
      hasServerDraft,
      dropsSchedule: entry?.dropsSchedule ?? false,
      busy,
      waiting: Boolean(entry?.seed && !readySeed) || Boolean(entry?.hasServerDraft && input.loadingChannels),
      conflict: conflict || Boolean(input.revisionConflict),
      error: promptError || (entry?.hasServerDraft ? input.channelsError : null),
      discardLabel: `${tr("ทิ้ง", "Discard")} ${nextAction}`,
      discardNextStep: entry?.seed ? tr(`จากนั้นจะใช้ ${seedName}`, `Then ${seedName} is used.`) : tr("จากนั้นจะเริ่ม Program ใหม่", "Then a new Program starts."),
      canDiscard: !busy && !(entry?.seed && !readySeed),
      onUse: () => { void handleUseContent(); },
      onContinue: continueDraft,
      onDiscard: discardChanges,
    },
  };
}
