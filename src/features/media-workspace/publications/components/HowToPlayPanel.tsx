"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon, SpeakerOffIcon, SpeakerOnIcon } from "@/components/ui/icons";
import { Switch } from "@/components/ui/lovable/switch";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { MediaAsset } from "../types";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { contentTypeText, countText, lengthText } from "../program-text";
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
  const tr = trFor(useAppLocale());
  const { type, sound, isSoundOff, repeat } = content.summary;
  const hasAssets = usePublicationDraftStore((s) => s.assetItems.length > 0);

  if (type === "playlist") return <PlaylistHowTo {...content} />;
  if (type === "composition") return <LayoutHowTo {...content} />;
  if (!hasAssets) return <Note>{tr("เลือกสื่อในขั้น 1 ก่อน แล้วค่อยตั้งวิธีเล่น", "Choose content in step 1 first, then set how it plays")}</Note>;
  return (
    <div className="flex flex-col gap-3">
      <SelectedAssetList assets={assets} />
      {type === "web" && <LiveSoundSwitch />}
      <ReadOnlyFacts
        rows={[
          { label: tr("การวนซ้ำ", "Repeat"), value: repeat },
          ...(type === "video" && sound ? [{ label: tr("เสียง", "Sound"), value: <SoundText text={sound} isOff={isSoundOff} /> }] : []),
        ]}
      />
    </div>
  );
}

function LiveSoundSwitch() {
  const tr = trFor(useAppLocale());
  const isMuted = usePublicationDraftStore((s) => s.isMuted);
  const setIsMuted = usePublicationDraftStore((s) => s.setIsMuted);
  const Icon = isMuted ? SpeakerOffIcon : SpeakerOnIcon;

  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3">
      <Icon className={`h-5 w-5 shrink-0 ${isMuted ? "text-muted-foreground" : "text-primary"}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{isMuted ? tr("เสียง: ปิด", "Sound: off") : tr("เสียง: เปิด", "Sound: on")}</span>
        <span className="block text-xs text-muted-foreground">{isMuted ? tr("จอเล่นแบบไม่มีเสียง", "The screens play without sound") : tr("จอจะเล่นเสียงจาก YouTube live", "The screens play the sound of the YouTube live")}</span>
      </span>
      <Switch
        checked={!isMuted}
        onCheckedChange={(checked) => setIsMuted(!checked)}
        aria-label={tr("เสียงของ YouTube live", "Sound of the YouTube live")}
      />
    </label>
  );
}

function PlaylistHowTo({ summary, onContentChanged }: SharedContentProps) {
  const tr = trFor(useAppLocale());
  const { playlistId, playlist, hasPlaylistFailed, playback, picture, sound, isSoundOff, repeat, zones } = summary;

  if (!playlistId) return <Note>{tr("ยังไม่ได้เลือก Playlist", "No Playlist chosen yet")}</Note>;
  if (hasPlaylistFailed) return <Note isError>{tr("โหลดข้อมูล Playlist ไม่สำเร็จ", "Could not load the Playlist")}</Note>;
  if (!playlist || !playback) return <Note>{tr("กำลังโหลด…", "Loading…")}</Note>;

  const seconds = zones?.[0]?.seconds ?? 0;
  const transition = playback.defaultTransition === "fade" ? tr("จางภาพ", "Fade") : tr("ตัดภาพ", "Cut");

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
            {contentTypeText("playlist", tr)}
          </Badge>
          <p className="mt-1 text-sm text-muted-foreground">
            {[
              tr(`${playlist.items.length} รายการ`, countText(playlist.items.length, "item", tr)),
              seconds > 0 ? tr(`ยาว ${lengthText(seconds)}`, `${lengthText(seconds)} long`) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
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
          { label: tr("การวนซ้ำ", "Repeat"), value: repeat },
          { label: tr("การเปลี่ยนภาพ", "Transition"), value: `${transition} · ${playback.transitionDuration ?? 1} ${tr("วินาที", "s")}` },
          { label: tr("เสียง", "Sound"), value: <SoundText text={sound ?? tr("เปิด", "On")} isOff={isSoundOff} /> },
        ]}
      />
      <EditorLink href={`/media-workspace/playlists/${playlistId}`}>{tr("แก้ในหน้า Playlist", "Edit on the Playlist page")}</EditorLink>
    </div>
  );
}

function LayoutHowTo({ summary, onContentChanged }: SharedContentProps) {
  const tr = trFor(useAppLocale());
  const { compositionId, stage, zones } = summary;

  if (!compositionId) return <Note>{tr("ยังไม่ได้เลือก Layout", "No Layout chosen yet")}</Note>;
  if (stage.error) return <Note isError>{tr("โหลดข้อมูล Layout ไม่สำเร็จ", "Could not load the Layout")}</Note>;
  if (!zones) return <Note>{tr("กำลังโหลด…", "Loading…")}</Note>;

  return (
    <div className="flex flex-col gap-3">
      <LayoutZonePlayModeControl
        compositionId={compositionId}
        zones={zones}
        onLayoutChanged={onContentChanged}
      />
      <EditorLink href={`/media-workspace/layouts/${compositionId}`}>{tr("แก้ในหน้า Layout", "Edit on the Layout page")}</EditorLink>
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

function SoundText({ text, isOff }: { text: string; isOff: boolean }) {
  const Icon = isOff ? SpeakerOffIcon : SpeakerOnIcon;
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className={`h-4 w-4 ${isOff ? "text-muted-foreground" : "text-primary"}`} />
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
