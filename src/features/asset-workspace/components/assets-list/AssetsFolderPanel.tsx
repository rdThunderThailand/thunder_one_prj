"use client";

import { Suspense, use, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/lovable/button";
import { BuildingIcon, FolderIcon, RefreshIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import {
  ALL_ASSIGNED, FOLDER_TABS, folderUpdates, hasFolderFilter, openFolderId, type Folder, type FolderList, type FolderSeeds, type FolderTab,
} from "../../domain/asset-folders";
import type { AssetsListUrlState } from "../../hooks/use-assets-list-url";
import { TH } from "./assets-th";

const PANEL = "hidden w-70 shrink-0 flex-col rounded-lg border border-border bg-card p-4 shadow-panel transition-[box-shadow,border-color] duration-200 hover:border-foreground/20 hover:shadow-float focus-within:border-foreground/20 focus-within:shadow-float lg:flex group-data-[bounded=false]/assets-workspace:max-h-144";
const NO_COUNTS = Promise.resolve(null);
const number = new Intl.NumberFormat("en-GB");

/** From 1024px: folders beside the list; below it the filter bar has the same filters. A folder is the list's own URL filter, so links, Back and the filter bar agree. */
export function AssetsFolderPanel({ url, tab, seeds }: { url: AssetsListUrlState; tab: FolderTab; seeds?: FolderSeeds }) {
  return (
    <section aria-label={TH.folders} className={PANEL}>
      <Tabs
        variant="underline"
        value={tab}
        // Looking at another tab keeps the page the list is on.
        onValueChange={(next) => url.set({ tab: next, page: url.get("page") })}
        className="flex min-h-0 flex-1 flex-col gap-2"
      >
        <TabsList aria-label={TH.folders} className="shrink-0 gap-4 border-b-0">
          {FOLDER_TABS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-xs border-b-0 px-0 py-0 leading-6 font-normal data-[state=active]:font-semibold"
            >
              {TH.folderTabs[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {FOLDER_TABS.map((value) => (
          <TabsContent
            key={value}
            value={value}
            className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto pt-0 focus-visible:ring-inset focus-visible:ring-offset-0"
          >
            <Suspense fallback={<FolderRowsLoading />}>
              <FolderRows tab={value} url={url} counts={seeds?.[value] ?? NO_COUNTS} />
            </Suspense>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}

function FolderRows({ tab, url, counts }: { tab: FolderTab; url: AssetsListUrlState; counts: Promise<FolderList | null> }) {
  const list = use(counts);
  if (!list) return <FolderRowsFailed />;
  const openId = openFolderId(tab, url.get);
  const open = (folder: Pick<Folder, "id" | "type"> | null) => url.set(folderUpdates(tab, folder, url.get));
  const row = (folder: Folder, icon: ReactNode) => (
    <FolderRow key={folder.id} name={folder.name} count={folder.count} open={folder.id === openId} icon={icon} onOpen={() => open(folder)} />
  );
  const custodians = tab === "custodians";
  const units = list.folders.filter((folder) => folder.type === "org_unit");
  const people = list.folders.filter((folder) => folder.type === "person");

  return (
    <div className="space-y-0.5">
      <FolderRow
        name={custodians ? TH.allAssigned : TH.allAssets}
        count={list.total}
        open={custodians ? openId === ALL_ASSIGNED : !hasFolderFilter(url.get)}
        icon={<FolderIcon className="size-4 shrink-0" />}
        onOpen={() => open(custodians ? { id: ALL_ASSIGNED } : null)}
      />
      {!custodians && list.folders.map((folder) => row(folder, <FolderIcon className="size-4 shrink-0" />))}
      {units.length > 0 && <GroupLabel>{TH.orgUnits}</GroupLabel>}
      {units.map((unit) => row(unit, <BuildingIcon className="size-4 shrink-0" />))}
      {people.length > 0 && <GroupLabel>{TH.people}</GroupLabel>}
      {people.map((person) => row(person, <Avatar name={person.name} size={20} />))}
      {list.folders.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">{TH.noFolders[tab]}</p>}
    </div>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return <h3 className="px-2 pt-2 pb-0.5 text-2xs leading-4.5 font-bold text-muted-foreground">{children}</h3>;
}

function FolderRow({ name, count, open, icon, onOpen }: { name: string; count: number; open: boolean; icon: ReactNode; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-current={open ? "true" : undefined}
      onClick={onOpen}
      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs leading-5 text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${open ? "bg-accent" : "hover:bg-muted"}`}
    >
      {icon}
      <span title={name} className={`min-w-0 flex-1 truncate ${open ? "font-semibold text-primary" : ""}`}>{name}</span>
      <span className="shrink-0 tabular-nums text-muted-foreground">{number.format(count)}</span>
    </button>
  );
}

/** The browser cannot read the counts itself, so a retry asks the server page again. */
function FolderRowsFailed() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="alert" className="space-y-2 px-2 py-3 text-xs text-muted-foreground">
      <p className="font-semibold text-foreground">{TH.foldersFailed}</p>
      <p>{TH.foldersFailedHint}</p>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
        <RefreshIcon aria-hidden="true" className="size-3" />
        {pending ? TH.retrying : TH.retry}
      </Button>
    </div>
  );
}

function FolderRowsLoading() {
  return (
    <div role="status" aria-label={TH.foldersLoading} className="space-y-0.5">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex h-8 items-center gap-2 px-2 motion-reduce:[&_*]:animate-none">
          <Skeleton className="size-4 shrink-0" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="ml-auto h-3 w-6" />
        </div>
      ))}
    </div>
  );
}

/** Same frame as the panel, for the route loading screen. */
export function AssetsFolderPanelLoading() {
  return (
    <div className={`${PANEL} gap-2`}>
      <div className="flex gap-4">
        <Skeleton className="h-6 w-14" />
        <Skeleton className="h-6 w-11" />
        <Skeleton className="h-6 w-9" />
      </div>
      <FolderRowsLoading />
    </div>
  );
}
