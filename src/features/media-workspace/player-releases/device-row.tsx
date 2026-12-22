import { Badge } from "@/components/ui/Badge";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { canvasOutputSummary, parseScreenCanvas } from "../channels/canvas-output";
import { BlockerDialog } from "./blocker-dialog";
import { HEALTH, updateOf } from "./device-detail";
import { formatThaiTime, osOf, pilotBlocker, resolveVersion, type FleetDevice } from "./device-state";
import { StageBar } from "./rollout-bars";

const SOURCE: Record<string, string> = { "device record": "จากข้อมูลเครื่อง", "update check": "จากการเช็คอัปเดต", "update report": "จากรายงานอัปเดต" };

/** One line of All devices. The name opens the device's details. */
export function DeviceRow({ device, isPicked, isDisabled, onToggle, onOpen }: {
  device: FleetDevice;
  isPicked: boolean;
  isDisabled: boolean;
  onToggle: (id: string, isOn: boolean) => void;
  onOpen: (id: string) => void;
}) {
  const blocker = pilotBlocker(device);
  const resolved = resolveVersion(device);
  const health = HEALTH[device.health];
  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/50">
      <td className="p-3">
        <Checkbox
          aria-label={blocker ? `เลือก ${device.name} ไม่ได้: ${blocker.reason}` : `เลือก ${device.name}`}
          title={blocker?.reason}
          checked={isPicked}
          disabled={isDisabled || blocker !== null}
          onCheckedChange={(next) => onToggle(device.id, next === true)}
        />
      </td>
      <td className="p-3 font-medium">
        <button
          type="button"
          onClick={() => onOpen(device.id)}
          className="cursor-pointer rounded-sm text-left text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {device.name}
        </button>
      </td>
      <td className="p-3">{device.tenant_name ?? "—"}</td>
      <td className="p-3">{device.active_channel?.name ?? "—"}</td>
      <td className="p-3">{osOf(device) ?? "—"}</td>
      <td className="p-3">
        {resolved ? <>{resolved.version}<span className="block text-xs text-muted-foreground">{SOURCE[resolved.source]}</span></> : "ไม่ทราบ"}
      </td>
      <td className="p-3">
        <StageBar progress={updateOf(device)} />
      </td>
      <td className="p-3">
        <Badge variant={health.variant}>{health.label}</Badge>
        <span className="block text-xs text-muted-foreground">{formatThaiTime(device.last_heartbeat_at)}</span>
      </td>
      <td className="p-3">{canvasOutputSummary(parseScreenCanvas(device.canvas), (th) => th)}</td>
      <td className="p-3">
        {device.ring ? (
          <Badge variant="info">อยู่ในกลุ่มอัปเดต</Badge>
        ) : blocker ? (
          <BlockerDialog device={device} blocker={blocker} />
        ) : (
          "—"
        )}
      </td>
    </tr>
  );
}
