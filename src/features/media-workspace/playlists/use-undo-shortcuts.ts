"use client";

import { useEffect } from "react";
import { useShortcutPlatform } from "@/components/layout/ShortcutPlatform";
import { isModShortcut, isTypingTarget } from "@/lib/keyboard-shortcut";
import type { UndoableState } from "./use-undoable-state";

/** Undo ⌘Z / Ctrl+Z; redo ⇧⌘Z on Apple, Ctrl+Y or Ctrl+Shift+Z elsewhere (lib/keyboard-shortcut). */
export function useUndoShortcuts<T>(history: UndoableState<T>) {
  const shortcutPlatform = useShortcutPlatform();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const redo =
        isModShortcut(event, "z", shortcutPlatform, { shift: true }) ||
        (shortcutPlatform === "other" && isModShortcut(event, "y", shortcutPlatform));
      const undo = !redo && isModShortcut(event, "z", shortcutPlatform);
      if (!redo && !undo) return;
      event.preventDefault();
      if (redo) history.redo();
      else history.undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history, shortcutPlatform]);
}
