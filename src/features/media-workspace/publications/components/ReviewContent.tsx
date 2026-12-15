import { Badge } from "@/components/ui/Badge";
import { formatBytes, formatResolution } from "@/features/media-workspace/assets/components/AssetCard";
import { DEFAULT_IMAGE_DURATION_SECONDS } from "../draft-mapping";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { lengthText } from "../program-text";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { DraftAssetItem } from "../types";
import { ContentPicture } from "./edit/ProgramContentThumb";
import { FactRows } from "./WizardParts";

/** Step 4 "สื่อที่เล่น": the picture, the name, and only the facts this content has. */
export function ReviewContent({ summary }: { summary: DraftSummary }) {
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  if (!summary.contentName) return <p className="text-sm text-muted-foreground">ยังไม่ได้เลือกสื่อ</p>;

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
        rows={contentFacts(summary, assetItems).flatMap(([label, value]) => (value ? [{ label, value }] : []))}
        className="divide-y divide-border border-t border-border"
      />
    </div>
  );
}

type Fact = [label: string, value: string | number | null | undefined | false];

function contentFacts({ type, stage, zones, playlist, picture, firstAsset }: DraftSummary, assetItems: DraftAssetItem[]): Fact[] {
  if (type === "composition") {
    const longest = Math.max(0, ...(zones ?? []).map((zone) => zone.seconds));
    return [
      ["ความละเอียด", stage.preview?.referenceResolution],
      ["สัดส่วนภาพ", stage.preview?.aspectRatio],
      ["จำนวน Zone", zones?.length],
      ["Zone ที่ยาวสุด", longest > 0 && lengthText(longest)],
    ];
  }
  if (type === "playlist") {
    const seconds = zones?.[0]?.seconds ?? 0;
    return [
      ["จำนวนสื่อ", playlist?.items.length],
      ["ความยาว", seconds > 0 && lengthText(seconds)],
      ["ผู้สร้าง", playlist?.created_by?.display_name],
    ];
  }
  if (assetItems.length > 1) return [["จำนวนสื่อ", assetItems.length]];

  // The library list does not carry the uploader; the asset the picture loaded does.
  const uploader = picture?.kind === "asset" ? picture.asset?.created_by?.display_name : null;
  if (type === "web") return [["ความยาว", "จนจบตาราง"], ["ผู้เพิ่ม", uploader]];
  const seconds = type === "image" ? assetItems[0]?.duration_seconds ?? DEFAULT_IMAGE_DURATION_SECONDS : firstAsset?.duration_seconds;
  const bytes = firstAsset?.file?.file_size_bytes;
  return [
    ["ความละเอียด", firstAsset?.width && firstAsset.height && formatResolution(firstAsset)],
    ["ความยาว", seconds && lengthText(seconds)],
    ["ขนาดไฟล์", bytes && formatBytes(bytes)],
    ["ผู้อัปโหลด", uploader],
  ];
}
