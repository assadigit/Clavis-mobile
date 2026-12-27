/**
 * M3 — the capture battery's driver (the m2-phone-capture.mjs vehicle with
 * M3's stage list — the REAL shared stage included). Three walks:
 *
 *   node scripts/m3-phone-capture.mjs main    — 12 stages × both themes at 390×844 (the M3 set)
 *   node scripts/m3-phone-capture.mjs small    — the 360×740 small-device walk (the D28 census's visual twin)
 *   node scripts/m3-phone-capture.mjs rtl     — the ?locale=fa walk (the Farsi strings + shaped numerals + the §120 mirror, the seats this round touches)
 *
 * FAKE-only fixtures, the harness chrome removed per shot, every capture
 * verified non-blank by the session driver (the M2 discipline).
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const MODE = process.argv[2] ?? "";
if (!["main", "small", "rtl"].includes(MODE)) {
  console.error("usage: node scripts/m3-phone-capture.mjs main|small|rtl");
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

/* the M3 stage list — the M2 family with the REAL shared stage (the M2
 * 'shared' shots were the Unknown-stage placeholder, the M3.1 finding) */
const MAIN_STAGES = [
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
/* the RTL walk — the seats the round touches with locale-sensitive text */
const RTL_STAGES = [
  ["library", "library", ""],
  ["settings", "settings", ""],
  ["detail", "detail", "&item=fake-item-0"],
  ["editor", "editor", "&item=fake-item-4"],
  ["doceditor", "doceditor", ""],
  ["tabbar", "tabbar", ""],
  ["shared", "shared", ""],
  ["quicksearch", "recent", ""],
];
const SMALL_STAGES = [
  ["library", "library", ""],
  ["settings", "settings", ""],
  ["detail", "detail", "&item=fake-item-0"],
  ["recent", "recent", ""],
  ["doceditor", "doceditor", ""],
  ["tabbar", "tabbar", ""],
];

const CFG = {
  main: { stages: MAIN_STAGES, view: [390, 844], themes: ["light", "dark"], tag: "m3" },
  small: { stages: SMALL_STAGES, view: [360, 740], themes: ["light", "dark"], tag: "m3-small" },
  rtl: { stages: RTL_STAGES, view: [390, 844], themes: ["light", "dark"], tag: "m3-rtl" },
}[MODE];

ab("set", "viewport", String(CFG.view[0]), String(CFG.view[1]));

const results = [];
for (const theme of CFG.themes) {
  for (const [name, stage, extra] of CFG.stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}${MODE === "rtl" ? "&locale=fa" : ""}`);
    ab("wait", "1200");
    if (name === "quicksearch") {
      /* the searched sheet with a real query (the §136 keystroke lesson) */
      ab("keyboard", "type", "FAKE");
      ab("wait", "600");
    }
    ab(
      "eval",
      "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
        "Array.from(document.querySelectorAll('span'))" +
        ".filter((s) => (s.textContent || '').includes('harness'))" +
        ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'",
    );
    shot(`2026-12-27-${CFG.tag}-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
