// Overview page header, shared by the page and its loading skeleton (v3 frame C keeps the header while loading).
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { AssignmentIcon, BulkImportIcon, ChevronDownIcon, InventoryIcon, PlusIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { TH, TH_ACTIONS } from "./overview-th";

const BASE = "/asset-workspace";

// v3 also has Register Device between Start Inventory and Import Data: Phase 2.
export const QUICK_ACTIONS = [
  { label: TH_ACTIONS.register, href: `${BASE}/assets/register`, Icon: PlusIcon, primary: true },
  { label: TH_ACTIONS.assign, href: `${BASE}/assignments/assign`, Icon: AssignmentIcon },
  { label: TH_ACTIONS.inventory, href: `${BASE}/inventory/new`, Icon: InventoryIcon },
  { label: TH_ACTIONS.import, href: `${BASE}/assets/import`, Icon: BulkImportIcon },
];

export function OverviewHeader() {
  return (
    <PageHeader
      title={TH.title}
      subtitle={TH.subtitle}
      actions={
        <div className="flex">
          <RegisterAssetButton />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label={TH.moreActions}
                className="h-9 w-8.25 rounded-md rounded-l-none border-l border-primary-foreground/30 px-0"
              >
                <ChevronDownIcon className="h-3.5 w-3.5" />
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
      }
    />
  );
}

// Header split button: main part opens Register Asset, the chevron lists the other Quick Actions.
// v3 sizes: 36px high, 12px label. Its 8px radius has no token, so this uses the nearest one (10px).
function RegisterAssetButton() {
  const { href, Icon } = QUICK_ACTIONS[0];
  return (
    <Button
      asChild
      className="h-9 gap-1.5 rounded-md rounded-r-none pl-3.5 pr-3 text-xs leading-5"
    >
      <Link href={href}>
        <Icon className="h-3.75 w-3.75" />
        {TH.addAsset}
      </Link>
    </Button>
  );
}
