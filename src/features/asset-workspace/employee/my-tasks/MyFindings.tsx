// My Findings on one task (AC-019): the caller's own Mismatch, Not Found and Unexpected results and their state.
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "../../components/asset-profile/ProfileParts";
import { FINDING_LABEL, type Findings } from "../../domain/inventory";
import { FINDING_STATE_TONE } from "../../domain/status-tone";

/** `null` = the findings read failed. */
export function MyFindings({ findings }: { findings: Findings | null }) {
  return (
    <section
      aria-labelledby="my-findings"
      className="space-y-2"
    >
      <h2
        id="my-findings"
        className="text-sm font-semibold text-foreground"
      >
        My Findings
      </h2>
      <Card className="p-4">
        {findings === null ? (
          <p className="text-sm text-error">Couldn&apos;t load your findings.</p>
        ) : findings.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No findings. Mismatch, Not Found and Unexpected results show here.</p>
        ) : (
          <ul className="divide-y divide-border">
            {findings.data.map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm"
              >
                <span className="min-w-40 flex-1 wrap-anywhere">
                  {f.asset ? `${f.asset.name} (${f.asset.assetTag})` : f.unexpectedIdentifier ?? "—"}
                </span>
                <span className="text-muted-foreground">{FINDING_LABEL[f.type]}</span>
                <span className="text-xs text-muted-foreground">{formatDateTime(f.reportedAt)}</span>
                <Badge
                  variant="pill"
                  color={FINDING_STATE_TONE[f.resolutionState]}
                  className="capitalize"
                >
                  {f.resolutionState}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
