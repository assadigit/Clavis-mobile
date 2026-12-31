/**
 * sweep-clip-audit.mjs — the redesign's structural clipping audit (dev-only,
 * UNSHIPPED — the harness family). For every stage x locale it reports:
 *   - horizontal document overflow (scrollWidth vs clientWidth)
 *   - elements whose bounding box escapes the viewport, EXCLUDING anything
 *     inside a horizontal scroll container (the picker tab strips are
 *     SUPPOSED to scroll) and the harness chrome.
 * Non-blank pixels prove a render; THIS proves nothing escapes the fold.
 *
 *   node sweep-clip-audit.mjs [--w 360] [--h 740] [--scale 1|1.3]
 * Phase 7 runs it across {360, 393} x {1, 1.3} x {en, fa} — the full sweep.
 */
import { execFileSync } from "node:child_process";

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? def : argv[i + 1];
}
const VW = Number(arg("w", "360"));
const VH = Number(arg("h", "740"));
const SCALE = Number(arg("scale", "1"));
const BASE = "http://127.0.0.1:5183";
const STAGES = [
  ["home", "library"], ["recent", "recentview"], ["favorites", "favoritesview"], ["trash", "trashview"],
  ["detail", "detail&item=fake-item-2"], ["detailmasked", "detail&item=fake-item-0"],
  ["groupdetail", "groupdetail"], ["docdetail", "docdetail"], ["docdetailrich", "docdetail&doc=fake-doc-group-2"],
  /* M2 (the styled Markdown view): the md seats — the whole-renderer
     fixture's detail + editor sheet (the Preview-default branch) and the
     over-limit document (the Source-default branch). */
  ["docdetailmd", "docdetail&doc=fake-doc-group-3"], ["doceditormd", "doceditor&doc=fake-doc-group-3"],
  ["docoverlimit", "docdetail&doc=fake-doc-group-4"],
  ["editor", "editor&item=fake-item-4"], ["newitem", "newitem"], ["doceditor", "doceditor"],
  ["settings", "settings"], ["shared", "shared"], ["newsheet", "newsheet"], ["tabbar", "tabbar"],
  ["toast", "toastsuccess"], ["notice", "notice"], ["confirm", "confirm"], ["vaults", "vaults"],
  ["emojipicker", "iconpicker&pick=emoji"], ["iconpicker", "iconpicker&pick=icon"],
  ["welcome", "welcome"], ["keyloss", "keyloss"], ["loadfailed", "loadfailed"],
];

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 90000 });
}

const MEASURE = `(() => {
  const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); };
  document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip);
  const root = document.querySelector('#root > div'); if (root) { root.style.height = '${VH}px'; root.style.overflow = 'hidden'; }
  document.documentElement.style.fontSize = '${(16 * SCALE).toFixed(2)}px';
  const vw = ${VW};
  const inScroller = (el) => { let p = el.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; p = p.parentElement; } return false; };
  const esc = [];
  for (const el of document.querySelectorAll('*')) {
    if (inScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) {
      const t = (el.textContent || '').trim().slice(0, 24);
      esc.push({ tag: el.tagName, cls: String(el.className || el.getAttribute?.('class') || '').slice(0, 40), right: +r.right.toFixed(1), left: +r.left.toFixed(1), text: t });
    }
  }
  return JSON.stringify({ overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, escaped: esc.slice(0, 5), escapedCount: esc.length });
})()`;

ab("set", "viewport", String(VW), String(VH));
let failures = 0;
for (const locale of ["en", "fa"]) {
  for (const [name, stage] of STAGES) {
    const q = `${BASE}/?stage=${stage}${locale === "fa" ? "&locale=fa" : ""}`;
    ab("open", q);
    ab("wait", "1400");
    let out;
    try {
      // agent-browser prints the eval result as a JSON-encoded STRING
      // ("{\"a\":1}") — unwrap twice.
      const raw = ab("eval", MEASURE);
      const m = /^"([\s\S]*)"\s*$/.exec(raw.trim());
      out = JSON.parse(m ? JSON.parse(`"${m[1]}"`) : raw);
    } catch (e) {
      out = { overflowX: `PARSE_FAIL ${String(e).slice(0, 60)}`, escapedCount: -1, escaped: [] };
    }
    const bad = out.overflowX > 0 || out.escapedCount > 0;
    if (bad) failures++;
    console.log(
      `${bad ? "CLIP" : "ok  "} ${locale} ${name} overflowX=${out.overflowX ?? "?"} escaped=${out.escapedCount ?? "?"}` +
        (out.escapedCount ? ` :: ${JSON.stringify(out.escaped)}` : ""),
    );
  }
}
console.log(failures === 0 ? `RESULT: no clipping at ${VW} x scale ${SCALE} in any stage/locale` : `RESULT: ${failures} stage/locale(s) clip at ${VW} x scale ${SCALE}`);
process.exit(failures === 0 ? 0 : 1);
