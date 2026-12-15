"use client";

// Single source of truth for the whole Create Publication wizard, persisted
// to localStorage so a reload (or leaving and coming back) resumes exactly
// where the user left off. Every step component reads/writes this store
// directly instead of receiving props from the page — that's what lets each
// step just render off the live store value instead of needing a one-time
// "initialState" prop plus a remount trick to pick up a restored draft.
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { randomUuid } from "@/lib/random-uuid";
import { defaultScheduleDraft, type ScheduleDraft } from "../schedule-preset";
import type { DraftAssetItem } from "../types";
import { priorities } from "../mock-data";
import type { BasicInfoState } from "../components/BasicInfoForm";
import type { ResumedDraft } from "../detail-mapping";
import type { ProblemTarget } from "../problem-targets";
import { seedContent, type PublicationSeed, type ReadySeed } from "../seed-resolver";

const defaultBasicInfo: BasicInfoState = {
  publicationType: "image",
  name: "",
  description: "",
  priorityId: priorities[1].id,
  tags: [],
};

export interface DraftFields {
  publicationId: string | null;
  /** Minted once per draft, sent on the first (create) POST so a same-tab
   * double submit or a retried request resolves to one row instead of two
   * (docs/adr/0007 media). Must be minted here, at draft construction — never
   * lazily inside the save path, where two concurrent saves could each read
   * a null key and mint their own. */
  idempotencyKey: string;
  step: number;
  /** Furthest step the operator has advanced to via `goNext`. Lets the stepper
   * keep an already-validated step clickable after they jump back to an earlier
   * one. Persisted, so a reload on step 4 still shows 1–3 as reachable. */
  furthestStep: number;
  basicInfo: BasicInfoState;
  assetItems: DraftAssetItem[];
  playlistId: string | null;
  /** Set only for publication_type = 'composition' (ADR 0049 §5). */
  compositionId: string | null;
  channelIds: string[];
  groupIds: string[];
  groupNamesById: Record<string, string>;
  schedule: ScheduleDraft;
  /** Sound of a YouTube live Program; the other types ignore it. */
  isMuted: boolean;
}

function getDefaultDraft(): DraftFields {
  return {
    publicationId: null,
    idempotencyKey: randomUuid(),
    step: 1,
    furthestStep: 1,
    basicInfo: defaultBasicInfo,
    assetItems: [],
    playlistId: null,
    compositionId: null,
    channelIds: [],
    groupIds: [],
    groupNamesById: {},
    schedule: defaultScheduleDraft(),
    isMuted: true,
  };
}

function serializeDraftFields(draft: Pick<DraftFields, "basicInfo" | "assetItems" | "playlistId" | "compositionId" | "channelIds" | "groupIds" | "groupNamesById" | "schedule" | "isMuted">): string {
  // Only `false` is written: a draft stored before `isMuted` existed must not read as edited.
  return JSON.stringify({ basicInfo: draft.basicInfo, assetItems: draft.assetItems, playlistId: draft.playlistId, compositionId: draft.compositionId, channelIds: draft.channelIds, groupIds: draft.groupIds, groupNamesById: draft.groupNamesById, schedule: draft.schedule, ...(draft.isMuted ? {} : { isMuted: false }) });
}

