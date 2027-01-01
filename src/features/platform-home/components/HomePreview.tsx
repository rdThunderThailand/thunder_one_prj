import { fixtureView, type HomePreviewState } from "../fixtures";
import type { HomePersona } from "../home-model";
import { PlatformHome } from "./PlatformHome";

export type { HomePersona } from "../home-model";
export type { HomePreviewState } from "../fixtures";

/** Renders a persona's home from the Figma example content, for the comparison route. */
export function HomePreview({ persona, state }: { persona: HomePersona; state: HomePreviewState }) {
  return <PlatformHome view={fixtureView(persona, state)} />;
}
