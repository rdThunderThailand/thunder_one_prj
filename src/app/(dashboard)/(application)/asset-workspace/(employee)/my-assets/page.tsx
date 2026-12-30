import { MyAssetsView } from "@/features/asset-workspace/employee/my-assets/MyAssetsView";
import { getMyAssets, getMyTransferRequests } from "@/features/asset-workspace/employee/my-assets/my-assets-api";
import { choicesFrom, myAssetsQuery, myAssetStatus } from "@/features/asset-workspace/employee/my-assets/my-assets-query";
import type { AssetSearchParams } from "@/features/asset-workspace/services/assets-list-query";
import { getSession } from "@/features/auth/services/get-session";

// One person's assets fit in one Core page (its limit), so the filter choices come from that read.
const ONE_PAGE = 200;

// My Assets (EMP-02, UC-002). Search, filters, sort and page live in the URL; Core limits rows to the caller.
export default async function MyAssetsPage({ searchParams }: { searchParams: Promise<AssetSearchParams> }) {
  const sp = await searchParams;
  const query = myAssetsQuery(sp);
  const [session, data, held, requests] = await Promise.all([
    getSession(),
    query ? getMyAssets(query) : null,
    getMyAssets({ page: 1, pageSize: ONE_PAGE, sort: "created_at" }),
    getMyTransferRequests(),
  ]);
  const filters = new URLSearchParams(Object.entries(sp).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  // These open a dialog once; Back to the list must not open it again.
  filters.delete("recall");
  filters.delete("transfer");
  const filtered = ["q", "category_id", "location_id", "condition"].some((key) => sp[key])
    || myAssetStatus((key) => filters.get(key) ?? undefined) !== undefined;
  return (
    <MyAssetsView
      context={session === "forbidden" ? "" : `${session.tenantId}:${session.userId}`}
      data={data}
      requests={requests}
      choices={held && choicesFrom(held.rows)}
      filtered={filtered}
      listSearch={filters.toString()}
    />
  );
}
