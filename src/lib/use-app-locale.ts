"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_APP_LOCALE, type AppLocale } from "@/lib/app-locale";
import { readShellLocale } from "@/lib/shell-tr";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}

/** The shell's language (`<html lang>`, see lib/app-locale). It follows a language switch without a reload. */
export function useAppLocale(): AppLocale {
  return useSyncExternalStore(subscribe, readShellLocale, () => DEFAULT_APP_LOCALE);
}
