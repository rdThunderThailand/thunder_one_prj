import { Skeleton } from "@/components/ui/Skeleton";

export function AddCategoryLoading() {
  return (
    <div role="status" aria-label="กำลังโหลดข้อมูลหมวดหมู่" className="space-y-4">
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}
