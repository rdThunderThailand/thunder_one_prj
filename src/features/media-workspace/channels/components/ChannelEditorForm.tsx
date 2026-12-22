import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { MonitorIcon } from "@/components/ui/icons";
import { trFor } from "@/features/media-workspace/publications/delivery-copy";
import { useAppLocale } from "@/lib/use-app-locale";
import { ARRANGEMENT_OPTIONS, arrangementLabelTh } from "../display-config";
import { canvasResolutionFor, withAutoMappedScreens, withoutPlayer, type CreateChannelDraft } from "../create-wizard-state";
import type { ChannelPlayerCandidate } from "../player-candidates";
import type { BlockingProgram, ChannelLocationOption, ChannelOutputKind } from "../types";
import { OutputMappingTable } from "./create-wizard/OutputMappingTable";
import { PlayerPickerField } from "./create-wizard/PlayerPickerField";
import { ResolutionField, TotalResolution } from "./ResolutionField";

export const fieldClasses =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30";

const OUTPUT_KIND_LABEL: Record<ChannelOutputKind, string> = {
  screen: "Screen (Digital Signage)",
  tv: "TV (Television)",
  kiosk: "Kiosk (Interactive)",
};

export function EditorSection({
  number,
  title,
  subtitle,
  children,
}: {
  number: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {number}
        </span>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ChannelEditorForm({
  draft,
  locations,
  candidates,
  candidatesLoading,
  nameError,
  excludeChannelId,
  allowNoPlayer,
  allowNoResolution,
  blockingPrograms,
  isPlayerLocked,
  onChange,
  onRefreshCandidates,
}: {
  draft: CreateChannelDraft;
  locations: ChannelLocationOption[];
  candidates: ChannelPlayerCandidate[];
  candidatesLoading: boolean;
  nameError?: string;
  excludeChannelId: string;
  /** "No player yet" is offered unless the Channel is Active (ADR 0122 rule 4). */
  allowNoPlayer: boolean;
  /** "Not set" is offered only while the saved Channel has no resolution. */
  allowNoResolution: boolean;
  /** Live or scheduled Programs that use this Channel. */
  blockingPrograms: BlockingProgram[];
  /** Those Programs lock the Player, unless the Channel has none (ADR 0122 rule 5). */
  isPlayerLocked: boolean;
  onChange: (next: CreateChannelDraft) => void;
  onRefreshCandidates: () => void;
}) {
  const selectedPlayer = candidates.find((candidate) => candidate.id === draft.playerId) ?? null;
  const canvas = canvasResolutionFor(draft);
  const tr = trFor(useAppLocale());

  return (
    <div className="space-y-4">
      <EditorSection number={1} title="Basic Information" subtitle="Tell us about this channel.">
        <div className="grid gap-4 md:grid-cols-[128px_minmax(0,1fr)] md:items-center">
          <label htmlFor="channel-name" className="text-sm font-medium text-muted-foreground">Channel Name <span className="text-error">*</span></label>
          <div>
            <input
              id="channel-name"
              value={draft.name}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
              className={`${fieldClasses} ${nameError ? "border-error focus:border-error" : ""}`}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "channel-name-error" : undefined}
            />
            {nameError && <p id="channel-name-error" className="mt-1 text-xs text-error">{nameError}</p>}
          </div>

          <label htmlFor="channel-output-kind" className="text-sm font-medium text-muted-foreground">Type <span className="text-error">*</span></label>
          <select
            id="channel-output-kind"
            value={draft.outputKind}
            onChange={(event) => onChange({ ...draft, outputKind: event.target.value as ChannelOutputKind })}
            className={fieldClasses}
          >
            {Object.entries(OUTPUT_KIND_LABEL).map(([kind, label]) => (
              <option key={kind} value={kind}>{label}</option>
            ))}
          </select>

          <label htmlFor="channel-location" className="text-sm font-medium text-muted-foreground">Location</label>
          <select
            id="channel-location"
            value={draft.locationId ?? ""}
            onChange={(event) => onChange({ ...draft, locationId: event.target.value || null })}
            className={fieldClasses}
          >
            <option value="">No location</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{location.name}</option>
            ))}
          </select>

          <label htmlFor="channel-description" className="self-start pt-2 text-sm font-medium text-muted-foreground">Description</label>
          <div>
            <textarea
              id="channel-description"
              value={draft.description}
              maxLength={300}
              rows={3}
              onChange={(event) => onChange({ ...draft, description: event.target.value })}
              className={`${fieldClasses} resize-y`}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">{draft.description.length}/300</p>
          </div>
        </div>
      </EditorSection>

      <EditorSection number={2} title={tr("การตั้งค่าจอ", "Display Configuration")} subtitle={tr("ตั้งรูปแบบและความละเอียดจอของ Channel นี้", "Set the screen layout and resolution for this channel.")}>
        <fieldset>
          <legend className="text-sm font-medium text-muted-foreground">{tr("รูปแบบจอ", "Screen Mode")}</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(["single", "multi"] as const).map((mode) => {
              const selected = draft.displayMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange(withAutoMappedScreens({ ...draft, displayMode: mode }))}
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                    selected
                      ? "border-primary bg-accent text-primary"
                      : "border-border text-muted-foreground hover:border-border"
                  }`}
                >
                  <span className={`h-4 w-4 rounded-full border-2 ${selected ? "border-primary bg-primary shadow-[inset_0_0_0_3px_white]" : "border-border"}`} />
                  <span>
                    <span className="block text-sm font-semibold">{mode === "single" ? tr("จอเดียว", "Single-screen") : tr("หลายจอ", "Multi-screen")}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{mode === "single" ? tr("หนึ่งจอ หนึ่งช่องสัญญาณภาพ", "One screen, one output") : tr("หลายจอรวมเป็น Channel เดียว", "Multiple screens, one channel")}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ResolutionField
            draft={draft}
            player={selectedPlayer}
            allowNotSet={allowNoResolution}
            fieldClasses={fieldClasses}
            onChange={onChange}
          />
          {draft.displayMode === "multi" ? (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-muted-foreground">
              {tr("การจัดเรียง", "Arrangement")}
              <select
                value={draft.arrangementKey}
                onChange={(event) => onChange(withAutoMappedScreens({ ...draft, arrangementKey: event.target.value }))}
                className={fieldClasses}
              >
                {ARRANGEMENT_OPTIONS.map((option) => (
                  <option key={option.key} value={option.key}>{tr(arrangementLabelTh(option), option.label)}</option>
                ))}
              </select>
            </label>
          ) : (
            <div className="self-start rounded-lg bg-muted px-3 py-2.5">
              <p className="text-xs font-medium text-muted-foreground">{tr("ความละเอียดรวม", "Total Resolution")}</p>
              <p className="mt-1 text-sm font-semibold text-foreground"><TotalResolution draft={draft} canvas={canvas} /></p>
            </div>
          )}
        </div>
        {draft.displayMode === "multi" && (
          <div className="mt-3 rounded-lg bg-muted px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground">{tr("ความละเอียดรวม", "Total Resolution")}</p>
            <p className="mt-1 text-sm font-semibold text-foreground"><TotalResolution draft={draft} canvas={canvas} /></p>
          </div>
        )}
      </EditorSection>

      <EditorSection number={3} title="Player & Output Mapping" subtitle="Assign the Player device and configure each screen output.">
        {blockingPrograms.length > 0 && (
          <p role="status" className="mb-3 rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm text-foreground">
            {isPlayerLocked
              ? "Player is locked while these Programs are live or scheduled: "
              : "This Channel has no Player. After you save a new one, open these Programs and republish them: "}
            {blockingPrograms.map((program, index) => (
              <span key={program.id}>
                {index > 0 && ", "}
                <Link href={`/media-workspace/program/${program.id}`} className="font-medium text-primary underline">
                  {program.name}
                </Link>
              </span>
            ))}
            {isPlayerLocked && ". Cancel them or wait for them to end."}
          </p>
        )}
        <PlayerPickerField
          candidates={candidates}
          selectedId={draft.playerId}
          loading={candidatesLoading}
          excludeChannelId={excludeChannelId}
          allowNone={allowNoPlayer}
          disabled={isPlayerLocked}
          onSelect={(candidate) => onChange({ ...draft, playerId: candidate.id })}
          onClear={() => onChange(withoutPlayer(draft))}
          onRefresh={onRefreshCandidates}
        />
        {selectedPlayer && (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
            <span className="text-muted-foreground">{selectedPlayer.model ?? selectedPlayer.code}</span>
            <Badge color={selectedPlayer.health === "online" ? "green" : "zinc"}>
              {selectedPlayer.health[0]!.toUpperCase() + selectedPlayer.health.slice(1)}
            </Badge>
          </div>
        )}
        {draft.screens.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MonitorIcon className="h-4 w-4 text-primary" />
              Screen Outputs
            </p>
            <OutputMappingTable screens={draft.screens} onChange={(screens) => onChange({ ...draft, screens })} />
          </div>
        )}
      </EditorSection>
    </div>
  );
}
