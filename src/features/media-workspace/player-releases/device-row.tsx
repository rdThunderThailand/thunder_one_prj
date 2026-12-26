import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { FleetRow } from "./all-devices-panel";
import { HEALTH, runningVersion } from "./device-detail";
import { formatThaiTime } from "./device-state";
import { StageBar } from "./rollout-bars";
import { BLOCK_REASONS } from "./update-state";

/** One device: what it runs, when it was last seen and where its update stands. The name opens its details. */
export function DeviceRow({ row: { device, state }, chosenVersion, isPicked, isDisabled, onToggle, onOpen, onRetry }: {
  row: FleetRow;
  chosenVersion: string;
  isPicked: boolean;
  isDisabled: boolean;
  onToggle: (ids: string[], isOn: boolean) => void;
  onOpen: (id: string) => void;
  onRetry: (row: FleetRow) => void;
}) {
  const health = HEALTH[device.health];
  const running = runningVersion(device) ?? "ไม่ทราบ";
  const sent = state.bucket === "sent" || state.bucket === "ready" ? state.sent : null;
  const next = state.bucket === "ready" ? chosenVersion : state.bucket === "sent" ? state.sent.version : null;
  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/50">
      {state.bucket === "ready" && (
        <td className="p-3">
          <Checkbox aria-label={`เลือก ${device.name}`} checked={isPicked} disabled={isDisabled} onCheckedChange={(on) => onToggle([device.id], on === true)} />
        </td>
      )}
      <td className="p-3 font-medium">
        <button
          type="button"
          onClick={() => onOpen(device.id)}
          className="cursor-pointer rounded-sm text-left text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {device.name}
        </button>
        {device.active_channel && <span className="block text-xs font-normal text-muted-foreground">{device.active_channel.name}</span>}
      </td>
      <td className="whitespace-nowrap p-3">
        {running}
        {next && next !== running && (
          <>
            <ArrowRightIcon className="mx-1.5 inline-flex h-3 w-3 text-muted-foreground" />
            <span className="sr-only">เป็น </span>
            <span className="font-semibold">{next}</span>
          </>
        )}
      </td>
      <td className="p-3">
        <Badge variant={health.variant}>{health.label}</Badge>
        <span className="block text-xs text-muted-foreground">{formatThaiTime(device.last_heartbeat_at)}</span>
      </td>
      <td className="p-3">
        {state.bucket === "blocked" && <span className="text-muted-foreground">{BLOCK_REASONS[state.reason].label}</span>}
        {state.bucket === "current" && <span className="text-muted-foreground">{running === chosenVersion ? "ใช้เวอร์ชันนี้แล้ว" : "ใหม่กว่าเวอร์ชันที่เลือก"}</span>}
        {state.bucket === "ready" && !sent && <span className="text-muted-foreground">ยังไม่ได้ส่ง</span>}
        {state.bucket === "ready" && sent && (sent.update.tone === "error"
          ? <span className="text-error">อัปเดตเป็น {sent.version} ไม่สำเร็จ</span>
          : <span className="text-muted-foreground">กำลังอัปเดตเป็น {sent.version} อยู่</span>)}
        {state.bucket === "sent" && (
          <div className="grid justify-items-start gap-1">
            <StageBar progress={state.sent.update} />
            {state.sent.update.canRetry && (
              <>
                <Button variant="outline" size="sm" disabled={isDisabled} onClick={() => onRetry({ device, state })}>ลองอีกครั้ง</Button>
                {state.sent.isFollowingGroup && <span className="text-xs text-muted-foreground">ลองแล้วเครื่องนี้จะไม่ตามกลุ่มอัปเดตอีก</span>}
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
