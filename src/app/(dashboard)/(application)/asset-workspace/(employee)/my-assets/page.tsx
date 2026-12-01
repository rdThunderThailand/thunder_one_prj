import { MyAssetsView } from "@/features/asset-workspace/employee/my-assets/MyAssetsView";
import { getMyAssets } from "@/features/asset-workspace/employee/my-assets/my-assets-api";
import { MY_ASSET_TABS, TAB_STATUS, choicesFrom, myAssetsQuery } from "@/features/asset-workspace/employee/my-assets/my-assets-query";
import type { AssetSearchParams } from "@/features/asset-workspace/services/assets-list-query";

// One person's assets fit in one Core page (its limit), so tab counts and filter choices come from that read.
const ONE_PAGE = "200";

// My Assets (EMP-02, UC-002). Search, filters, tab and page live in the URL; Core limits rows to the caller.
export default async function MyAssetsPage({ searchParams }: { searchParams: Promise<AssetSearchParams> }) {
  const sp = await searchParams;
  const query = myAssetsQuery(sp);
  const filtered = ["q", "category_id", "location_id", "condition"].some((key) => sp[key]);
  // Tab counts use the same search and filters as the list (PO mock 02: "All 6 · Active 6 …").
  const countQuery = myAssetsQuery({ ...sp, tab: "all", page: undefined, pageSize: ONE_PAGE });
  const [data, held, matching] = await Promise.all([
    query ? getMyAssets(query) : null,
    // Filter choices come from every asset the caller holds, whatever the filters.
    getMyAssets({ page: 1, pageSize: Number(ONE_PAGE), sort: "created_at" }),
    // Without filters the held assets are the matching ones, so no second read.
    filtered && countQuery ? getMyAssets(countQuery) : null,
  ]);
  const rows = filtered ? matching : countQuery && held;
  const countFor = async (tab: string) => {
    const q = myAssetsQuery({ ...sp, tab, page: undefined, pageSize: "1" });
    return q ? ((await getMyAssets(q))?.total ?? null) : null;
  };
  // More assets than one page holds: fall back to one count read per tab.
  const tabCounts = rows && rows.rows.length === rows.total
    ? MY_ASSET_TABS.map((tab) => (tab.key === "all" ? rows.total : rows.rows.filter((row) => row.status === TAB_STATUS[tab.key]).length))
    : await Promise.all(MY_ASSET_TABS.map((tab) => countFor(tab.key)));
  const counts = Object.fromEntries(MY_ASSET_TABS.map((tab, i) => [tab.key, tabCounts[i]]));
  const listSearch = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string")).toString();
  return (
    <MyAssetsView
      data={data}
      counts={counts}
      choices={held && choicesFrom(held.rows)}
      filtered={filtered || (sp.tab !== undefined && sp.tab !== "all")}
      listSearch={listSearch}
    />
  );
}
