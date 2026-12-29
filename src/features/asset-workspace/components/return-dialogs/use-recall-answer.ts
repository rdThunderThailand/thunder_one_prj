import { useEffect, useRef, useState } from "react";
import type { AssetCondition } from "../../domain/asset-condition";
import type { Recall } from "../../domain/asset-recall";
import { RETURN_NOTE_MAX, returnRequestBody } from "../../domain/asset-return-request";
import { confirmRecallAction, declineRecallAction, readRecallAction, type MyReturnResult } from "../../employee/my-assets/my-returns-actions";
import { MY_UPLOADS } from "../../employee/my-assets/my-returns-uploads";
import type { ReturnAsset } from "./ReturnDialogFrame";
import { TH_RECALL } from "./recall-dialogs-th";
import { returnBlockedText, returnFailureText } from "./return-dialogs-th";
import { useReturnPhotos } from "./use-return-photos";

// The action itself may not be reached; then nobody knows whether it was saved.
const LOST = { ok: false as const, code: "CONNECTION_FAILED", uncertain: true, blocked: [] };
const readRecall = (batchId: string) => readRecallAction(batchId).catch(() => LOST);

/** One recall and its holder's answer. `gone`: answered or cancelled already. */
export function useRecallAnswer(batchId: string, onSaved: (declined: boolean, count: number) => void) {
  const [result, setResult] = useState<MyReturnResult<Recall> | null>(null);
  const [declining, setDeclining] = useState(false);
  const [conditions, setConditions] = useState<Record<string, AssetCondition>>({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState<{ text: string; final: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const photos = useReturnPhotos("", MY_UPLOADS);

  useEffect(() => {
    let live = true;
    void readRecall(batchId).then((next) => { if (live) setResult(next); });
    return () => { live = false; };
  }, [batchId]);

  const recall = result?.ok ? result.data : null;
  const phase: "loading" | "ready" | "gone" | "failed" = !result ? "loading" : result.ok ? "ready" : result.code === "NOT_FOUND" ? "gone" : "failed";
  const assets: ReturnAsset[] = (recall?.assets ?? []).map(({ id, name, assetTag, category }) => ({
    id, name, asset_code: assetTag, category_icon: category?.iconKey ?? null,
    custody: { type: "person", id: recall?.holder?.id ?? "", name: recall?.holder?.name ?? null },
  }));
  const uploads = photos.state(assets.map((asset) => asset.id));

  async function send() {
    if (running.current || !recall) return;
    running.current = true;
    setSending(true);
    setError(null);
    const action = declining ? "decline" : "confirm";
    const saved = await (declining ? declineRecallAction(batchId, reason.trim())
      : confirmRecallAction(batchId, returnRequestBody(assets.map(({ id }) => ({ id, condition: conditions[id] ?? null, photoFileIds: photos.fileIds(id) })))))
      .catch(() => LOST);
    if (saved.ok) onSaved(declining, assets.length);
    else if (saved.code === "NOT_FOUND") setResult(saved);
    else if (saved.code === "STALE") {
      // Conditions and photos are kept by asset, so what was filled in stays for the assets still recalled.
      setResult(await readRecall(batchId));
      setError({ text: TH_RECALL.answer.changed, final: false });
    } else if (saved.blocked.length) setError({ text: returnBlockedText(action, saved.blocked, assets), final: true });
    else setError({ text: returnFailureText(action, saved.code, saved.uncertain), final: saved.uncertain });
    running.current = false;
    setSending(false);
  }

  const ready = declining ? Boolean(reason.trim()) && reason.trim().length <= RETURN_NOTE_MAX : uploads === "ready";
  return {
    phase, recall, assets, photos, uploads, declining, reason, error, sending, conditions, send, setReason,
    canSend: ready && !sending && !error?.final,
    retry: () => { setResult(null); void readRecall(batchId).then(setResult); },
    setCondition: (id: string, condition: AssetCondition) => setConditions((all) => ({ ...all, [id]: condition })),
    /** Going back keeps everything filled in. */
    decline: (next: boolean) => { setError(null); setDeclining(next); },
    /** The page behind the dialog is out of date. */
    outdated: phase === "gone" || Boolean(error),
  };
}
export type RecallAnswer = ReturnType<typeof useRecallAnswer>;
