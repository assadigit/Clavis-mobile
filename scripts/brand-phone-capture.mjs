/**
 * The brand icon pack round — phone BEFORE/AFTER capture driver
 * (scripts/r6-phone-capture.mjs pattern). Usage:
 *   node scripts/brand-phone-capture.mjs before|after
 * Stages (the round's three seats, both themes):
 *   recent    the QuickSheet rows (fake-item-0 Gmail + fake-item-6 Steam)
 *   detail    ItemDetail of the Gmail row (?item=fake-item-0)
 *   group     GroupDetail of the Deploy set (brand:gitlab tile + members)
 *   editor    the editor's icon trigger (?item=fake-item-0, the brand draft)
 * The picker's Brands tab is captured ad hoc (it needs the tap walk).
 */
import { execFileSync } from "node:child_process";

const SUFFIX = process.argv[2] ?? "before";
if (!["before", "after"].includes(SUFFIX)) {
  console.error("usage: node scripts/brand-phone-capture.mjs before|after");
  process.exit(1);
}
const OUT = "/home/z/my-project/repos/Clavis-mobile/docs/assets";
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
  ["editor", "editor", "&item=fake-item-0"],
];

const results = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "700");
    shot(`2026-12-24-brand-${SUFFIX}-phone-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
