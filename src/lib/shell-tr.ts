import { DEFAULT_APP_LOCALE, languageFromTag, type AppLocale } from "./app-locale.ts";

export type Tr = (th: string, en: string) => string;
/** One text in both languages, worded only when it is shown. */
export type Words = readonly [th: string, en: string];

/** `<html lang>` now; the default language where there is no page (the server, the checks). */
export const readShellLocale = (): AppLocale =>
  typeof document === "undefined" ? DEFAULT_APP_LOCALE : (languageFromTag(document.documentElement.lang) ?? DEFAULT_APP_LOCALE);

/** For code outside React. Components use `useAppLocale`, which also re-renders on a switch. */
export const shellTr: Tr = (th, en) => (readShellLocale() === "th" ? th : en);
