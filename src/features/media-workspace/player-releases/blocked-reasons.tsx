import { Button } from "@/components/ui/Button";
import type { FleetRow } from "./devices-tab";
import { BLOCK_REASONS, type BlockReason } from "./update-state";

/** Why devices cannot update from here, how many, and what has to happen first. */
export function BlockedReasons({ rows, onSee }: { rows: FleetRow[]; onSee: (reason: BlockReason) => void }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-2xl text-left text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            <th className="p-3">เหตุผล</th>
            <th className="p-3">จำนวน</th>
            <th className="p-3">ต้องทำอะไรก่อน</th>
            <th className="p-3"><span className="sr-only">รายชื่อ</span></th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(BLOCK_REASONS) as BlockReason[]).map((reason) => {
            const count = rows.filter(({ state }) => state.bucket === "blocked" && state.reason === reason).length;
            if (count === 0) return null;
            const { label, todo } = BLOCK_REASONS[reason];
            return (
              <tr key={reason} className="border-b border-border last:border-0">
                <th scope="row" className="p-3 font-medium">{label}</th>
                <td className="whitespace-nowrap p-3">{count} เครื่อง</td>
                <td className="p-3 text-muted-foreground">{todo}</td>
                <td className="p-3 text-right">
                  <Button variant="outline" size="sm" aria-label={`ดูเครื่อง: ${label}`} onClick={() => onSee(reason)}>ดูเครื่อง</Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
