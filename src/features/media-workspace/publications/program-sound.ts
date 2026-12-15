/**
 * Sound of a YouTube live Program (Core ADR 0020 §12). Core keeps it in `metadata.playback.muted`, and only
 * an explicit `false` turns the sound on, so a Program nobody set stays muted on both sides.
 */
export function isProgramMuted(metadata: Record<string, unknown> | null | undefined): boolean {
  const playback = metadata?.playback as { muted?: unknown } | null | undefined;
  return playback?.muted !== false;
}

// ponytail: replaces the whole `metadata`, a YouTube live Program stores nothing else there — merge with the stored object when it does.
export function soundMetadata(isMuted: boolean): Record<string, unknown> {
  return { playback: { muted: isMuted } };
}
