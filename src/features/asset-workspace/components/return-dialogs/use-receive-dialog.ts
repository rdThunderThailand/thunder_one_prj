import { useEffect, useRef, useState } from "react";
import type { AssetCondition } from "../../domain/asset-condition";
import { needsEvidence, receiveBody, receiveMissing, type ReturnRequestDetail } from "../../domain/asset-return-request";
import { receiveReturns } from "../../services/asset-assignments-write";
import { getAssetDetail } from "../../services/asset-profile-api";
import type { AssetListRow } from "../../services/assets-list-types";
import { returnBlockedText, returnFailureText, TH_RETURN } from "./return-dialogs-th";
import { useReturnPhotos } from "./use-return-photos";

const text = TH_RETURN.receive;
const PHOTO_READS = 3;
type Draft = { ticked: boolean; condition: AssetCondition | null; note: string };
const START: Draft = { ticked: true, condition: null, note: "" };
export type SenderPhotos = ReturnRequestDetail["photos"] | "failed" | undefined;

/** The dialog keeps the rows it was opened with, so a refresh of the list behind it changes nothing here. */
export function useReceiveDialog({ context, rows, onSaved, onClose }: {
  context: string; rows: AssetListRow[]; onSaved: (count: number) => void;
  /** `refresh`: the list behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
}) {
  const [assets] = useState(rows);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState<{ text: string; final: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const photos = useReturnPhotos(context);
  const senderPhotos = useSenderPhotos(context, assets);

  const draft = (id: string) => drafts[id] ?? START;
  const ticked = assets.filter((asset) => draft(asset.id).ticked);
  const received = ticked.map((asset) => ({ ...asset, ...draft(asset.id), photoFileIds: photos.fileIds(asset.id) }));
  // Photos of an asset whose condition changed back are hidden and not sent, so they never hold up the receipt.
  const uploads = photos.state(received.filter((item) => needsEvidence(item.condition)).map((item) => item.id));
  const missing = !ticked.length ? "none"
    : received.some((item) => !item.condition) ? "condition"
      : uploads !== "ready" ? uploads
        : received.map(receiveMissing).find(Boolean) ?? null;

  async function confirm() {
    if (!reviewing || missing || error?.final || running.current) return;
    running.current = true;
    setSending(true);
    setError(null);
    const result = await receiveReturns(context, receiveBody(received), new AbortController().signal);
    running.current = false;
    setSending(false);
    if (result.ok) onSaved(result.count);
    else if (result.blocked.length) setError({ text: returnBlockedText("receive", result.blocked, assets), final: true });
    else setError({ text: returnFailureText("receive", result.code, result.uncertain), final: result.uncertain });
  }

  return {
    assets, ticked, received, reviewing, error, sending, photos, senderPhotos, draft, confirm,
    missing: missing && text.missing[missing],
    change: (id: string, patch: Partial<Draft>) => setDrafts((all) => ({ ...all, [id]: { ...(all[id] ?? START), ...patch } })),
    review: () => { if (!missing) setReviewing(true); },
    back: () => {
      setReviewing(false);
      setError((previous) => (previous?.final ? previous : null));
    },
    close: () => { if (!running.current) onClose(Boolean(error?.final)); },
  };
}
export type ReceiveDialogState = ReturnType<typeof useReceiveDialog>;

/** What the senders attached: only the asset's own detail has it, so it is read for assets with photos, a few at a time. */
function useSenderPhotos(context: string, assets: AssetListRow[]) {
  const [photos, setPhotos] = useState<Record<string, SenderPhotos>>({});
  useEffect(() => {
    const controller = new AbortController();
    const waiting = assets.filter((asset) => asset.return_request?.photoCount).map((asset) => asset.id);
    async function readNext() {
      for (let id = waiting.shift(); id && !controller.signal.aborted; id = waiting.shift()) {
        const result = await getAssetDetail(context, id, controller.signal).catch(() => null);
        if (controller.signal.aborted) return;
        const found = result?.ok ? result.data.returnRequest?.photos : null;
        setPhotos((all) => ({ ...all, [id]: found ?? "failed" }));
      }
    }
    for (let reader = 0; reader < PHOTO_READS; reader += 1) void readNext();
    return () => controller.abort();
  }, [context, assets]);
  return (id: string) => photos[id];
}
