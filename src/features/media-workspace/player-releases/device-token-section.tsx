"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CopyIcon, EyeIcon, EyeOffIcon } from "@/components/ui/icons";
import { requestDeviceToken } from "./actions";
import { thaiError } from "./device-detail";

/** The Player's credential. Core audits every read, so it is fetched only when someone shows or copies it, and dropped when hidden. */
export function DeviceTokenSection({ assetId, canRotate = true }: {
  assetId: string;
  /** False for a device that was only just added: nothing uses its token yet. */
  canRotate?: boolean;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function request(action: "reveal" | "rotate") {
    setIsBusy(true);
    setError(null);
    setNotice(null);
    const result = await requestDeviceToken(assetId, action);
    setIsBusy(false);
    if ("error" in result) {
      setError(thaiError(result.error));
      return null;
    }
    return result.data.token;
  }

  async function toggle() {
    if (token) setToken(null);
    else setToken(await request("reveal"));
  }

  async function copy() {
    const value = token ?? (await request("reveal"));
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setNotice("คัดลอกแล้ว");
    } catch {
      setError("เบราว์เซอร์ไม่ให้คัดลอก กดแสดง Token แล้วคัดลอกเอง");
    }
  }

  async function rotate() {
    const value = await request("rotate");
    setIsConfirming(false);
    if (!value) return;
    setToken(value);
    setNotice("ออก Token ใหม่แล้ว คัดลอกไปใส่ที่เครื่องเพื่อให้ Player เชื่อมต่ออีกครั้ง");
  }

  return (
    <section className="grid gap-3" aria-labelledby="device-token-title">
      <div>
        <h3 id="device-token-title" className="text-sm font-semibold">Device Token</h3>
        <p className="text-sm text-muted-foreground">Player ใช้ Token นี้ยืนยันตัวตน ใครมี Token นี้จะสวมเป็นเครื่องนี้ได้</p>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-muted p-2">
        <code className="min-w-0 flex-1 break-all px-1 text-sm">{token ?? "••••••••••••••••••••••••"}</code>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isBusy}
          aria-label={token ? "ซ่อน Token" : "แสดง Token"}
          onClick={() => void toggle()}
        >
          {token ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isBusy}
          aria-label="คัดลอก Token"
          onClick={() => void copy()}
        >
          <CopyIcon className="h-4 w-4" />
        </Button>
      </div>
      {notice && <p role="status" className="text-sm text-success">{notice}</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      {isConfirming ? (
        <div ref={(box) => box?.scrollIntoView({ block: "nearest" })} className="grid gap-3 rounded-lg border border-error/30 bg-error-muted p-3" role="group" aria-label="ยืนยันยกเลิก Token">
          <p className="text-sm font-semibold">ยกเลิก Token นี้?</p>
          <p className="text-sm">Player จะไม่ได้รับคอนเทนต์ใหม่จนกว่าจะใส่ Token ใหม่ที่เครื่อง Token เดิมใช้ไม่ได้ทันทีและกู้คืนไม่ได้</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={isBusy} onClick={() => setIsConfirming(false)}>ไม่ยกเลิก</Button>
            <Button variant="destructive" disabled={isBusy} onClick={() => void rotate()}>
              {isBusy ? "กำลังออก Token…" : "ยกเลิกและออก Token ใหม่"}
            </Button>
          </div>
        </div>
      ) : canRotate && (
        <Button variant="outline" className="justify-self-start text-error" disabled={isBusy} onClick={() => setIsConfirming(true)}>
          ยกเลิก Token
        </Button>
      )}
    </section>
  );
}
