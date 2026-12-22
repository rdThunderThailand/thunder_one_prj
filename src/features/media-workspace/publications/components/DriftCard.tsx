"use client";

import { useState } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { trFor } from "../delivery-copy";
import { detailCopy } from "../detail-copy";
import type { DriftFinding } from "../publication-drift";
import type { PublicationDetail } from "../types";
import { RepublishSyncPhase } from "./RepublishSyncPhase";

/** Names what changed, so re-publishing is a decision rather than a guess (ADR 0049 §11). */
function describeDrift(finding: DriftFinding, locale: AppLocale): string {
  const tr = trFor(locale);
  switch (finding.level) {
    case "composition":
      return tr("Layout ถูกแก้ไขหลังเผยแพร่", "The Layout was edited after publishing");
    case "layout":
      return tr("Template ของ Layout ถูกแก้ไขหลังเผยแพร่", "The Layout's template was edited after publishing");
    case "playlist":
      return finding.zoneName
        ? tr(`Playlist "${finding.playlistName}" ในโซน "${finding.zoneName}" ถูกแก้ไขหลังเผยแพร่`, `Playlist "${finding.playlistName}" in zone "${finding.zoneName}" was edited after publishing`)
        : tr(`Playlist "${finding.playlistName}" ถูกแก้ไขหลังเผยแพร่`, `Playlist "${finding.playlistName}" was edited after publishing`);
    case "screen":
      return tr(`Channel "${finding.channelName}" มีจอใหม่หลังเผยแพร่`, `Channel "${finding.channelName}" got a new screen after publishing`);
    case "group": {
      const changes = [
        finding.added.length > 0 ? `+${finding.added.join(", ")}` : null,
        finding.removed.length > 0 ? `−${finding.removed.join(", ")}` : null,
      ].filter(Boolean);
      return tr(`Group "${finding.groupName}" เปลี่ยนสมาชิกหลังเผยแพร่: ${changes.join(" / ")}`, `Group "${finding.groupName}" changed members after publishing: ${changes.join(" / ")}`);
    }
  }
}

/** The source moved on since the snapshot on the screens; the one action that closes the gap is a deliberate
 *  re-publish (ADR 0049 §7). The snapshot rule is not weakened. */
export function DriftCard({
  detail,
  drift,
  locale,
  isBusy,
  onRepublish,
}: {
  detail: PublicationDetail;
  drift: DriftFinding[];
  locale: AppLocale;
  isBusy: boolean;
  /** Resolves true when the republish went through; the confirmation stays open on a failure. */
  onRepublish: () => Promise<boolean>;
}) {
  const copy = detailCopy(locale).drift;
  const [isConfirming, setIsConfirming] = useState(false);
  if (drift.length === 0) return null;

  return (
    <Card className="border-warning/30 p-5">
      <h2 className="text-base font-semibold text-warning">{copy.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy.body}</p>
      <ul className="mt-3 list-inside list-disc text-sm text-muted-foreground">
        {drift.map((finding, index) => (
          <li key={index}>{describeDrift(finding, locale)}</li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2">
        {isConfirming ? (
          <>
            <Button
              disabled={isBusy}
              onClick={() => onRepublish().then((isDone) => isDone && setIsConfirming(false))}
            >
              {isBusy ? copy.busy : copy.confirm}
            </Button>
            <Button
              variant="outline"
              disabled={isBusy}
              onClick={() => setIsConfirming(false)}
            >
              {copy.no}
            </Button>
          </>
        ) : (
          <Button
            disabled={isBusy}
            onClick={() => setIsConfirming(true)}
          >
            {copy.republish}
          </Button>
        )}
      </div>
      {isConfirming && <RepublishSyncPhase detail={detail} />}
    </Card>
  );
}
