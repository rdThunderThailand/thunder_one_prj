import { Badge } from "@/components/ui/Badge";
import { formatBytes, formatResolution } from "@/features/media-workspace/assets/components/AssetCard";
import { downloadBytes } from "@/features/media-workspace/playlists/totals";
import { useAppLocale } from "@/lib/use-app-locale";
import { DEFAULT_IMAGE_DURATION_SECONDS } from "../draft-mapping";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { lengthText } from "../program-text";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { DraftAssetItem } from "../types";
import { trFor, type Tr } from "../delivery-copy";
import { ContentPicture } from "./edit/ProgramContentThumb";
import { FactRows } from "./WizardParts";

/** Step 4 "สื่อที่เล่น": the picture, the name, and only the facts this content has. */
export function ReviewContent({ summary }: { summary: DraftSummary }) {
  const tr = trFor(useAppLocale());
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  if (!summary.contentName) return <p className="text-sm text-muted-foreground">{tr("ยังไม่ได้เลือกสื่อ", "No content chosen yet")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <ContentPicture
        summary={summary.picture}
        name={summary.contentName}
        className="w-full"
      />
      <div>
        <p className="break-words text-sm font-semibold text-foreground">{summary.contentName}</p>
        {summary.typeText && (
          <Badge
            variant="neutral"
            className="mt-1"
          >
            {summary.typeText}
          </Badge>
        )}
      </div>
      <FactRows
        rows={contentFacts(summary, assetItems, tr).flatMap(([label, value]) => (value ? [{ label, value }] : []))}
        className="divide-y divide-border border-t border-border"
      />
    </div>
  );
}

type Fact = [label: string, value: string | number | null | undefined | false];

function contentFacts({ type, stage, zones, playlist, picture, firstAsset }: DraftSummary, assetItems: DraftAssetItem[], tr: Tr): Fact[] {
  if (type === "composition") {
    const longest = Math.max(0, ...(zones ?? []).map((zone) => zone.seconds));
    return [
      [tr("ความละเอียด", "Resolution"), stage.preview?.referenceResolution],
      [tr("สัดส่วนภาพ", "Aspect ratio"), stage.preview?.aspectRatio],
      [tr("จำนวน Zone", "Zones"), zones?.length],
      [tr("Zone ที่ยาวสุด", "Longest Zone"), longest > 0 && lengthText(longest)],
    ];
  }
  if (type === "playlist") {
    const seconds = zones?.[0]?.seconds ?? 0;
    return [
      [tr("จำนวนสื่อ", "Items"), playlist?.items.length],
      [tr("ความยาว", "Length"), seconds > 0 && lengthText(seconds)],
      [tr("ผู้สร้าง", "Created by"), playlist?.created_by?.display_name],
    ];
  }
  if (assetItems.length > 1) return [[tr("จำนวนสื่อ", "Items"), assetItems.length]];

  // The library list does not carry the uploader; the asset the picture loaded does.
  const uploader = picture?.kind === "asset" ? picture.asset?.created_by?.display_name : null;
  if (type === "web") return [[tr("ความยาว", "Length"), tr("จนจบตาราง", "Until the schedule ends")], [tr("ผู้เพิ่ม", "Added by"), uploader]];
  const seconds = type === "image" ? assetItems[0]?.duration_seconds ?? DEFAULT_IMAGE_DURATION_SECONDS : firstAsset?.duration_seconds;
  const bytes = downloadBytes(firstAsset ?? undefined);
  return [
    [tr("ความละเอียด", "Resolution"), firstAsset?.width && firstAsset.height && formatResolution(firstAsset)],
    [tr("ความยาว", "Length"), seconds && lengthText(seconds)],
    [tr("ขนาดไฟล์", "File size"), bytes && formatBytes(bytes)],
    [tr("ผู้อัปโหลด", "Uploaded by"), uploader],
  ];
}
