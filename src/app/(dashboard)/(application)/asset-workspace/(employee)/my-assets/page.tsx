import { openRecalls } from "@/features/asset-workspace/domain/asset-recall";
import { MyAssetsView } from "@/features/asset-workspace/employee/my-assets/MyAssetsView";
import { getMyAssets } from "@/features/asset-workspace/employee/my-assets/my-assets-api";
import { choicesFrom, myAssetsQuery, myAssetStatus } from "@/features/asset-workspace/employee/my-assets/my-assets-query";
import type { AssetSearchParams } from "@/features/asset-workspace/services/assets-list-query";

// One person's assets fit in one Core page (its limit), so the filter choices and the open recalls come from that read.
const ONE_PAGE = 200;

// My Assets (EMP-02, UC-002). Search, filters, sort and page live in the URL; Core limits rows to the caller.
export default async function MyAssetsPage({ searchParams }: { searchParams: Promise<AssetSearchParams> }) {
  const sp = await searchParams;
  const query = myAssetsQuery(sp);
  const [data, held] = await Promise.all([
    query ? getMyAssets(query) : null,
    getMyAssets({ page: 1, pageSize: ONE_PAGE, sort: "created_at" }),
  ]);
  const filters = new URLSearchParams(Object.entries(sp).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  // Opens a dialog once; Back to the list must not open it again.
  filters.delete("recall");
  const filtered = ["q", "category_id", "location_id", "condition"].some((key) => sp[key])
    || myAssetStatus((key) => filters.get(key) ?? undefined) !== undefined;
  return (
    <MyAssetsView
      data={data}
      choices={held && choicesFrom(held.rows)}
      recalls={held ? openRecalls(held.rows) : []}
      filtered={filtered}
      listSearch={filters.toString()}
    />
  );
}
