/**
 * capture-redesign-interact.mjs — the INTERACTIVE redesign capture driver
 * (dev-only, UNSHIPPED — the harness family). capture-redesign.mjs opens a
 * URL and shoots; this one CLICKS first — the surfaces that live behind a
 * tap (the sort sheet, the reorder mode) were never stageable, and Phase 2
 * of the redesign owns both.
 *
 *   node capture-redesign-interact.mjs --out <dir> --tag <tag> [--w 393] [--h 873]
 *
 * Shots (each verified non-blank, harness chrome stripped):
 *   <tag>-home-<theme>.png           the restyled toolbar + floating New
 *   <tag>-sortsheet-<theme>.png      home + the sort sheet (Reorder row in)
 *   <tag>-reorder-<theme>.png        reorder mode: grips + Done, no Copy
 * Plus the "about 7 rows visible" measurement for SPEC §4.1's done-when.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? def : argv[i + 1];
}
const OUT = arg("out");
const TAG = arg("tag");
if (!OUT || !TAG) {
  console.error("usage: capture-redesign-interact.mjs --out <dir> --tag <tag> [--w] [--h]");
  process.exit(1);
}
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const LOCALE = arg("locale", "en");
/* The click targets speak the app's own strings — the fa run passes the fa
 * twins (the aria-labels swap with the locale). */
const SORT_LABEL = arg("sort-label", LOCALE === "fa" ? "مرتب‌سازی" : "Sort");
const REORDER_LABEL = arg("reorder-label", LOCALE === "fa" ? "تغییر ترتیب" : "Reorder");
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 90000 });
}
function nonBlank(file) {
  const out = execFileSync(
    "python3",
    ["-I", "-c",
      "import sys;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert('L');s=ImageStat.Stat(im);c=Image.open(sys.argv[1]).convert('RGB').getcolors(maxcolors=1<<24);print(f'{s.stddev[0]:.1f} {len(c)}')",
      file],
    { encoding: "utf8", timeout: 30000 },
  ).trim();
  const [sd, colors] = out.split(" ").map(Number);
  return { sd, colors, size: statSync(file).size };
}
function stripChrome() {
  ab(
    "eval",
    `(() => { const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); }; ` +
      `document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip); ` +
      /* The belt-and-braces twin (capture-redesign.mjs's own rule): a React
       * re-render can re-insert the bar's label span after the toggle's
       * removal — strip by text too. */
      `Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness')).forEach(strip); ` +
      /* The harness's browser root grows with the FlatList's full content
       * (the page scrolls; the device never does — the screen IS the
       * viewport). Pin the app root to the viewport height so the floating
       * New / Done button and every below-the-fold truth render like the
       * phone. */
      `const root = document.querySelector('#root > div'); if (root) { root.style.height = '${H}px'; root.style.overflow = 'hidden'; } ` +
      `return 'ok'; })()`,
  );
}
function openHome(theme) {
  ab("open", `${BASE}/?stage=library${theme === "dark" ? "&theme=dark" : ""}${LOCALE === "fa" ? "&locale=fa" : ""}`);
  ab("wait", "1500");
  stripChrome();
}

mkdirSync(OUT, { recursive: true });
ab("set", "viewport", String(W), String(H));
const results = [];

for (const theme of ["light", "dark"]) {
  // 1. the plain home shot
  openHome(theme);
  let file = join(OUT, `${TAG}-home-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
  ab("screenshot", file);
  let m = nonBlank(file);
  results.push(`${m.sd > 2 && m.size > 5000 ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${m.sd.toFixed(1)} bytes=${m.size}`);

  // 2. the sort sheet (click the toolbar's Sort button)
  openHome(theme);
  ab("click", `[aria-label="${SORT_LABEL}"]`);
  ab("wait", "600");
  file = join(OUT, `${TAG}-sortsheet-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
  ab("screenshot", file);
  m = nonBlank(file);
  results.push(`${m.sd > 2 && m.size > 5000 ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${m.sd.toFixed(1)} bytes=${m.size}`);

  // 3. reorder mode (Sort -> Reorder): grips + Done, copy hidden
  openHome(theme);
  ab("click", `[aria-label="${SORT_LABEL}"]`);
  ab("wait", "400");
  ab("click", `[aria-label="${REORDER_LABEL}"]`);
  ab("wait", "700");
  file = join(OUT, `${TAG}-reorder-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
  ab("screenshot", file);
  m = nonBlank(file);
  results.push(`${m.sd > 2 && m.size > 5000 ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${m.sd.toFixed(1)} bytes=${m.size}`);
}

// The SPEC §4.1 measurement: rows visible on a 393×873 home.
openHome("light");
const measure = ab(
  "eval",
  `(() => {
    const vw = ${W}; const vh = ${H};
    const rows = Array.from(document.querySelectorAll('[role="button"]'))
      .filter((b) => { const r = b.getBoundingClientRect(); return r.height > 60 && r.height < 100 && r.width > vw * 0.8; });
    const visible = rows.filter((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= vh; });
    return JSON.stringify({ rowLikeButtons: rows.length, fullyVisible: visible.length });
  })()`,
);
console.log(`row measurement @${W}x${H}: ${measure}`);

console.log(results.join("\n"));