interface PublicationDraftStore extends DraftFields {
  /** Last name the wizard filled in itself (ADR 0078 §10). The name is still "auto" while it is empty or
   * equals this, so a name the operator typed is never overwritten. */
  lastAutoName: string;
  savedSnapshot: string;
  /** Optimistic-lock counter from the last successful save (docs/adr/0003).
   * `null` until the first save/load — omitting `expected_revision` on that
   * first write is what `media_publication_upsert` treats as "no check". */
  revision: number | null;
  /** ADR 0122 rule 17: Channel targets Publish would refuse, from the server's detail. Not a draft field —
   * the operator cannot edit it, so it never enters the dirty check. */
  problemTargets: ProblemTarget[];
  markSaved: (draft?: DraftFields) => void;
  setRevision: (revision: number | null) => void;
  setProblemTargets: (targets: ProblemTarget[]) => void;
  /** Replaces the draft with a Publication the caller already fetched, as saved. Leaves `step` to the caller. */
  openDraft: (opened: ResumedDraft) => void;
  /** Replaces the draft with an editor seed and lands on step 2 (ADR 0086). */
  applySeed: (seed: PublicationSeed, ready: ReadySeed) => void;
  setPublicationId: (id: string | null) => void;
  setPlaylistId: (id: string | null) => void;
  setCompositionId: (id: string | null) => void;
  /** Re-mints the create-request key. Used when a stale draft id is being
   * abandoned for a fresh create POST — reusing the old key would resolve
   * back to the dead row instead of creating a new one. */
  resetIdempotencyKey: () => void;
  setStep: (step: number) => void;
  goNext: (maxStep: number) => void;
  goBack: () => void;
  setBasicInfo: (basicInfo: BasicInfoState) => void;
  applyAutoName: (name: string) => void;
  setAssetItems: (assetItems: DraftAssetItem[]) => void;
  /** Playlist mode: add if absent, remove if present. Images enter at 10s, videos at null. */
  toggleAssetItem: (asset: { id: string; durationSeconds: number | null }) => void;
  /** Only meaningful for images; ignored when the id isn't selected. */
  setAssetDuration: (mediaAssetId: string, seconds: number | null) => void;
  /** Per-item transition into the next item. Ignored when the id isn't selected. */
  setAssetTransition: (mediaAssetId: string, transition: "cut" | "fade") => void;
  /** Moves one item by ±1. Out-of-range moves are a no-op. */
  moveAssetItem: (mediaAssetId: string, direction: -1 | 1) => void;
  setChannelIds: (channelIds: string[]) => void;
  setGroupIds: (groupIds: string[]) => void;
  setGroupNamesById: (groupNamesById: Record<string, string>) => void;
  toggleChannelId: (id: string) => void;
  setSchedule: (schedule: ScheduleDraft) => void;
  setIsMuted: (isMuted: boolean) => void;
  /** Resets in-memory state and wipes the persisted draft — used by Cancel. */
  cancelDraft: () => void;
}

function emptyDraftState() {
  return {
    ...getDefaultDraft(),
    lastAutoName: "",
    savedSnapshot: serializeDraftFields(getDefaultDraft()),
    revision: null,
    problemTargets: [],
  };
}

const DRAFT_KEY = "thunderone.publications.create-draft.v14";

