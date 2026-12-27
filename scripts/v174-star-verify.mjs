#!/usr/bin/env node
/**
 * §174 M3 — the detail star's FILLED state, verified live in the harness:
 * open the FAKE GitHub token's detail, tap the star, capture the flip in
 * place (both themes), then re-open to confirm persistence (the harness's
 * real Store + Service round-trip). Usage: node scripts/v174-star-verify.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const OUT = "docs/assets/2026-12-27-v174";
const BASE = "http://127.0.0.1:5183";
mkdirSync(OUT, { recursive: true });

function ab(...args) {
  return execFileSync("agent-browser", args, { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  ab("screenshot", `${OUT}/after-${name}.png`);
  console.log("saved", name);
}

execFileSync("agent-browser", ["set", "viewport", "390", "844"], { timeout: 60000 });

for (const theme of ["light", "dark"]) {
  ab("open", `${BASE}/?stage=detail${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "900");
  /* the star's a11y label — the detail's own Favorite action */
  const tap = ab("find", "role", "button", "click", "--name", theme === "dark" ? "Favorite" : "Favorite").trim();
  console.log(theme, "tap:", tap);
  ab("wait", "600");
  shot(`star-tapped-${theme}`);
  /* leave + return: the pinned flag persists through the real store */
  ab("open", `${BASE}/?stage=library${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "600");
  ab("open", `${BASE}/?stage=detail${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "900");
  shot(`star-reopened-${theme}`);
}
console.log("done");
