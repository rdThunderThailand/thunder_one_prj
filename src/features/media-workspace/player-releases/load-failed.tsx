"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

/** Says which lists are missing: counting devices from half of the data would be wrong. */
export function LoadFailed({ names }: { names: string[] }) {
  const router = useRouter();
  return (
    <section className="grid justify-items-start gap-3 rounded-xl border border-border bg-card p-6">
      <p role="alert">โหลด{names.join(", ")}ไม่สำเร็จ</p>
      <Button variant="outline" onClick={() => router.refresh()}>ลองอีกครั้ง</Button>
    </section>
  );
}
