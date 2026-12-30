import { formatWhen, trFor } from "./delivery-copy.ts";
import type { AppLocale } from "@/lib/app-locale";

// Screens that show another Program while this one is in its hours. Core decides it by the rules a Player is served by.

export type Winner = { name: string; closes_at: string | null };

/** `จอเล่น “A” ถึง 13:40`; an all-day Program has no end to give. */
export function showsText({ name, closes_at }: Winner, tz: string, locale: AppLocale, now: Date): string {
  const until = closes_at ? formatWhen(closes_at, tz, locale, now) : null;
  return trFor(locale)(`จอเล่น “${name}”${until ? ` ถึง ${until}` : ""}`, `The screen shows “${name}”${until ? ` until ${until}` : ""}`);
}

/** The rest of the sentence after the screens that do play, or are on their way. */
export function othersText(screens: number, isMoreImportant: boolean, locale: AppLocale): string {
  const tr = trFor(locale);
  return isMoreImportant
    ? tr(`อีก ${screens} จอเล่น Program ที่สำคัญกว่า`, `${screens} showing a more important Program`)
    : tr(`อีก ${screens} จอเล่น Program อื่น`, `${screens} showing another Program`);
}