export const usePublicationDraftStore = create<PublicationDraftStore>()(
  persist(
    (set, get) => ({
      ...emptyDraftState(),
      // #228: snapshot the request, not edits made while it was in flight.
      markSaved: (draft) => set((s) => ({ savedSnapshot: serializeDraftFields(draft ?? s) })),
      setRevision: (revision) => set({ revision }),
      setProblemTargets: (problemTargets) => set({ problemTargets }),
      openDraft: (opened) => set({
        basicInfo: opened.basicInfo,
        assetItems: opened.assetItems,
        playlistId: opened.playlistId,
        compositionId: opened.compositionId,
        channelIds: opened.channelIds,
        groupIds: opened.groupIds,
        groupNamesById: opened.groupNamesById,
        schedule: opened.schedule,
        isMuted: opened.isMuted,
        publicationId: opened.publicationId,
        revision: opened.revision,
        problemTargets: opened.problemTargets,
        savedSnapshot: serializeDraftFields(opened),
      }),
      // No clearStorage(): persist writes the whole new state on set().
      applySeed: (seed, ready) => {
        const { publicationType, ...content } = seedContent(seed, ready);
        set({
          ...getDefaultDraft(),
          lastAutoName: "",
          savedSnapshot: serializeDraftFields(getDefaultDraft()),
          revision: null,
          problemTargets: [],
          basicInfo: { ...defaultBasicInfo, publicationType },
          ...content,
          step: 2,
        });
      },
      setPublicationId: (publicationId) => set({ publicationId }),
      setPlaylistId: (playlistId) => set({ playlistId }),
      setCompositionId: (compositionId) => set({ compositionId }),
      resetIdempotencyKey: () => set({ idempotencyKey: randomUuid() }),
      setStep: (step) => set({ step }),
      goNext: (maxStep) => set((s) => {
        const step = Math.min(s.step + 1, maxStep);
        return { step, furthestStep: Math.max(s.furthestStep, step) };
      }),
      goBack: () => set((s) => ({ step: Math.max(s.step - 1, 1) })),
      setBasicInfo: (basicInfo) => set((s) => {
        // ponytail: switching to playlist clears assetItems; switching to image/video clears playlistId
        // and keeps only the items still valid for the new type. The store has no access to the asset list,
        // so it cannot call dropMismatchedItems — clear assetItems entirely on any type change instead,
        // and let the operator re-pick.
        const typeChanged = s.basicInfo.publicationType !== basicInfo.publicationType;
        return {
          basicInfo,
          assetItems: typeChanged ? [] : s.assetItems,
          playlistId: typeChanged ? null : s.playlistId,
          compositionId: typeChanged ? null : s.compositionId,
          isMuted: typeChanged ? true : s.isMuted,
        };
      }),
      applyAutoName: (name) => set((s) => {
        // Decided inside `set`, so a name typed while the content name was still loading is seen.
        const isAuto = s.basicInfo.name === "" || s.basicInfo.name === s.lastAutoName;
        return isAuto ? { basicInfo: { ...s.basicInfo, name }, lastAutoName: name } : s;
      }),
      setAssetItems: (assetItems) => set({ assetItems }),
      toggleAssetItem: ({ id, durationSeconds }) => set((s) => {
        const exists = s.assetItems.some(i => i.media_asset_id === id);
        if (exists) {
          return { assetItems: s.assetItems.filter(i => i.media_asset_id !== id) };
        }
        return {
          assetItems: [
            ...s.assetItems,
            { media_asset_id: id, duration_seconds: durationSeconds, transition: "cut" },
          ],
        };
      }),
      setAssetDuration: (mediaAssetId, seconds) => set((s) => ({
        assetItems: s.assetItems.map(i => i.media_asset_id === mediaAssetId ? { ...i, duration_seconds: seconds } : i)
      })),
      setAssetTransition: (mediaAssetId, transition) => set((s) => ({
        assetItems: s.assetItems.map(i => i.media_asset_id === mediaAssetId ? { ...i, transition } : i)
      })),
      moveAssetItem: (mediaAssetId, direction) => set((s) => {
        const index = s.assetItems.findIndex(i => i.media_asset_id === mediaAssetId);
        if (index === -1) return { assetItems: s.assetItems };
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= s.assetItems.length) return { assetItems: s.assetItems };
        const nextItems = [...s.assetItems];
        const temp = nextItems[index];
        nextItems[index] = nextItems[newIndex];
        nextItems[newIndex] = temp;
        return { assetItems: nextItems };
      }),
      setChannelIds: (channelIds) => set({ channelIds }),
      setGroupIds: (groupIds) => set({ groupIds }),
      setGroupNamesById: (groupNamesById) => set({ groupNamesById }),
      toggleChannelId: (id) => {
        const { channelIds } = get();
        const next = channelIds.includes(id) ? channelIds.filter((c) => c !== id) : [...channelIds, id];
        set({ channelIds: next });
      },
      setSchedule: (schedule) => set({ schedule }),
      setIsMuted: (isMuted) => set({ isMuted }),
      cancelDraft: () => {
        set(emptyDraftState());
        usePublicationDraftStore.persist.clearStorage();
      },
    }),
    {
      // v5 → v6: added `playlistId`. A v5 draft holds `assetItems` for a
      // playlist-type publication and cannot be rehydrated into the new shape,
      // so it is dropped rather than migrated.
      // v7: `channelIds` moved from Media Device ids to Channel ids (ADR 0037). A v6
      // draft rehydrated here would send device ids as channel targets and be
      // rejected with "channel not found".
      // v8: Layout mode adds per-Zone bindings. Older drafts cannot describe
      // which content belongs to which Zone, so they are intentionally dropped.
      // v9: Layout mode (contentMode/layoutId/layoutZoneIds/zoneBindings/zoneClearPending) is
      // replaced by a single compositionId, per ADR 0049 §5 and ADR 0052 — a Publication now
      // picks one Composition exactly as it picks one Playlist, with no per-Zone binding UI in
      // the wizard. A v8 draft's shape has no compositionId and is dropped, not migrated.
      // v10: the ver02 Create re-cut (ADR 0072). `campaignId` and `language` are gone from
      // basicInfo, and `step` now indexes the five ver02 steps, not the old ones — a v9 draft
      // would land the operator on the wrong step with a stale shape, so it is dropped.
      // `furthestStep` (added after v10) is absent from an older v10 draft and shallow-merges
      // to its default of 1 — the stepper just re-unlocks steps as the operator clicks Next,
      // no migration needed.
      // v11: Group target intent is now persisted alongside Channel ids.
      // v12: scheduleForm gained `month_days` (monthly recurrence, Thunder_Core ADR 0012).
      // v13: `lastAutoName` (ADR 0078 §10). A v12 draft has none, so a name the operator typed
      // there would count as auto-filled and be overwritten; it is dropped instead.
      // v14: `scheduleForm` is replaced by `schedule`, a ScheduleDraft shared with the Edit page
      // (ADR 0082). A v13 draft has no `schedule`, so it is dropped rather than migrated.
      // `problemTargets` (added after v14) is absent from an older v14 draft and shallow-merges to its
      // default of [] — the same reasoning as `furthestStep`, so the key is not bumped.
      // `isMuted` (added after v14) is absent from an older v14 draft and defaults to true, same reasoning.
      // A placeholder: useHasHydratedDraft suffixes the owner before the first read.
      name: DRAFT_KEY,
      storage: createJSONStorage(() => localStorage),
      // Nothing stored for this owner starts empty: memory may still hold the previous sign-in's draft.
      merge: (persisted, current) => ({ ...current, ...(persisted ? (persisted as Partial<PublicationDraftStore>) : emptyDraftState()) }),
      // Hydration is triggered manually via useHasHydratedDraft(), not on
      // store creation — required to avoid a hydration mismatch, since the
      // server always renders with defaultDraft (no localStorage there).
      skipHydration: true,
    },
  ),
);

/** Call once near the wizard's root. Triggers rehydration on mount and
 * reports when it's done, so the page can avoid flashing default content
 * before the real draft loads.
 *
 * Starts at `false` unconditionally (never touches `.persist` during
 * render) — on the server, `storage` is unavailable so the middleware never
 * assigns `api.persist` at all, and calling it there would throw.
 *
 * `owner` is "<userId>:<tenantId>". A tenant switch or another sign-in reloads server state only, and a
 * draft carried into another tenant fails every save, so each person keeps one draft per tenant. */
export function useHasHydratedDraft(owner: string) {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    const unsubscribe = usePublicationDraftStore.persist.onFinishHydration(() => setHasHydrated(true));
    usePublicationDraftStore.persist.setOptions({ name: `${DRAFT_KEY}:${owner}` });
    usePublicationDraftStore.persist.rehydrate();
    return unsubscribe;
  }, [owner]);

  return hasHydrated;
}

export function useIsDraftDirty(): boolean {
  return usePublicationDraftStore(isDraftDirty);
}

export function isDraftDirty(state: DraftFields & { savedSnapshot: string }): boolean {
  return serializeDraftFields(state) !== state.savedSnapshot;
}
