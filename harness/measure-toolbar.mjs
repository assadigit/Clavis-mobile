/**
 * measure-toolbar.mjs — the ui-scale round's SPEC §6 measurement driver
 * (dev-only, UNSHIPPED — the harness family).
 *
 * Measures the LIVE library toolbar in the DOM at 360 and 393 widths, en and
 * fa, light and dark: the search field's width under the searchMax cap, the
 * pair's square controls, the pair's end-edge anchoring, and the between-gap
 * — the spec's own rule: "the buttons never shrink, never touch the field,
 * never touch the screen edge." Prints one JSON line per (width × locale ×
 * theme) and exits non-zero on any violation.
 *
 *   node measure-toolbar.mjs [--widths 360,393] [--locales en,fa] [--themes light,dark]
 *
 * The harness dev server must be running FROM harness/ (bun run dev).
 */
import { execFileSync } from "node:child_process";

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? def : argv[i + 1];
}
const WIDTHS = arg("widths", "360,393").split(",").map(Number);
const LOCALES = arg("locales", "en,fa").split(",");
const THEMES = arg("themes", "light,dark").split(",");
const UISCALE = arg("uiscale", "large");
const TOOLBAR_DP = { small: 48, normal: 48, large: 52 }[UISCALE] ?? 52;
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 90000 });
}

/** The live measurement, evaluated in the page. */
const MEASURE = `(() => {
  const input = document.querySelector("input");
  if (!input) return { error: "no input" };
  // The toolbar row: the input's wrapper (relative min-h-toolbar ...) sits
  // inside the flex-row items-center justify-between gap-2 row.
  const wrapper = input.parentElement;
  const row = wrapper.parentElement;
  const pair = Array.from(row.children).find((c) => c !== wrapper && c.childElementCount > 0);
  const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; };
  const rowR = r(row), fieldR = r(wrapper), pairR = pair ? r(pair) : null;
  const buttons = pair ? Array.from(pair.querySelectorAll("[role='button']")).map(r) : [];
  return { rowR, fieldR, pairR, buttons };
})()`;

const results = [];
let failed = false;
for (const width of WIDTHS) {
  ab("set", "viewport", String(width), "873");
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      const q = `${BASE}/?stage=library&scale=${UISCALE}${theme === "dark" ? "&theme=dark" : ""}${locale === "fa" ? "&locale=fa" : ""}`;
      ab("open", q);
      ab("wait", "1500");
      const raw = ab("eval", MEASURE);
      let m;
      try {
        m = JSON.parse(raw.startsWith("{") || raw.startsWith("[") ? raw : raw.replace(/^.*?(?=\{)/, ""));
      } catch {
        results.push(`PARSE-FAIL ${width} ${locale} ${theme}: ${raw.slice(0, 200)}`);
        failed = true;
        continue;
      }
      if (m.error) {
        results.push(`ERROR ${width} ${locale} ${theme}: ${m.error}`);
        failed = true;
        continue;
      }
      const { rowR, fieldR, pairR, buttons } = m;
      const checks = [];
      const near = (a, b, eps = 1.5) => Math.abs(a - b) <= eps;
      // The field never exceeds the searchMax cap (208) — with rem rounding.
      checks.push(["field<=208", fieldR.width <= 208 + 1]);
      // The controls never shrink: the preset's own square (48 at small/normal, 52 at large).
      checks.push(["buttons=dp", buttons.length > 0 && buttons.every((b) => near(b.width, TOOLBAR_DP, 1.5) && near(b.height, TOOLBAR_DP, 1.5))]);
      // The pair anchors the row's END edge: flush to one row edge, the
      // field flush to the other (direction-symmetric under RTL).
      const pairFlush = near(pairR.right, rowR.right) || near(pairR.left, rowR.left);
      const fieldFlush = near(fieldR.left, rowR.left) || near(fieldR.right, rowR.right);
      checks.push(["pair-anchored", pairFlush && fieldFlush && ((near(pairR.left, rowR.left) && near(fieldR.right, rowR.right)) !== (near(pairR.right, rowR.right) && near(fieldR.left, rowR.left)))]);
      // The between-gap: the pair never touches the field (gap-2 floor = 8).
      const gap = Math.max(pairR.left, fieldR.left) - Math.min(pairR.right, fieldR.right) > 0
        ? Math.max(pairR.left - fieldR.right, fieldR.left - pairR.right)
        : 0;
      checks.push(["gap>=8", gap >= 8 - 1.5]);
      // The pair never crosses the row (never the screen edge's inside).
      checks.push(["in-row", pairR.right <= rowR.right + 1 && pairR.left >= rowR.left - 1]);
      const bad = checks.filter(([, ok]) => !ok).map(([name]) => name);
      if (bad.length > 0) failed = true;
      results.push(
        `${bad.length === 0 ? "OK  " : "FAIL"} ${width} ${locale} ${theme}: field=${fieldR.width.toFixed(1)} ` +
        `buttons=${buttons.map((b) => `${b.width.toFixed(0)}x${b.height.toFixed(0)}`).join(",")} ` +
        `gap=${gap.toFixed(1)} row=${rowR.width.toFixed(0)} pair=[${pairR.left.toFixed(0)},${pairR.right.toFixed(0)}]` +
        (bad.length > 0 ? ` VIOLATIONS: ${bad.join(",")}` : ""),
      );
    }
  }
}
console.log(results.join("\n"));
process.exit(failed ? 2 : 0);
