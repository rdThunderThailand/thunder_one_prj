"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/Dialog";
import { PlusIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/lovable/label";
import { registerDevice } from "./actions";
import { NOT_SURE_REGISTERED, thaiError } from "./device-detail";
import { DeviceTokenSection } from "./device-token-section";

/** Adds a device to a tenant and hands over its token. "เพิ่มเครื่อง" on this page means the update group, so this one says register. */
export function RegisterDeviceDialog({ tenants }: { tenants: { id: string; name: string }[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState<{ id: string; name: string } | null>(null);

  function changeOpen(next: boolean) {
    if (isSaving) return;
    // The device may have been saved after all. Not sooner: with the connection down, a refresh reloads the page and the message is lost.
    if (error) router.refresh();
    setIsOpen(next);
    setError("");
    setRegistered(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (field: string) => String(form.get(field) ?? "").trim();
    const name = text("name");
    setIsSaving(true);
    setError("");
    const result = await registerDevice(text("tenant"), { name, serialNumber: text("serial"), macAddress: text("mac") })
      .catch(() => ({ error: NOT_SURE_REGISTERED }));
    setIsSaving(false);
    if ("error" in result) {
      setError(thaiError(result.error));
      return;
    }
    setRegistered({ id: result.data.id, name });
    router.refresh();
  }

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <PlusIcon className="h-4 w-4" />
          ลงทะเบียนเครื่องใหม่
        </Button>
      </DialogTrigger>
      <DialogContent>
        {registered ? (
          <>
            <DialogHeader>
              <DialogTitle>ลงทะเบียน {registered.name} แล้ว</DialogTitle>
              <DialogDescription>
                คัดลอก Token ไปใส่ใน Player ที่เครื่องนั้น จนกว่าจะเชื่อมต่อครั้งแรก เครื่องจะอยู่ในช่อง &quot;ยังอัปเดตไม่ได้&quot; เปิดดู Token ทีหลังได้โดยกดชื่อเครื่อง
              </DialogDescription>
            </DialogHeader>
            <DeviceTokenSection assetId={registered.id} canRotate={false} />
            <DialogFooter>
              <Button onClick={() => changeOpen(false)}>เสร็จแล้ว</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>ลงทะเบียนเครื่องใหม่</DialogTitle>
              <DialogDescription>สร้างจอใหม่ใน Tenant ที่เลือก แล้วรับ Token ไปใส่ใน Player</DialogDescription>
            </DialogHeader>
            <form onSubmit={save} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="new-device-tenant">Tenant</Label>
                <select
                  id="new-device-tenant"
                  name="tenant"
                  required
                  defaultValue=""
                  disabled={isSaving}
                  className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <option value="" disabled>เลือก Tenant</option>
                  {tenants.toSorted((a, b) => a.name.localeCompare(b.name, "th")).map(({ id, name }) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-device-name">ชื่อเครื่อง</Label>
                <Input id="new-device-name" name="name" maxLength={255} pattern=".*\S.*" title="ใส่ชื่อเครื่อง" required disabled={isSaving} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-device-serial">Serial number (ไม่บังคับ)</Label>
                <Input id="new-device-serial" name="serial" maxLength={255} disabled={isSaving} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-device-mac">MAC address (ไม่บังคับ)</Label>
                <Input id="new-device-mac" name="mac" maxLength={255} placeholder="AA:BB:CC:DD:EE:FF" disabled={isSaving} />
              </div>
              {error && <p role="alert" className="text-sm text-error">{error}</p>}
              <DialogFooter className="gap-2 sm:space-x-0">
                <Button type="button" variant="outline" disabled={isSaving} onClick={() => changeOpen(false)}>ยกเลิก</Button>
                <Button type="submit" disabled={isSaving}>{isSaving ? "กำลังลงทะเบียน…" : "ลงทะเบียน"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
