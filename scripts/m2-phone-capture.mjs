/**
 * M2 — the mobile spacing/component round's BEFORE/AFTER capture driver
 * (the m1-phone-capture.mjs vehicle cloned and extended per the M2 brief).
 * Usage:
 *
 *   node scripts/m2-phone-capture.mjs before|after
 *
 * Both themes at the pack's 390x844 phone viewport, the harness's own
 * capture discipline (FAKE-only fixtures; the dev controls bar removed via
 * eval before the shot — RNW never forwards data-testid, so the toggle is
 * found by its text, the M1 lesson). Stages chosen for M2's seats:
 *
 *   library   the home tree + tab bar (the row anatomy surface — grip +
 *             chevron cluster, depth indent, the group/member hierarchy)
 *   settings  the settings groups + radio pills + toggles (M2.4) + the
 *             switch family
 *   vaults    the vault switcher rows (the member rows + manage list)
 *   detail    the value card + the member well bound (?item=fake-item-0)
 *   recent    the QuickSheet (the match rows + footer bounds; M2.3's
 *             sheet-row surface)
 *   editor    the editor sheet (the header bound + inputs; ?item=fake-item-4)
 *   newitem   the NewSheet choice rows (border-t between-item seats)
 *   favorites the Favorites tab list (the simple list over EntryRow)
 *   shared    the Shared tab (the duplicates tool home, M2.4's edge seats)
 *
 * The OUT path is ABSOLUTE and derived from this file's own location — the
 * agent-browser daemon's cwd is its own (the a9 lesson).
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SUFFIX = process.argv[2] ?? "";
if (!["before", "after"].includes(SUFFIX)) {
  console.error("usage: node scripts/m2-phone-capture.mjs before|after");
  process.exit(1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "assets");
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", join(OUT, name)], { timeout: 60000 });
}

const stages = [
  ["library", "library", ""],
  ["settings", "settings", ""],
  ["vaults", "vaults", ""],
  ["detail", "detail", "&item=fake-item-0"],
  ["recent", "recent", ""],
  ["editor", "editor", "&item=fake-item-4"],
  ["newitem", "newitem", ""],
  ["favorites", "favoritesview", ""],
  ["shared", "shared", ""],
  ["newsheet", "newsheet", ""],
  ["groupdetail", "groupdetail", ""],
  ["doceditor", "doceditor", ""],
];

ab("set", "viewport", "390", "844");

const results = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    ab(
      "eval",
      // the harness's own chrome: the bottom "Dark · harness" toggle. RNW
      // does not forward the data-testid prop to the DOM, so the button is
      // found by its own text and removed with its fixed wrapper.
      "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
        "Array.from(document.querySelectorAll('span'))" +
        ".filter((s) => (s.textContent || '').includes('harness'))" +
        ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'",
    );
    shot(`2026-12-27-m2-${SUFFIX}-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
