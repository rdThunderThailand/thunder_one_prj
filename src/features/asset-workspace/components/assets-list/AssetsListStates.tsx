import Link from "next/link";
import { Button } from "@/components/ui/lovable/button";
import { PlusIcon } from "@/components/ui/icons";
import type { AssetsListResource } from "../../hooks/use-assets-list-data";
import { AccessDeniedState, EmptyState } from "../states/states";
import { TH, thError } from "./assets-th";

/** What the results show when there is nothing to list: a failed read, an empty page, or no assets at all. */
export function AssetsNoRows({ resource, filtered, onFirstPage }: {
  resource: Pick<AssetsListResource, "data" | "pending" | "error">; filtered: boolean; onFirstPage: () => void;
}) {
  const { data, pending, error } = resource;
  if (!data) {
    if (error?.status === 403) return <AccessDeniedState title={TH.denied} body={thError(403)} />;
    if (error?.status !== 401) return <p className="p-6 text-xs text-muted-foreground">{TH.unavailable}</p>;
    return (
      <EmptyState title={TH.signInTitle} body={thError(401)} action={
        <Button asChild variant="outline" size="sm">
          <Link href="/login">{TH.signIn}</Link>
        </Button>
      } />
    );
  }
  if (data.total > 0) {
    return (
      <div className="p-6">
        <EmptyState title={TH.emptyPageTitle} body={TH.emptyPageBody} action={
          <Button size="sm" variant="outline" disabled={pending || Boolean(error)} onClick={onFirstPage}>{TH.firstPage}</Button>
        } />
      </div>
    );
  }
  return (
    <div className="p-6">
      <EmptyState title={TH.emptyTitle} body={filtered ? TH.emptyFiltered : TH.emptyAll} action={filtered ? undefined : (
        <Button asChild size="sm" variant="primary">
          <Link href="/asset-workspace/assets/register">
            <PlusIcon className="size-4" />
            {TH.register}
          </Link>
        </Button>
      )} />
    </div>
  );
}
