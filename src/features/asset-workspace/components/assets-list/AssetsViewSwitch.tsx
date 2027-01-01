import { Button } from "@/components/ui/lovable/button";
import { GridIcon, MenuIcon } from "@/components/ui/icons";
import type { AssetView } from "../../services/assets-list-query";
import { TH } from "./assets-th";

const VIEWS = [
  { view: "cards", Icon: GridIcon },
  { view: "list", Icon: MenuIcon },
] as const;

export function AssetsViewSwitch({ view, onChange }: { view: AssetView; onChange: (view: AssetView) => void }) {
  return (
    <div role="group" aria-label={TH.view} className="flex shrink-0 gap-2">
      {VIEWS.map(({ view: value, Icon }) => (
        <Button
          key={value}
          variant={value === view ? "secondary" : "outline"}
          size="icon"
          aria-label={TH.views[value]}
          title={TH.views[value]}
          aria-pressed={value === view}
          onClick={() => { if (value !== view) onChange(value); }}
        >
          <Icon aria-hidden="true" className="size-4" />
        </Button>
      ))}
    </div>
  );
}
