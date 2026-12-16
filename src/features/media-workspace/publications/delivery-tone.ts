import type { ScreenTone } from "./delivery-progress";

// One place for how each tone paints, so the headline, the steps and the rows agree.

export const TONE_TEXT: Record<ScreenTone, string> = {
  success: "text-success",
  warning: "text-warning",
  error: "text-error",
  info: "text-info",
  "in-progress": "text-in-progress",
  neutral: "text-muted-foreground",
};

export const TONE_DOT: Record<ScreenTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  "in-progress": "bg-in-progress",
  neutral: "bg-muted-foreground",
};

export const TONE_SOFT: Record<ScreenTone, string> = {
  success: "bg-success-muted text-success",
  warning: "bg-warning-muted text-warning",
  error: "bg-error-muted text-error",
  info: "bg-info-muted text-info",
  "in-progress": "bg-in-progress-muted text-in-progress",
  neutral: "bg-muted text-muted-foreground",
};

export const TONE_BORDER: Record<ScreenTone, string> = {
  success: "border-success/30",
  warning: "border-warning/30",
  error: "border-error/30",
  info: "border-info/30",
  "in-progress": "border-in-progress/30",
  neutral: "border-border",
};
