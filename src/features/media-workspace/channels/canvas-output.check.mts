/**
 * Runnable check for the canvas output picker (CU-14ynqxzq8at):
 *
 *     node src/features/media-workspace/channels/canvas-output.check.mts
 */
import assert from "node:assert/strict";
import {
  canvasDraftErrors,
  canvasOutputSummary,
  canvasOverflowWarning,
  canvasRequestFor,
  draftFromCanvas,
  parseCanvasSize,
  parseScreenCanvas,
} from "./canvas-output.ts";

const DISPLAY2 = "\\\\.\\DISPLAY2";
const block = {
  output: { display_device_name: DISPLAY2, x_px: 25, y_px: 30, updated_at: "2026-12-18T03:00:00Z" },
  supported: true,
  local_override: false,
  displays: [
    { device_name: "\\\\.\\DISPLAY1", is_primary: true, x_px: 0, y_px: 0, width_px: 1920, height_px: 1080 },
    { device_name: DISPLAY2, is_primary: false, x_px: 1920, y_px: 0, width_px: 1280, height_px: 1024 },
    { device_name: "", is_primary: false, x_px: 0, y_px: 0, width_px: 1, height_px: 1 },
    { device_name: "bad", is_primary: false, x_px: 0, y_px: 0, width_px: 0, height_px: 10 },
  ],
};

// Parsing: a Core without the block gives undefined (UI hides the section); bad displays are dropped.
assert.equal(parseScreenCanvas(undefined), undefined);
assert.equal(parseScreenCanvas([]), undefined);
const canvas = parseScreenCanvas(block)!;
assert.equal(canvas.displays.length, 2);
assert.equal(canvas.output?.x_px, 25);
assert.deepEqual(parseScreenCanvas({ output: null, supported: "true" }), { output: null, supported: false, local_override: false, displays: [] });
assert.equal(parseScreenCanvas({ output: { display_device_name: 3, x_px: 0, y_px: 0 } })!.output, null);

// Draft from what is saved.
assert.deepEqual(draftFromCanvas(undefined), { target: "auto", displayName: "", x: "0", y: "0" });
assert.deepEqual(draftFromCanvas(canvas), { target: "display", displayName: DISPLAY2, x: "25", y: "30" });
assert.equal(draftFromCanvas({ ...canvas, output: { display_device_name: null, x_px: -5, y_px: 0, updated_at: null } }).target, "desktop");

// Validation: whole int32 numbers only; a display must be chosen; auto never errors.
const draft = draftFromCanvas(canvas);
assert.deepEqual(canvasDraftErrors(draft), {});
assert.deepEqual(canvasDraftErrors({ ...draft, target: "auto", x: "abc" }), {});
assert.deepEqual(Object.keys(canvasDraftErrors({ ...draft, x: "1.5", y: "" })), ["x", "y"]);
assert.deepEqual(Object.keys(canvasDraftErrors({ ...draft, x: "2147483648" })), ["x"]);
assert.deepEqual(canvasDraftErrors({ ...draft, x: "-2147483648", y: " 7 " }), {});
assert.deepEqual(Object.keys(canvasDraftErrors({ ...draft, displayName: "  " })), ["display"]);
assert.deepEqual(Object.keys(canvasDraftErrors({ ...draft, displayName: "x".repeat(129) })), ["display"]);

// Requests: nothing changed → none; auto with a saved value → clear; auto with nothing saved → none.
assert.deepEqual(canvasRequestFor(canvas, draft), { kind: "none" });
assert.deepEqual(canvasRequestFor(canvas, { ...draft, target: "auto" }), { kind: "clear" });
assert.deepEqual(canvasRequestFor(parseScreenCanvas({ output: null }), { ...draft, target: "auto" }), { kind: "none" });
assert.deepEqual(canvasRequestFor(canvas, { ...draft, x: "0" }), { kind: "set", body: { display_device_name: DISPLAY2, x_px: 0, y_px: 30 } });
assert.deepEqual(canvasRequestFor(undefined, { target: "desktop", displayName: DISPLAY2, x: "-1920", y: "0" }), {
  kind: "set",
  body: { display_device_name: null, x_px: -1920, y_px: 0 },
});

// Read-only summary.
assert.equal(canvasOutputSummary(undefined), "–");
assert.equal(canvasOutputSummary(canvas), `${DISPLAY2} (25, 30)`);
assert.equal(canvasOutputSummary({ ...canvas, output: null }), "Automatic");
assert.equal(canvasOutputSummary({ ...canvas, local_override: true }), `${DISPLAY2} (25, 30) · overridden at the device`);
assert.equal(canvasOutputSummary({ ...canvas, output: { ...canvas.output!, display_device_name: "primary" } }), "Primary display (25, 30)");
assert.equal(canvasOutputSummary({ ...canvas, output: { ...canvas.output!, display_device_name: "PRIMARY" } }), "Primary display (25, 30)");
assert.equal(canvasOutputSummary({ ...canvas, output: { ...canvas.output!, display_device_name: null } }), "Virtual desktop (25, 30)");

// Overflow advice (never blocks Save).
const size = parseCanvasSize("1920x1080");
assert.deepEqual(size, { width: 1920, height: 1080 });
assert.equal(parseCanvasSize(null), null);
assert.match(canvasOverflowWarning(canvas, { ...draft, x: "0", y: "0" }, size)!, /runs past the edge/);
assert.equal(canvasOverflowWarning(canvas, { ...draft, x: "0", y: "0" }, { width: 1280, height: 1024 }), null);
assert.match(canvasOverflowWarning(canvas, { ...draft, x: "-1" }, null)!, /outside/);
assert.match(canvasOverflowWarning(canvas, { ...draft, displayName: "\\\\.\\DISPLAY9" }, null)!, /not in the displays/);
assert.equal(canvasOverflowWarning(canvas, { ...draft, displayName: "primary", x: "0", y: "0" }, size), null);
assert.equal(canvasOverflowWarning(canvas, { ...draft, target: "desktop" }, size), null);

console.log("canvas-output.check: ok");
