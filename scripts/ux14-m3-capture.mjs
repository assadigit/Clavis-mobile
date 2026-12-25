/**
 * UX Round 14 M3 — the additive seats' AFTER captures (A10 the wrapper, A11
 * the chevron honesty), both themes.
 */
import { execFileSync } from "node:child_process";
const OUT = "/home/z/clavis-mobile/docs/assets";
const BASE = "http://127.0.0.1:5183";
function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/${name}`], { timeout: 60000 });
}
for (const theme of ["light", "dark"]) {
  // A10: the editor's wrapped custom-fields section (fake-item-1 = NO fields —
  // the empty-inside-box fixture; fake-item-4 carries rows).
  ab("open", `${BASE}/?stage=editor&item=fake-item-1${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m3-after-fields-empty-${theme}.png`);
  ab("open", `${BASE}/?stage=editor&item=fake-item-4${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m3-after-fields-rows-${theme}.png`);
  // A11: the library tree (folders/groups chevron honesty).
  ab("open", `${BASE}/?stage=library${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "900");
  shot(`2026-12-25-ux14-m3-after-tree-${theme}.png`);
  // A11: the quick sheet (childless rows without chevrons).
  ab("open", `${BASE}/?stage=recent${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m3-after-sheet-${theme}.png`);
}
console.log("m3 captures done");
