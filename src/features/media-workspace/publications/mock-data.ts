// R&D placeholder data for the Create Publication wizard — no backend exists yet.
// Replace with real data fetching once the `campaigns`/`publications` services are implemented.

import type { ChannelGroupSummary } from "../channels/types";

export type PublicationTypeId = "image" | "video" | "playlist" | "html" | "dynamic" | "composition" | "web";

export interface PublicationTypeOption {
  id: PublicationTypeId;
  label: string;
  sublabel: string;
}

export const publicationTypes: PublicationTypeOption[] = [
  { id: "image", label: "Image", sublabel: "Single image" },
  { id: "video", label: "Video", sublabel: "Video file" },
  { id: "playlist", label: "Playlist", sublabel: "Media playlist" },
  { id: "html", label: "HTML / Web", sublabel: "Website / HTML" },
  { id: "dynamic", label: "Dynamic", sublabel: "Data-driven" },
  // Contract word is "composition" (ADR 0049 §5); labelled "Layout" for operators, who do not
  // distinguish it from the geometry-only entity underneath (ADR 0052 §1).
  { id: "composition", label: "Layout", sublabel: "Split-screen layout" },
  // Contract word is "web" (ADR 0020); v1 Web Assets are YouTube lives only.
  { id: "web", label: "YouTube live", sublabel: "YouTube live stream" },
];

/** Operator label for a Core `publication_type`; an unknown type shows as Core sent it. */
export function publicationTypeLabel(type: string): string {
  return publicationTypes.find((t) => t.id === type)?.label ?? type;
}

export type PriorityId = "low" | "normal" | "high" | "urgent";

export interface PriorityOption {
  id: PriorityId;
  label: string;
  labelEn: string;
  color: string;
}

export const priorities: PriorityOption[] = [
  { id: "low", label: "ต่ำ", labelEn: "Low", color: "bg-border" },
  { id: "normal", label: "ปกติ", labelEn: "Normal", color: "bg-success" },
  { id: "high", label: "สูง", labelEn: "High", color: "bg-warning" },
  { id: "urgent", label: "ด่วน", labelEn: "Urgent", color: "bg-error" },
];

export const wizardSteps = [
  { step: 1, label: "เลือกสื่อ", labelEn: "Choose content" },
  { step: 2, label: "เตรียมสื่อ", labelEn: "Prepare content" },
  { step: 3, label: "ตั้งค่า Program", labelEn: "Set up Program" },
  { step: 4, label: "ตรวจสอบ", labelEn: "Review" },
  { step: 5, label: "เผยแพร่", labelEn: "Publish" },
];

export const contentTabs = [
  { id: "content-asset", label: "Content Asset", enabled: true },
  { id: "format-template", label: "Format & Template", enabled: false },
  { id: "text-caption", label: "Text & Caption", enabled: false },
  { id: "call-to-action", label: "Call to Action", enabled: false },
  { id: "localization", label: "Localization", enabled: false },
];

export const assetLibraryTabs = [
  { id: "all", label: "All Assets", enabled: true },
  { id: "mine", label: "My Assets", enabled: false },
  { id: "favorites", label: "Favorites", enabled: false },
  { id: "recent", label: "Recently Used", enabled: false },
];

export type ChannelCategoryId = "dooh" | "in-store" | "online" | "social" | "others";

export interface ChannelCategory {
  id: ChannelCategoryId;
  label: string;
}

export const channelCategories: ChannelCategory[] = [
  { id: "dooh", label: "Digital Out Of Home" },
  { id: "in-store", label: "In-Store" },
  { id: "online", label: "Online" },
  { id: "social", label: "Social Media" },
  { id: "others", label: "Others" },
];

export type ChannelStatus = "online" | "warning" | "offline";

export interface ChannelItem {
  id: string;
  name: string;
  category: ChannelCategoryId;
  subLabel: string;
  status: ChannelStatus;
  resolution?: string;
  groups?: ChannelGroupSummary[];
}

export const delayUnits = ["seconds", "minutes", "hours"];
