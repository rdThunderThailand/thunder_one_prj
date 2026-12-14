"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { classifyApiError } from "@/lib/api/api-error";
import { checkYouTubeLive, createYouTubeLive, type YouTubeLiveCheck } from "@/lib/api/media-api";
import { randomUuid } from "@/lib/random-uuid";
import type { ContentFolder } from "@/types/domain";
import { folderPath } from "../../content-library/folder-tree";
import { DEFAULT_DURATION_SECONDS, checkFailureMessage, formatDuration, parseDuration } from "./youtube-live";

type Check =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "ok"; result: YouTubeLiveCheck }
  | { state: "failed"; message: string; retry: boolean };

const CHECK_DELAY_MS = 400;

/** Design "Add YouTube live — dialog states": the link is checked as it is pasted; Add is enabled only once it passes. */
export function AddYouTubeLiveDialog({ open, folders, initialFolderId, onClose, onCreated }: {
  open: boolean;
  folders: ContentFolder[];
  initialFolderId?: string;
  onClose: () => void;
  onCreated: (mediaAssetId: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(formatDuration(DEFAULT_DURATION_SECONDS));
  const [folderId, setFolderId] = useState(initialFolderId ?? "");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const latestCheck = useRef(0);
  // One key per checked link, so a retried Add returns the same Asset instead of a second one.
  const assetKey = useRef("");

  const runCheck = (value: string) => {
    const requestId = ++latestCheck.current;
    if (!value.trim()) {
      setCheck({ state: "idle" });
      return;
    }
    setCheck({ state: "checking" });
    checkYouTubeLive(value.trim())
      .then((result) => {
        if (requestId !== latestCheck.current) return;
        assetKey.current = randomUuid();
        setCheck({ state: "ok", result });
        setName(result.title ?? "");
      })
      .catch((reason) => {
        if (requestId === latestCheck.current) setCheck({ state: "failed", ...checkFailureMessage(reason) });
      });
  };

  const changeUrl = (value: string) => {
    setUrl(value);
    setSaveError(null);
    window.clearTimeout(timer.current);
    // An edited link is unchecked until its own check lands, so Add cannot send it early.
    latestCheck.current++;
    setCheck(value.trim() ? { state: "checking" } : { state: "idle" });
    timer.current = window.setTimeout(() => runCheck(value), CHECK_DELAY_MS);
  };

  const reset = () => {
    window.clearTimeout(timer.current);
    latestCheck.current++;
    setUrl("");
    setCheck({ state: "idle" });
    setName("");
    setDuration(formatDuration(DEFAULT_DURATION_SECONDS));
    setFolderId(initialFolderId ?? "");
    setSaveError(null);
    onClose();
  };
  const close = () => { if (!busy) reset(); };

  const durationSeconds = parseDuration(duration);
  const canAdd = check.state === "ok" && !!name.trim() && durationSeconds !== null && !busy;

  const add = async () => {
    if (check.state !== "ok" || durationSeconds === null) return;
    setBusy(true);
    setSaveError(null);
    try {
      const { media_asset_id } = await createYouTubeLive({
        url: url.trim(),
        title: name.trim(),
        duration_seconds: durationSeconds,
        folder_id: folderId || undefined,
        asset_id: assetKey.current,
      });
      setBusy(false);
      onCreated(media_asset_id);
      reset();
    } catch (reason) {
      setSaveError(classifyApiError(reason, "We couldn't add this YouTube live. Try again.").message);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Add YouTube live</DialogTitle></DialogHeader>
        <TextField
          label="YouTube link"
          autoFocus
          value={url}
          placeholder="https://youtu.be/…"
          onChange={(event) => changeUrl(event.target.value)}
          onBlur={() => { if (check.state === "idle" && url.trim()) runCheck(url); }}
          error={check.state === "failed" ? check.message : undefined}
        />
        {check.state === "idle" && (
          <p className="text-xs text-muted-foreground">Paste a YouTube video or live link (youtu.be/…, youtube.com/live/…, watch?v=…).</p>
        )}
        {check.state === "checking" && (
          <div className="space-y-2" aria-live="polite">
            <Skeleton className="aspect-video w-full rounded-lg" />
            <p className="text-xs text-muted-foreground">Checking link…</p>
          </div>
        )}
        {check.state === "failed" && check.retry && (
          <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => runCheck(url)}>Try again</Button>
        )}
        {check.state === "ok" && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-success">✓ Video link</p>
            <div className="aspect-video overflow-hidden rounded-lg border border-border bg-muted">
              <iframe src={check.result.embed_url} title="YouTube preview" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
            </div>
            {check.result.existing && (
              <p className="rounded-lg bg-warning-muted px-3 py-2 text-xs text-foreground">
                This link is already in your library as &ldquo;{check.result.existing.title}&rdquo;.{" "}
                <Link href={`/media-workspace/assets/${check.result.existing.media_asset_id}`} className="font-semibold text-primary hover:underline">View it</Link>
                {" "}· or add it anyway.
              </p>
            )}
            <div className="space-y-1">
              <TextField label="Name" value={name} maxLength={200} onChange={(event) => setName(event.target.value)} error={name.trim() ? undefined : "Enter a name."} />
              {check.result.title && <p className="text-xs text-muted-foreground">From YouTube. You can change it.</p>}
            </div>
            <div className="space-y-1">
              <TextField label="Default duration" value={duration} onChange={(event) => setDuration(event.target.value)} error={durationSeconds === null ? "Use hh:mm:ss, from 00:00:05 to 24:00:00." : undefined} />
              <p className="text-xs text-muted-foreground">Used when added to a playlist. 5 sec – 24 h.</p>
            </div>
            <label className="block space-y-1 text-sm font-medium">
              <span>Folder</span>
              <select aria-label="Folder" value={folderId} onChange={(event) => setFolderId(event.target.value)} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm font-normal">
                <option value="">Uncategorized</option>
                {folders.map((folder) => <option key={folder.id} value={folder.id}>{folderPath(folders, folder.id)}</option>)}
              </select>
            </label>
          </div>
        )}
        {saveError && <p className="text-xs text-error">{saveError}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button>
          <Button type="button" disabled={!canAdd} onClick={() => void add()}>{busy ? "Adding…" : "Add to library"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
