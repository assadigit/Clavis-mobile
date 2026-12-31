/**
 * clip-audit-scale.mjs — the ui-scale round's matrix clipping audit
 * (dev-only, UNSHIPPED — the harness family). The redesign's
 * sweep-clip-audit.mjs measure (the document's horizontal overflow +
 * elements escaping the viewport, scroll containers excluded) run across
 * the FULL matrix the spec's Phase 3 names:
 *   {360, 393} × {font 1, 1.3} × {en, fa} × {light, dark} × {small, normal, large}
 * over the stage set that carries the round's sized seats (rows/toolbar/
 * grips, the detail pages, the editors, Settings, the tab bar, the doc
 * editor, the new sheet). Zero escapes + zero overflow = the matrix pass.
 *
 *   node clip-audit-scale.mjs [--stages a,b,c]
 */
import { execFileSync } from "node:child_process";

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? def : argv[i + 1];
}
const BASE = "http://127.0.0.1:5183";
const STAGES = [
  ["home", "library"],
  ["detail", "detail&item=fake-item-2"],
  ["groupdetail", "groupdetail"],
  ["docdetail", "docdetail"],
  ["editor", "editor&item=fake-item-4"],
  ["newitem", "newitem"],
  ["doceditor", "doceditor"],
  /* M2 (the styled Markdown view): the md seats — the whole-renderer
     fixture's detail + editor sheet (the Preview-default branch) and the
     over-limit document (the Source-default branch). */
  ["docdetailmd", "docdetail&doc=fake-doc-group-3"],
  ["doceditormd", "doceditor&doc=fake-doc-group-3"],
  ["docoverlimit", "docdetail&doc=fake-doc-group-4"],
  ["settings", "settings"],
  ["tabbar", "tabbar"],
];
const stageNames = arg("stages", STAGES.map((s) => s[0]).join(",")).split(",");
const stages = STAGES.filter(([n]) => stageNames.includes(n));

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 90000 });
}

let failures = 0;
let runs = 0;
const results = [];
for (const width of [360, 393]) {
  for (const uiscale of ["small", "normal", "large"]) {
    for (const fontScale of [1, 1.3]) {
      for (const locale of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          for (const [name, stage] of stages) {
            const VH = 740;
            const q = `${BASE}/?stage=${stage}&scale=${uiscale}${theme === "dark" ? "&theme=dark" : ""}${locale === "fa" ? "&locale=fa" : ""}`;
            ab("set", "viewport", String(width), String(VH));
            ab("open", q);
            ab("wait", "1200");
            const MEASURE = `(() => {
              const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); };
              document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip);
              const root = document.querySelector('#root > div'); if (root) { root.style.height = '${VH}px'; root.style.overflow = 'hidden'; }
              document.documentElement.style.fontSize = '${(16 * fontScale).toFixed(2)}px';
              const vw = ${width};
              const inScroller = (el) => { let p = el.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; p = p.parentElement; } return false; };
              let escapedCount = 0;
              for (const el of document.querySelectorAll('*')) {
                if (inScroller(el)) continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) continue;
                if (r.right > vw + 1 || r.left < -1) escapedCount++;
              }
              return { overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, escapedCount: escapedCount };
            })()`;
            let out;
            try {
              const raw = ab("eval", MEASURE);
              out = JSON.parse(raw.startsWith("{") || raw.startsWith("[") ? raw : raw.replace(/^.*?(?=\{)/, ""));
            } catch (e) {
              results.push(`EVAL-FAIL ${width} ${uiscale} fs${fontScale} ${locale} ${theme} ${name}: ${String(e.stderr || e.message).slice(0, 120)}`);
              failures++;
              continue;
            }
            runs++;
            const bad = out.overflowX > 0 || out.escapedCount > 0;
            if (bad) {
              failures++;
              results.push(
                `CLIP ${width} ${uiscale} fs${fontScale} ${locale} ${theme} ${name}: overflowX=${out.overflowX} escaped=${out.escapedCount}`,
              );
            }
          }
        }
      }
    }
  }
}
console.log(results.length > 0 ? results.join("\n") : `ALL CLIP-CLEAN — ${runs} runs across the full matrix`);
process.exit(failures > 0 ? 2 : 0);
