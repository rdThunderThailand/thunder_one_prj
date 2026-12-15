"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon, SpeakerOffIcon, SpeakerOnIcon } from "@/components/ui/icons";
import { Switch } from "@/components/ui/lovable/switch";
import type { MediaAsset } from "../types";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { CONTENT_TYPE_TEXT, lengthText } from "../program-text";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { ContentPicture } from "./edit/ProgramContentThumb";
import { LayoutZonePlayModeControl } from "./LayoutZonePlayModeControl";
import { PlaylistPatternControl } from "./PlaylistPatternControl";
import { SelectedAssetList } from "./SelectedAssetList";
import { FactRows } from "./WizardParts";

type SharedContentProps = { summary: DraftSummary; onContentChanged: () => void };

/** Step 3 "เล่นแบบไหน". Loose media is set per Program; a Playlist or Layout shows its own values, where only
 *  the play order changes here and the rest is edited on its own page. Grey rows are read-only. */
export function HowToPlayPanel({ assets, ...content }: SharedContentProps & { assets: MediaAsset[] }) {
  const { type, sound, repeat } = content.summary;
  const hasAssets = usePublicationDraftStore((s) => s.assetItems.length > 0);

  if (type === "playlist") return <PlaylistHowTo {...content} />;
  if (type === "composition") return <LayoutHowTo {...content} />;
  if (!hasAssets) return <Note>เลือกสื่อในขั้น 1 ก่อน แล้วค่อยตั้งวิธีเล่น</Note>;
  return (
    <div className="flex flex-col gap-3">
      <SelectedAssetList assets={assets} />
      {type === "web" && <LiveSoundSwitch />}
      <ReadOnlyFacts
        rows={[
          { label: "การวนซ้ำ", value: repeat },
          ...(type === "video" && sound ? [{ label: "เสียง", value: <SoundText text={sound} /> }] : []),
        ]}
      />
    </div>
  );
}

function LiveSoundSwitch() {
  const isMuted = usePublicationDraftStore((s) => s.isMuted);
  const setIsMuted = usePublicationDraftStore((s) => s.setIsMuted);
  const Icon = isMuted ? SpeakerOffIcon : SpeakerOnIcon;

  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3">
      <Icon className={`h-5 w-5 shrink-0 ${isMuted ? "text-muted-foreground" : "text-primary"}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{`เสียง: ${isMuted ? "ปิด" : "เปิด"}`}</span>
        <span className="block text-xs text-muted-foreground">{isMuted ? "จอเล่นแบบไม่มีเสียง" : "จอจะเล่นเสียงจาก YouTube live"}</span>
      </span>
      <Switch
        checked={!isMuted}
        onCheckedChange={(checked) => setIsMuted(!checked)}
        aria-label="เสียงของ YouTube live"
      />
    </label>
  );
}

function PlaylistHowTo({ summary, onContentChanged }: SharedContentProps) {
  const { playlistId, playlist, hasPlaylistFailed, playback, picture, sound, repeat, zones } = summary;

  if (!playlistId) return <Note>ยังไม่ได้เลือก Playlist</Note>;
  if (hasPlaylistFailed) return <Note isError>โหลดข้อมูล Playlist ไม่สำเร็จ</Note>;
  if (!playlist || !playback) return <Note>กำลังโหลด…</Note>;

  const seconds = zones?.[0]?.seconds ?? 0;
  const transition = playback.defaultTransition === "fade" ? "จางภาพ" : "ตัดภาพ";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3 rounded-xl border border-border p-3">
        <ContentPicture
          summary={picture}
          name={playlist.name}
          className="w-16 shrink-0"
          isCompact
        />
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-foreground">{playlist.name}</p>
          <Badge
            variant="neutral"
            className="mt-1"
          >
            {CONTENT_TYPE_TEXT.playlist}
          </Badge>
          <p className="mt-1 text-sm text-muted-foreground">
            {[`${playlist.items.length} รายการ`, seconds > 0 ? `ยาว ${lengthText(seconds)}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <PlaylistPatternControl
        key={playlistId}
        playlistId={playlistId}
        playMode={playback.playMode ?? "sequential"}
        onPlaylistChanged={onContentChanged}
      />
      <ReadOnlyFacts
        rows={[
          { label: "การวนซ้ำ", value: repeat },
          { label: "การเปลี่ยนภาพ", value: `${transition} · ${playback.transitionDuration ?? 1} วินาที` },
          { label: "เสียง", value: <SoundText text={sound ?? "เปิด"} /> },
        ]}
      />
      <EditorLink href={`/media-workspace/playlists/${playlistId}`}>แก้ในหน้า Playlist</EditorLink>
    </div>
  );
}

function LayoutHowTo({ summary, onContentChanged }: SharedContentProps) {
  const { compositionId, stage, zones } = summary;

  if (!compositionId) return <Note>ยังไม่ได้เลือก Layout</Note>;
  if (stage.error) return <Note isError>โหลดข้อมูล Layout ไม่สำเร็จ</Note>;
  if (!zones) return <Note>กำลังโหลด…</Note>;

  return (
    <div className="flex flex-col gap-3">
      <LayoutZonePlayModeControl
        compositionId={compositionId}
        zones={zones}
        onLayoutChanged={onContentChanged}
      />
      <EditorLink href={`/media-workspace/layouts/${compositionId}`}>แก้ในหน้า Layout</EditorLink>
    </div>
  );
}

function ReadOnlyFacts({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <FactRows
      rows={rows}
      className="rounded-xl bg-muted px-3 py-1"
    />
  );
}

function SoundText({ text }: { text: string }) {
  const Icon = text === "ปิด" ? SpeakerOffIcon : SpeakerOnIcon;
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className={`h-4 w-4 ${text === "ปิด" ? "text-muted-foreground" : "text-primary"}`} />
      {text}
    </span>
  );
}

function EditorLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-8 items-center gap-2 self-start text-sm font-medium text-primary hover:underline"
    >
      {children}
      <ExternalLinkIcon className="h-4 w-4" />
    </Link>
  );
}

function Note({ children, isError = false }: { children: string; isError?: boolean }) {
  return <p className={`text-sm ${isError ? "text-error" : "text-muted-foreground"}`}>{children}</p>;
}
