// Which Asset Workspace role a member gets (docs/adr/0097 §4). Reads the raw role types because
// getSession's roleType drops `manager`. Pure, so the .check.mts can run it.
// A courtesy layer only — Core still checks every request.
import type { Session } from "@/features/auth/services/get-session";
import type { AssetWorkspaceRole } from "./nav/asset-workspace-roles";

// Same types as Core's manager-or-above check.
const ASSET_ADMIN_TYPES: ReadonlySet<string> = new Set(["super_admin", "company_admin", "manager"]);

/** Never returns "manager" yet: department heads get their team pages once Core limits data by role. */
export function resolveAssetWorkspaceRole({ roleTypes, isSuperAdmin }: Pick<Session, "roleTypes" | "isSuperAdmin">): AssetWorkspaceRole {
  // No membership could be read (Core unreachable): fail open, Core still guards.
  if (isSuperAdmin || roleTypes === null) return "asset_admin";
  return roleTypes.some((type) => ASSET_ADMIN_TYPES.has(type)) ? "asset_admin" : "employee";
}
