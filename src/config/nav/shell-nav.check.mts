/** Run (Node 24+, repository root): node src/config/nav/shell-nav.check.mts */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = process.cwd();
const require = createRequire(pathToFileURL(resolve(root, "package.json")));
const { registerHooks } = require("node:module");
const ts = require("typescript");
const src = pathToFileURL(resolve(root, "src")).href;
process.env.ASSET_WORKSPACE_MVP = "1";

// Loads the project's .tsx and "@/" imports, which Node cannot do by itself.
registerHooks({
  resolve(specifier: string, context: { parentURL?: string }, next: (specifier: string, context: { parentURL?: string }) => unknown) {
    let path: string | undefined;
    if (specifier.startsWith("@/")) path = resolve(root, "src", specifier.slice(2));
    else if (specifier.startsWith(".") && context.parentURL?.startsWith(src)) path = fileURLToPath(new URL(specifier, context.parentURL));
    if (path && !extname(path)) {
      const suffix = [".tsx", ".ts", "/index.tsx", "/index.ts"].find((candidate) => existsSync(path + candidate));
      if (suffix) return next(pathToFileURL(path + suffix).href, context);
    }
    return next(specifier, context);
  },
  load(url: string, context: unknown, next: (url: string, context: unknown) => unknown) {
    if (!url.startsWith(src) || !/\.tsx?$/.test(url)) return next(url, context);
    const source = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    }).outputText;
    return { format: "module", shortCircuit: true, source };
  },
});

const shell = await import(pathToFileURL(resolve(root, "src/config/nav/shell.tsx")).href);
const { APPS } = await import(pathToFileURL(resolve(root, "src/config/apps.tsx")).href);

// Every App and the account settings keep their own chrome.
for (const app of APPS) {
  assert.equal(shell.isPlatformShellRoute(app.basePath), false, app.id);
  assert.equal(shell.isPlatformShellRoute(`${app.basePath}/any/page`), false, app.id);
}
assert.equal(shell.isPlatformShellRoute("/profile"), false);
assert.equal(shell.isPlatformShellRoute("/account-security"), false);
for (const path of ["/", "/mission-control", "/mission-control/approvals", "/my-work", "/work-space", "/governance"]) {
  assert.equal(shell.isPlatformShellRoute(path), true, path);
}

// No link to a page that does not exist.
type Item = { label: string; href?: string };
for (const item of shell.shellNavItems as Item[]) {
  if (item.href) assert.ok(["", "/(home)"].some((group) => existsSync(resolve(root, `src/app/(dashboard)/(shell)${item.href}${group}/page.tsx`))), item.href);
}

assert.equal(shell.resolveShellTitle("/mission-control/reports"), "หน้าแรก");
assert.equal(shell.resolveShellTitle("/governance"), "Governance");

const labels = (ids: string[], allowed: string[] | null) =>
  (shell.resolveRecentWorkspaces(ids, allowed) as Item[]).map((workspace) => workspace.label);
assert.deepEqual(labels([], null), []);
assert.deepEqual(labels(["removed-app", "people", "thunder-care"], null), ["People Workspace", "ThunderCare"]);
assert.deepEqual(labels(["people", "media-workspace"], ["media-workspace"]), ["Media Workspace"]);
assert.deepEqual(labels(["asset-workspace", "asset-intelligence"], null), ["Asset Workspace", "Asset Intelligence"]);
assert.equal(labels(["media-workspace", "people", "thunder-care", "lead-approval"], null).length, 3);

console.log("shell-nav: ok");
