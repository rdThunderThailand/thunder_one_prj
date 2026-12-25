import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";
import { cloneElement, createElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Exercise the real feature JSX and simple approved primitives. Browser/focus/layout remain separate checks.
const require = createRequire(import.meta.url);
type Props = Record<string, unknown> & { children?: ReactNode };
type Component = (props: Props) => ReactElement;
const button: Component = ({ children, asChild, ...props }) => {
  delete props.variant;
  delete props.size;
  return asChild ? cloneElement(children as ReactElement, props) : createElement("button", props, children);
};
const ui = new URL("../../../../components/ui/", import.meta.url);
const modules = new Map<string, Record<string, unknown>>();
function load(url: URL): Record<string, unknown> {
  if (modules.has(url.href)) return modules.get(url.href)!;
  const exports: Record<string, unknown> = {};
  modules.set(url.href, exports);
  const code = ts.transpileModule(readFileSync(url, "utf8"), { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  vm.runInNewContext(code, { exports, Date, setTimeout, clearTimeout, require: (id: string) => {
    if (id === "next/link") return { default: (props: Props) => createElement("a", props, props.children) };
    if (id.endsWith("/button")) return { Button: button };
    if (id.endsWith("/icons")) return Object.fromEntries(["XIcon", "PlusIcon", "ChevronLeftIcon", "ChevronRightIcon",
      "BoxIcon", "LockIcon", "SearchIcon", "AlertCircleIcon", "RefreshIcon"].map((key) => [key, () => createElement("span", { "aria-hidden": true })]));
    // Shared ui components import `cn` since dev's component consolidation (PR #387).
    if (id === "@/lib/utils") return load(new URL("../../../../lib/utils.ts", import.meta.url));
    if (id.startsWith("@/components/ui/")) return load(new URL(`${id.split("/").at(-1)}.tsx`, ui));
    if (id.startsWith("../../domain/")) return require(fileURLToPath(new URL(`${id}.ts`, url)));
    if (id.startsWith(".")) return load(new URL(`${id}.tsx`, url));
    return require(id);
  } });
  return exports;
}
const { AssignmentsHistoryPanel } = load(new URL("./AssignmentsHistoryPanel.tsx", import.meta.url));
const { AssignmentEventPill, AssignmentHistoryCondition, AssignmentHistoryPerson } = load(new URL("./AssignmentsHistoryValues.tsx", import.meta.url));
const render = (entry: unknown, props = {}) => renderToStaticMarkup(createElement(entry as Component, props));
const id = "c1111111-1111-1111-1111-111111111111";
const event = { id, action: "Return", at: "2026-11-10T01:00:00Z", asset: { id, name: "Laptop One", assetTag: "AST-001" },
  from: { id, type: "person", name: "Jane Doe", avatarUrl: "https://images.example/avatar.jpg" }, to: null,
  performedBy: null, location: null, condition: "Good", reason: "backfill", evidence: [] };
for (const fallback of ["Unassigned", "System", "—"]) {
  assert.equal(render(AssignmentHistoryPerson, { person: null, fallback }), `<span>${fallback}</span>`);
  assert.equal(render(AssignmentHistoryPerson, { person: { name: null, avatarUrl: null }, fallback }), `<span>${fallback}</span>`);
}
const initials = render(AssignmentHistoryPerson, { person: { name: "Jane Doe", avatarUrl: null } });
assert.match(initials, /JD/);
assert.match(initials, /rounded-full/);
const photo = render(AssignmentHistoryPerson, { person: event.from });
assert.match(photo, /images.example\/avatar.jpg/);
assert.match(render(AssignmentEventPill, { action: "Return" }), /bg-muted[^>]*whitespace-nowrap[^>]*>Return<\/span>/);
assert.match(render(AssignmentEventPill, { action: "Assign" }), />Assignment<\/span>/);
assert.match(render(AssignmentHistoryCondition, { condition: "Good" }), /whitespace-nowrap[^>]*>Good<\/span>/);
assert.equal(render(AssignmentHistoryCondition, { condition: null }), "<span>—</span>");
const email = "long.assignment.email@example.test";
const longName = render(AssignmentHistoryPerson, { person: { name: email, avatarUrl: null } });
assert.ok(longName.includes(`title="${email}"`));
assert.match(longName, /class="min-w-0 truncate font-semibold text-foreground"/);
assert.ok(longName.includes(`>${email}</span>`));
assert.doesNotMatch(longName, /wrap-anywhere/);
const panelProps = { event, expiresAt: "2099-11-10T02:00:00Z", onClose() {}, onRefresh() {}, refreshing: false };
const panel = render(AssignmentsHistoryPanel, panelProps);
const labels = ["Assignment Event Details", "Date &amp; Time", "Performed By", "From Custodian", "To Custodian", "Location",
  "Return Condition", "Notes / Reason", "Evidence", "Related Information", "Asset Name", "Asset Tag"];
let last = -1;
for (const label of labels) {
  const position = panel.indexOf(label);
  assert.ok(position > last, `Panel field order: ${label}`);
  last = position;
}
assert.match(panel, /Close event details/);
assert.match(panel, /data-list-aside="true" role="complementary"/);
assert.match(panel, /rounded-xl border border-border bg-card shadow-panel/);
assert.match(panel, /group-data-\[bounded=true\]\/list-viewport:overflow-y-auto/);
assert.doesNotMatch(panel, /sticky top-0|self-start|overflow-x-auto/);
assert.match(panel, /No evidence attached\./);
assert.match(panel, /Return Condition<\/dt><dd[^>]*><span[^>]*>Good<\/span>/);
for (const row of [
  { ...event, action: "Assign" },
  { ...event, action: "Transfer" },
  { ...event, condition: null },
]) {
  const details = render(AssignmentsHistoryPanel, { ...panelProps, event: row });
  assert.match(details, /Return Condition<\/dt><dd[^>]*><span>—<\/span>/);
}
assert.doesNotMatch(panel, new RegExp(id));
assert.doesNotMatch(panel, /Asset ID|Category|Transaction ID|backfill/);
const file = { fileId: id, filename: "handover.pdf", mimeType: "application/pdf", sizeBytes: 10,
  uploadedAt: event.at, url: "https://files.example/evidence" };
const linked = render(AssignmentsHistoryPanel, { ...panelProps, event: { ...event, evidence: [file] } });
assert.match(linked, /href="https:\/\/files.example\/evidence"/);
const unavailable = render(AssignmentsHistoryPanel, { ...panelProps, event: { ...event, evidence: [{ ...file, url: null }] } });
assert.match(unavailable, /File unavailable\. Refresh history to try again\./);
assert.doesNotMatch(unavailable, /<a\b[^>]*href=/);
const expired = render(AssignmentsHistoryPanel, { ...panelProps, expiresAt: "2020-01-01T00:00:00Z", event: { ...event, evidence: [file] } });
assert.match(expired, /File links have expired\. Refresh history to download\./);
assert.doesNotMatch(expired, /<a\b[^>]*href=/);
console.log("History names, event and condition labels, panel order, return condition, hidden ids and evidence render checks passed");
