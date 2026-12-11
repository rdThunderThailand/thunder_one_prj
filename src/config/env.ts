// Centralized access to environment variables.
// Add new vars here rather than reading process.env directly around the codebase.
import { parseSemver } from "@/lib/core/core-version";

// Lowest Thunder Core version this build expects (`major.minor.patch`). Unset skips the check; a value
// that is not SemVer is reported and ignored rather than failing the build (src/lib/core/core-version.ts).
function coreMinVersion(): string {
  const value = (process.env.CORE_MIN_VERSION ?? "").trim();
  if (value && !parseSemver(value)) {
    console.error(`[env] CORE_MIN_VERSION="${value}" is not major.minor.patch; the Core version check is skipped.`);
    return "";
  }
  return value;
}

export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  coreApiUrl: process.env.CORE_API_URL ?? "",
  coreApiKey: process.env.CORE_API_KEY ?? "",
  coreMinVersion: coreMinVersion(),
  // Help "Contact Support" destination (URL or mailto:). Unset hides the action — Help Spec §5:
  // the Support Channel is an escalation boundary configured separately from Help itself.
  helpSupportUrl: process.env.NEXT_PUBLIC_HELP_SUPPORT_URL ?? "",
  // Help panel Support tab channels — each one shows only when set (no placeholder numbers/addresses).
  helpSupportChatUrl: process.env.NEXT_PUBLIC_HELP_SUPPORT_CHAT_URL ?? "",
  helpSupportEmail: process.env.NEXT_PUBLIC_HELP_SUPPORT_EMAIL ?? "",
  helpSupportPhone: process.env.NEXT_PUBLIC_HELP_SUPPORT_PHONE ?? "",
  helpSupportHours: process.env.NEXT_PUBLIC_HELP_SUPPORT_HOURS ?? "",
  helpStatusUrl: process.env.NEXT_PUBLIC_HELP_STATUS_URL ?? "",
  // shortcut: Production hides Asset Workspace until Core main serves /v2/asset-workspace (set in
  // next.config.ts from VERCEL_TARGET_ENV) — delete this flag and its gates once that Core release ships.
  assetWorkspaceMvp: process.env.ASSET_WORKSPACE_MVP === "1",
  // Public Mapbox token (pk.…) for Assets on Map; unset shows "Map unavailable".
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "",
} as const;
