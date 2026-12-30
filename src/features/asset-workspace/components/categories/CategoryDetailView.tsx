"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/lovable/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/lovable/tabs";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import type { AssetCategoryDetail, CategoryStatus } from "../../domain/asset-category";
import { useCategoryAssetsUrl } from "../../hooks/use-category-assets-url";
import { useCategoryDetail } from "../../hooks/use-category-detail";
import type { CategoryDetailFirstData } from "../../services/category-first-data";
import { thError } from "../assets-list/assets-th";
import { AccessDeniedState, EmptyState } from "../states/states";
import { ErrorState } from "../states/ErrorState";
import { CategoriesFrame } from "./CategoriesFrame";
import { CategoryAssetsTab } from "./CategoryAssetsTab";
import { CategoryChildrenSection } from "./CategoryChildrenSection";
import { CategoryDetailHeader } from "./CategoryDetailHeader";
import { CategoryDetailLoading } from "./CategoryDetailLoading";
import { CategoryNotFound } from "./CategoryNotFound";
import { CategoryOverviewCards } from "./CategoryOverviewCards";
import { EditCategoryDialog } from "./EditCategoryDialog";
import { TH, TH_DETAIL, TH_STATUS_CHANGE } from "./category-th";

const listHref = "/asset-workspace/categories";
const trigger = "group/tab h-9 gap-2 px-2 pt-0 pb-1 data-[state=active]:font-semibold data-[state=active]:text-accent-foreground";
const panel = "mt-0 min-w-0 pt-3 group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1";

export function CategoryDetailView({ context, categoryId, firstData }: {
  context: string;
  categoryId: string;
  firstData?: CategoryDetailFirstData;
}) {
  const detail = useCategoryDetail(context, categoryId, firstData?.detail);
  const url = useCategoryAssetsUrl(categoryId);
  const [assetsOpened, setAssetsOpened] = useState(url.tab === "assets");
  if (url.tab === "assets" && !assetsOpened) setAssetsOpened(true);
  const router = useRouter();
  const [editing, setEditing] = useState<AssetCategoryDetail | null>(null);
  const [editLink, setEditLink] = useState(url.edit);
  const editButton = useRef<HTMLButtonElement>(null);
  if (editLink && detail.data) {
    setEditLink(false);
    setEditing(detail.data);
  }
  const feedback = useRef<HTMLDivElement>(null);
  const category = detail.data;
  async function changeStatus(status: CategoryStatus) {
    const changed = await detail.changeStatus(status);
    if (!changed) return false;
    toast.success(TH_STATUS_CHANGE[changed.status].done(changed.assetCount));
    router.refresh();
    return true;
  }
  function closeEdit() {
    setEditing(null);
    url.closeEdit();
  }
  const missing = detail.error?.status === 400 || detail.error?.status === 404;
  const back = (
    <Button asChild variant="outline" size="sm">
      <Link href={listHref}>{TH_DETAIL.back}</Link>
    </Button>
  );
  let state;
  if (missing) state = <CategoryNotFound listHref={listHref} />;
  else if (detail.error?.status === 401) {
    state = (
      <EmptyState
        title={TH.signInTitle}
        body={thError(401)}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/login">{TH.signIn}</Link>
          </Button>
        }
      />
    );
  } else if (detail.error?.status === 403) {
    state = <AccessDeniedState title={TH.denied} body={thError(403)} action={back} />;
  } else if (detail.error) {
    state = (
      <ErrorState
        title={TH.loadFailed}
        body={TH.loadFailedHint}
        onRetry={detail.retry}
        retryLabel={TH.retry}
      />
    );
  }

  if (!category && !detail.error) return <CategoryDetailLoading assets={url.tab === "assets"} />;

  return (
    <CategoriesFrame updatedAt={detail.updatedAt}>
      <nav aria-label={TH_DETAIL.breadcrumb} className="text-xs">
        <ol className="flex min-w-0 flex-wrap items-center gap-2">
          <li>
            <Link
              href={listHref}
              className="inline-flex min-h-6 items-center rounded-xs text-accent-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {TH.title}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRightIcon className="size-3" />
          </li>
          <li aria-current="page" className="min-w-0 wrap-anywhere text-muted-foreground">
            {category?.name ?? (missing ? TH_DETAIL.missing : TH_DETAIL.tabs)}
          </li>
        </ol>
      </nav>
      {category && !detail.error && (
        <CategoryDetailHeader
          category={category}
          busy={detail.sending || detail.pending}
          sending={detail.sending}
          editButton={editButton}
          feedback={feedback}
          onEdit={() => setEditing(category)}
          onStatus={changeStatus}
        />
      )}
      {detail.failure && (
        <div
          ref={feedback}
          role="alert"
          tabIndex={-1}
          className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-muted px-4 py-3 text-xs focus-visible:outline-2 focus-visible:outline-ring"
        >
          <p className="min-w-0 flex-1 basis-64">{detail.failure.message}</p>
          {detail.failure.status === 401 ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/login">{TH.signIn}</Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={detail.sending || detail.pending}
              onClick={detail.retry}
            >
              {TH_STATUS_CHANGE.reload}
            </Button>
          )}
        </div>
      )}
      <div
        data-category-results
        className="flex min-w-0 flex-col group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:shrink"
      >
        {state ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{missing ? state : <Card>{state}</Card>}</div>
        ) : category && (
          <Tabs
            variant="underline"
            value={url.tab}
            onValueChange={url.setTab}
            className="flex min-h-0 min-w-0 flex-1 flex-col"
            aria-busy={detail.pending || detail.sending}
          >
            <TabsList
              data-category-controls
              aria-label={TH_DETAIL.tabs}
              className="shrink-0 gap-4"
            >
              <TabsTrigger value="overview" className={trigger}>{TH_DETAIL.overview}</TabsTrigger>
              <TabsTrigger value="assets" className={trigger}>
                {TH_DETAIL.assets}
                <span className="rounded-pill bg-muted px-2 py-0.5 text-2xs font-medium tabular-nums group-data-[state=active]/tab:bg-accent">
                  {category.assetCount.toLocaleString("en-GB")}
                </span>
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value="overview"
              className={`@container/category-detail space-y-3 group-data-[bounded=true]/categories-workspace:overflow-y-auto ${panel}`}
            >
              {detail.pending && <p role="status" className="text-xs text-muted-foreground">{TH_DETAIL.refreshing}</p>}
              <CategoryOverviewCards category={category} />
              <CategoryChildrenSection categories={category.children} />
            </TabsContent>
            {/* Hidden, not removed, after it was opened: switching tabs does not read the assets again. */}
            <TabsContent
              value="assets"
              forceMount={assetsOpened || undefined}
              className={`flex flex-col data-[state=inactive]:hidden ${panel}`}
            >
              {assetsOpened && (
                <CategoryAssetsTab
                  context={context}
                  url={url}
                  seeds={firstData?.assets}
                />
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
      {editing && (
        <EditCategoryDialog
          context={context}
          category={editing}
          onClose={closeEdit}
          onLoaded={detail.replace}
          onSaved={(saved) => {
            closeEdit();
            detail.replace(saved);
            toast.success(TH_DETAIL.saved);
            router.refresh();
          }}
          onCheckLatest={() => {
            closeEdit();
            detail.retry();
          }}
          onRestoreFocus={() => editButton.current?.focus({ preventScroll: true })}
        />
      )}
    </CategoriesFrame>
  );
}
