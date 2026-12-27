/**
 * M4 — the FULL-matrix capture driver (the pack's M4 brief, the finish
 * round): the required screenshot matrix over the FAKE-only harness.
 *
 *   node scripts/m4-phone-capture.mjs main   — 19 stages × both themes at 390×844 (en)
 *   node scripts/m4-phone-capture.mjs small   — the same 19 stages at 360×740 (the small supported phone)
 *   node scripts/m4-phone-capture.mjs rtl     — the same 19 stages in fa (?locale=fa, 390×844)
 *
 * The matrix (the brief's required rows): the main list with groups +
 * entries (library); the empty state (emptytab — recentview?empty=1, the
 * §159/§161 art + words); the item detail/editor (detail/editor/newitem/
 * doceditor/groupdetail); settings/appearance (settings); success,
 * warning and destructive feedback (toastsuccess/notice/confirm — the M4
 * stages the harness added this round); switches + selected states
 * (settings' switches + radio pills, vaults' active row, tabbar's active
 * tab); light/dark (every stage × both themes); en/fa (the rtl walk);
 * BOTH viewports (main + small); keyboard visible/hidden (kbeditor — the
 * newitem form with the name input focused + typed FAKE text, the §166
 * recorded approximation: the soft keyboard is device-side).
 *
 * The M3 discipline holds: the harness chrome removed per shot (the full
 * eval — RNW never forwards data-testid, the button is found by its
 * text), every capture verified non-blank by scripts/m4-verify-captures.mjs,
 * FAKE-only fixtures, nothing shipped.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const MODE = process.argv[2] ?? "";
if (!["main", "small", "rtl"].includes(MODE)) {
  console.error("usage: node scripts/m4-phone-capture.mjs main|small|rtl");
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

/* the M4 stage list — the FULL required matrix. The 13 M3 stages carry
 * the A/B against the M3 set (scripts/m4-verify-captures.mjs); the six
 * new seats (emptytab/search/toastsuccess/notice/confirm/kbeditor) are
 * M4's own, no prior. */
const MAIN_STAGES = [
  ["library", "library", ""],
  ["emptytab", "recentview", "&empty=1"],
  ["detail", "detail", "&item=fake-item-0"],
  ["editor", "editor", "&item=fake-item-4"],
  ["newitem", "newitem", ""],
  ["settings", "settings", ""],
  ["vaults", "vaults", ""],
  ["shared", "shared", ""],
  ["recent", "recent", ""],
  ["favorites", "favoritesview", ""],
  ["newsheet", "newsheet", ""],
  ["groupdetail", "groupdetail", ""],
  ["doceditor", "doceditor", ""],
  ["tabbar", "tabbar", ""],
  ["search", "recent", ""],
  ["toastsuccess", "toastsuccess", ""],
  ["notice", "notice", ""],
  ["confirm", "confirm", ""],
  ["kbeditor", "newitem", ""],
];

const CFG = {
  main: { stages: MAIN_STAGES, view: [390, 844], themes: ["light", "dark"], tag: "m4" },
  small: { stages: MAIN_STAGES, view: [360, 740], themes: ["light", "dark"], tag: "m4-small" },
  rtl: { stages: MAIN_STAGES, view: [390, 844], themes: ["light", "dark"], tag: "m4-rtl" },
}[MODE];

ab("set", "viewport", String(CFG.view[0]), String(CFG.view[1]));

const results = [];
for (const theme of CFG.themes) {
  for (const [name, stage, extra] of CFG.stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}${MODE === "rtl" ? "&locale=fa" : ""}`);
    ab("wait", "1200");
    if (name === "search") {
      /* the searched sheet with a real query (the §136 keystroke lesson) */
      ab("keyboard", "type", "FAKE");
      ab("wait", "600");
    }
    if (name === "kbeditor") {
      /* the keyboard approximation (§166's recorded boundary): the name
       * input engaged — focused + typed FAKE text + caret; the soft
       * keyboard itself is device-side (RN default avoidance). */
      ab("eval", "document.querySelector('input')?.focus(); 'focused'");
      ab("wait", "200");
      ab("keyboard", "type", "FAKE kbd note");
      ab("wait", "400");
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
