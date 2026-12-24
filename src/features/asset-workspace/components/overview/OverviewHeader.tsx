// Overview page header, shared by the page and its loading skeleton (v4 frame B keeps the header while loading).
// Icons are Lucide, as in Figma v4; the rest of the Asset Workspace uses `@/components/ui/icons`.
import Link from "next/link";
import { ChevronDown, Package, Plus, ShieldCheck, Upload, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/lovable/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { TH, TH_ACTIONS } from "./overview-th";

const BASE = "/asset-workspace";

export const QUICK_ACTIONS = [
  { label: TH_ACTIONS.register, href: `${BASE}/assets/register`, Icon: Plus },
  { label: TH_ACTIONS.assign, href: `${BASE}/assignments/assign`, Icon: UserCheck },
  { label: TH_ACTIONS.inventory, href: `${BASE}/inventory/new`, Icon: Package },
  { label: TH_ACTIONS.warranty, href: `${BASE}/lifecycle-warranty/warranty/new`, Icon: ShieldCheck },
  { label: TH_ACTIONS.import, href: `${BASE}/assets/import`, Icon: Upload },
];

// The shell header already shows the page title (v4), so the heading here is for screen readers only.
export function OverviewHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h1 className="sr-only">{TH.title}</h1>
      <p className="text-xs leading-5 text-muted-foreground">{TH.subtitle}</p>
      <div className="flex shrink-0">
        <RegisterAssetButton />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={TH.moreActions}
              className="h-9 w-8.25 rounded-md rounded-l-none border-l border-primary-foreground/30 px-0"
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {QUICK_ACTIONS.slice(1).map(({ label, href, Icon }) => (
              <DropdownMenuItem
                key={label}
                asChild
              >
                <Link href={href}>
                  <Icon />
                  {label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

// Header split button: main part opens Register Asset, the chevron lists the other Quick Actions.
// v4 sizes: 36px high, 12px label. Its 8px radius has no token, so this uses the nearest one (10px).
function RegisterAssetButton() {
  const { href, Icon } = QUICK_ACTIONS[0];
  return (
    <Button
      asChild
      className="h-9 gap-1.5 rounded-md rounded-r-none pl-3.5 pr-3 text-xs leading-5"
    >
      <Link href={href}>
        <Icon className="h-4 w-4" />
        {TH.addAsset}
      </Link>
    </Button>
  );
}
