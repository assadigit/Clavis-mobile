/**
 * UX Round 14 — phone BEFORE/AFTER capture driver (the r6-phone-capture.mjs
 * pattern). Usage: node scripts/ux14-phone-capture.mjs before|after
 * Stages (the round's seats, both themes):
 *   recent    the QuickSheet rows (the copy box + the chevron seats)
 *   detail    ItemDetail of the Gmail row (the header identity + the value
 *             card + the copy button) — ?item=fake-item-0
 *   group     GroupDetail of the Deploy set (the member rows' copy boxes)
 *   editor    EditorSheet editing the Postal code (?item=fake-item-4)
 *   library   LibraryHome — the tree (A11's chevron seats)
 */
import { execFileSync } from "node:child_process";

const SUFFIX = process.argv[2] ?? "before";
if (!["before", "after"].includes(SUFFIX)) {
  console.error("usage: node scripts/ux14-phone-capture.mjs before|after");
  process.exit(1);
}
const OUT = "/home/z/clavis-mobile/docs/assets";
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/${name}`], { timeout: 60000 });
}

const stages = [
  ["recent", "recent", ""],
  ["detail", "detail", "&item=fake-item-0"],
  ["group", "group", ""],
  ["editor", "editor", "&item=fake-item-4"],
  ["library", "library", ""],
];

const results = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "700");
    shot(`2026-12-25-ux14-${SUFFIX}-phone-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
