"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileTextIcon as FileText, PlusIcon, UploadIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/layout/PageHeader";
import { NoAccess } from "@/components/ui/NoAccess";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { classifyApiError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { cn } from "@/lib/utils";
import { LibraryPagination, LibraryRowsSkeleton } from "../../content-library/LibraryChrome";
import { LibraryShell } from "../../content-library/LibraryShell";
import { fetchChannelGroupOptions, fetchChannels } from "../../channels/services/channels-api";
import {
  cancelPublication,
  deletePublication,
  droppedGroupsMessage,
  duplicatePublication,
  fetchTags,
} from "../services/publications-api";
import { trFor } from "../delivery-copy";
import { usePublicationsList } from "../hooks/usePublicationsList";
import type { PublicationListItem, PublicationListParams } from "../types";
import { PublicationKpiCards } from "./PublicationKpiCards";
import {
  DEFAULT_FILTERS,
  PublicationsFilterBar,
  type FilterOptions,
  type ListFilters,
} from "./PublicationsFilterBar";
import { CONFIRM_COPY, CONFIRM_COPY_TH } from "./edit/confirm-copy";
import { PublicationsTable } from "./PublicationsTable";

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

type Pending = { action: "delete" | "end"; item: PublicationListItem };

function toParams(filters: ListFilters, search: string, page: number): PublicationListParams {
  const [targetKind, targetId] = filters.target.split(":");
  return {
    display_status: filters.status === "all" ? undefined : (filters.status as PublicationListParams["display_status"]),
    channel_id: targetKind === "channel" ? targetId : undefined,
    group_id: targetKind === "group" ? targetId : undefined,
    tag_id: filters.tag === "all" ? undefined : filters.tag,
    search,
    sort: filters.sort,
    page,
    limit: PAGE_SIZE,
  };
}

export function PublicationsListPage() {
  const router = useRouter();
  const locale = useAppLocale();
  const tr = trFor(locale);
  const confirmCopy = locale === "th" ? CONFIRM_COPY_TH : CONFIRM_COPY;
  const [filters, setFilters] = useState<ListFilters>(DEFAULT_FILTERS);
  // The box updates `filters.search` at once; the request follows it after a pause.
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [options, setOptions] = useState<FilterOptions>({ channels: [], groups: [], tags: [] });

  const [pending, setPending] = useState<Pending | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const params = useMemo(() => toParams(filters, search, page), [filters, search, page]);
  const { data, error, isLoading } = usePublicationsList(params, reloadToken, setPage);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(filters.search);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([fetchChannels(), fetchChannelGroupOptions(), fetchTags()]).then(
      ([channels, groups, tags]) => {
        if (!alive) return;
        // A failed option list only narrows the dropdown; the table still works.
        setOptions({
          channels: channels.status === "fulfilled" ? channels.value : [],
          groups: groups.status === "fulfilled" ? groups.value : [],
          tags: tags.status === "fulfilled" ? tags.value : [],
        });
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const createLabel = tr("สร้าง Program", "Create Program");
  const isFiltered =
    filters.search.trim() !== "" || filters.status !== DEFAULT_FILTERS.status || filters.target !== "all" || filters.tag !== "all";

  const handleFilterChange = (patch: Partial<ListFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    if (!("search" in patch)) setPage(1);
  };

  const runAction = async (item: PublicationListItem, work: () => Promise<void>, fallback: string) => {
    try {
      setBusyId(item.id);
      setActionError(null);
      await work();
    } catch (err) {
      setActionError(classifyApiError(err, fallback).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleAction = (action: "duplicate" | "delete" | "end", item: PublicationListItem) => {
    if (action !== "duplicate") {
      setPending({ action, item });
      return;
    }
    void runAction(
      item,
      async () => {
        const res = await duplicatePublication(item.id);
        const dropped = droppedGroupsMessage(res.dropped_groups, tr);
        if (dropped) toast.warning(dropped);
        router.push(`/media-workspace/program/create?id=${res.publication_id}`);
      },
      tr("ทำสำเนาไม่สำเร็จ", "Could not duplicate the Program"),
    );
  };

  const confirmPending = () => {
    if (!pending) return;
    const { action, item } = pending;
    setPending(null);
    void runAction(
      item,
      async () => {
        await (action === "delete" ? deletePublication(item.id) : cancelPublication(item.id));
        setReloadToken((n) => n + 1);
      },
      action === "delete" ? tr("ลบไม่สำเร็จ", "Could not delete the Program") : tr("จบ Program ไม่สำเร็จ", "Could not end the Program"),
    );
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearch("");
    setPage(1);
  };

  const renderBody = () => {
    if (error) {
      return error.kind === "forbidden" ? (
        <NoAccess message={error.message} />
      ) : (
        <ErrorState
          title={tr("โหลด Program ไม่สำเร็จ", "Could not load Programs")}
          description={error.message}
          action={<Button variant="outline" size="sm" onClick={() => setReloadToken((n) => n + 1)}>{tr("ลองอีกครั้ง", "Try again")}</Button>}
        />
      );
    }
    if (isLoading && !data) return <LibraryRowsSkeleton />;
    if (!data || data.publications.length === 0) {
      return (
        <EmptyState
          icon={FileText}
          title={isFiltered ? tr("ไม่พบ Program ที่ตรงกับตัวกรอง", "No Programs match the filters") : tr("ยังไม่มี Program", "No Programs yet")}
          detail={isFiltered ? tr("ลองเปลี่ยนหรือล้างตัวกรอง", "Change or clear the filters") : tr("สร้าง Program แรกเพื่อเริ่มออกอากาศ", "Create the first Program to start airing")}
          action={
            isFiltered ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>{tr("ล้างตัวกรอง", "Clear filters")}</Button>
            ) : (
              <Link href="/media-workspace/program/create" className={buttonVariants({ size: "sm" })}>{createLabel}</Link>
            )
          }
        />
      );
    }
    return (
      <div className={cn(isLoading && "opacity-60 transition-opacity")}>
        <PublicationsTable rows={data.publications} locale={locale} busyId={busyId} onAction={handleAction} />
        <LibraryPagination
          page={page}
          totalPages={Math.max(1, Math.ceil(data.total / PAGE_SIZE))}
          total={data.total}
          pageSize={PAGE_SIZE}
          onPage={setPage}
          itemLabel={tr("Program", "programs")}
          locale={locale}
        />
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Programs"
        subtitle={tr("จัดการและตั้งเวลา Program บนทุก Channel", "Manage and schedule programs across your channels.")}
        titleInTopbar
        actions={
          <>
            <Button variant="outline" size="sm" disabled title={tr("เร็วๆ นี้", "Coming soon")}>
              <UploadIcon className="h-3.5 w-3.5" />
              {tr("นำเข้า Program", "Import Program")}
            </Button>
            <Link href="/media-workspace/program/create" className={buttonVariants({ size: "sm" })}>
              <PlusIcon className="h-3.5 w-3.5" />
              {createLabel}
            </Link>
          </>
        }
      />

      <PublicationKpiCards counts={data?.counts_by_status ?? null} locale={locale} />

      <LibraryShell
        toolbar={<PublicationsFilterBar value={filters} options={options} locale={locale} onChange={handleFilterChange} />}
        title={tr("Program ทั้งหมด", "All Programs")}
        meta={data ? tr(`${data.total.toLocaleString()} Program`, `${data.total.toLocaleString()} ${data.total === 1 ? "program" : "programs"}`) : "…"}
      >
        {actionError && <p className="mb-3 text-2xs text-error">{actionError}</p>}
        {renderBody()}
      </LibraryShell>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending && confirmCopy[pending.action].title}</AlertDialogTitle>
            <AlertDialogDescription>
              {pending && `${pending.item.name} — ${confirmCopy[pending.action].body}`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tr("ยกเลิก", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmPending}
              className="bg-error text-error-foreground hover:bg-error/90"
            >
              {pending && confirmCopy[pending.action].action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
