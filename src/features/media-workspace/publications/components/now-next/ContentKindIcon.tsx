import { GlobeIcon, GridIcon, ImageIcon, ListIcon, VideoIcon, YouTubeLiveIcon } from "@/components/ui/icons";
import type { NowNextContent } from "../../now-next";

const ICONS: Record<NowNextContent["kind"], typeof GridIcon> = {
  layout: GridIcon,
  playlist: ListIcon,
  image: ImageIcon,
  video: VideoIcon,
  web: YouTubeLiveIcon,
  other: GlobeIcon,
};

export const CONTENT_KIND_LABELS: Record<NowNextContent["kind"], string> = {
  layout: "Layout",
  playlist: "Playlist",
  image: "Image",
  video: "Video",
  web: "YouTube live",
  other: "Other",
};

export function ContentKindIcon({ kind, className = "h-3.5 w-3.5" }: { kind: NowNextContent["kind"]; className?: string }) {
  // Core may ship a kind before this map knows it; a missing icon would crash the page.
  const Icon = ICONS[kind] ?? GlobeIcon;
  return <Icon className={className} />;
}
