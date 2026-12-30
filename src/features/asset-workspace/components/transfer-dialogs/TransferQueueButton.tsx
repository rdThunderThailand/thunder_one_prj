import { useEffect, useState } from "react";
import { FilterIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { LIST_FILTER_KEYS, type AssetsListUrlState } from "../../hooks/use-assets-list-url";
import { TH_TRANSFER } from "./transfer-dialogs-th";

const CLEARED = Object.fromEntries([...LIST_FILTER_KEYS, "include_child_categories"].map((key) => [key, undefined]));

/** Filters the list to the assets that wait for approval. `waiting`: the number of requests, `null` when it could not be read. */
export function TransferQueueButton({ waiting, url }: { waiting?: Promise<number | null>; url: AssetsListUrlState }) {
  const [count, setCount] = useState<number | null>(null);
  // Not `use`: a refresh would then wait for this number before it shows the new list.
  useEffect(() => {
    let alive = true;
    void waiting?.then((next) => { if (alive) setCount(next); }, () => { if (alive) setCount(null); });
    return () => { alive = false; };
  }, [waiting]);
  const active = Boolean(url.get("transfer_requested"));
  if (!count && !active) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={active}
      className="rounded-md aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary"
      onClick={() => url.set(active ? { transfer_requested: undefined } : { ...CLEARED, transfer_requested: "true" })}
    >
      <FilterIcon aria-hidden="true" className="size-4" />
      {TH_TRANSFER.queue(count)}
    </Button>
  );
}
