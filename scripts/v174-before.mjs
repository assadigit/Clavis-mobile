#!/usr/bin/env node
/**
 * §174 (the v0.46.0 device report round) — the BEFORE captures for every
 * UI-changing ask, on the harness's own baseline (the round's own vehicle:
 * same stages, both themes, 390×844). Usage: node scripts/v174-before.mjs
 * Saves to docs/assets/2026-12-27-v174/before-<stage>-<theme>.png
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const OUT = "docs/assets/2026-12-27-v174";
const BASE = "http://127.0.0.1:5183";

function ab() {}

function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/before-${name}.png`], { timeout: 60000 });
  console.log("saved", name);
}
function openStage(stage, theme, extra = "") {
  execFileSync("agent-browser", ["open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`], { timeout: 60000 });
  execFileSync("agent-browser", ["wait", "900"], { timeout: 60000 });
}

mkdirSync(OUT, { recursive: true });
execFileSync("agent-browser", ["set", "viewport", "390", "844"], { timeout: 60000 });

/* P1 — the detail star (the outline glyph, the pre-fix state). */
for (const theme of ["light", "dark"]) {
  openStage("detail", theme);
  shot(`detail-star-${theme}`);
}

/* P4 — the rich toolbar's compact one-row (pre-fix). */
for (const theme of ["light", "dark"]) {
  openStage("doceditor", theme, "&doc=fake-doc-group-2");
  shot(`doceditor-toolbar-${theme}`);
}

/* P5 — the pickers (the emoji level via the editor's avatar). */
for (const theme of ["light"]) {
  openStage("editor", theme);
  shot(`editor-before-${theme}`);
}

/* P6 — the tree's spacing (pre-fix). */
for (const theme of ["light", "dark"]) {
  openStage("library", theme);
  shot(`tree-spacing-${theme}`);
}

/* P8/P9 — the item form (value gate + the field rows, pre-fix). */
for (const theme of ["light"]) {
  openStage("editor", theme, "&item=fake-item-4");
  shot(`item-fields-${theme}`);
}
console.log("done");
