/**
 * UX Round 16 — the BEFORE capture driver (the spec's opening step 2:
 * captures of every named surface BEFORE any code — the audit-first
 * convention).
 *
 *   node scripts/ux16-before-capture.mjs main   — the named surfaces × both themes at 390×844
 *   node scripts/ux16-before-capture.mjs small  — the geometry-sensitive seats at 360×740
 *
 * The surfaces (the spec's own list): the Library tree + rows, the tab
 * bar, the item/group/document details, the editors (item + document),
 * the rich-doc toolbar, the Recent page, the pickers. The picker rows tap
 * the REAL avatar tile (the A8 seat) through agent-browser's click — the
 * editor stage opens, the tile's press opens the level, the shot captures
 * the level the owner reports broken on device.
 *
 * The M3/M4 discipline holds: the harness chrome removed per shot, every
 * capture verified non-blank by scripts/m4-verify-captures.mjs, FAKE-only
 * fixtures, nothing shipped.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const MODE = process.argv[2] ?? "";
if (!["main", "small"].includes(MODE)) {
  console.error("usage: node scripts/ux16-before-capture.mjs main|small");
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
function stripChrome() {
  ab(
    "eval",
    "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
      "Array.from(document.querySelectorAll('span'))" +
      ".filter((s) => (s.textContent || '').includes('harness'))" +
      ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'",
  );
}

/* the named surfaces. main = every surface both themes at 390; small = the
 * geometry-sensitive seats (the tree, the details, the editors, the
 * toolbar, the Recent page) at 360. `tap` rows click the avatar tile after
 * load (the picker levels — the A8 seat). */
const MAIN_STAGES = [
  ["library", "library", ""],
  ["tabbar", "tabbar", ""],
  ["detail", "detail", "&item=fake-item-2"],
  ["detailmasked", "detail", "&item=fake-item-0"],
  ["groupdetail", "groupdetail", ""],
  ["docdetail", "docdetail", ""],
  ["docdetailrich", "docdetail", "&doc=fake-doc-group-2"],
  ["editor", "editor", "&item=fake-item-4"],
  ["newitem", "newitem", ""],
  ["doceditor", "doceditor", ""],
  ["recentview", "recentview", ""],
  ["favoritesview", "favoritesview", ""],
  ["picker", "editor", "&item=fake-item-4", "tap"],
];

const CFG = {
  main: { stages: MAIN_STAGES, view: [390, 844], themes: ["light", "dark"], tag: "ux16-before" },
  small: { stages: MAIN_STAGES, view: [360, 740], themes: ["light", "dark"], tag: "ux16-before-small" },
}[MODE];

ab("set", "viewport", String(CFG.view[0]), String(CFG.view[1]));

const results = [];
for (const theme of CFG.themes) {
  for (const [name, stage, extra, tap] of CFG.stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    if (tap === "tap") {
      /* the A8 seat: the editor's own avatar tile (the "Pick an emoji"
       * aria-label on the default emoji side) — a REAL tap through the
       * browser, exactly the gesture the owner reports dead on device. */
      ab(
        "eval",
        "(() => { const el = document.querySelector('[aria-label=\"Pick an emoji\"]'); if (el) { el.click(); return 'clicked'; } return 'NOT FOUND'; })()",
      );
      ab("wait", "800");
    }
    stripChrome();
    shot(`2026-12-28-${CFG.tag}-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
