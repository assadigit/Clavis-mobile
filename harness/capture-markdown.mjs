/**
 * capture-markdown.mjs — the M2 styled Markdown view's capture driver
 * (dev-only, UNSHIPPED — the harness family; nothing here enters any
 * release gate or the APK). docs/specs/markdown-import-and-preview.md §7 M2
 * asks for the view verified in light, dark and RTL; this driver makes the
 * shots through the REAL seats:
 *   - the docdetail stage of fake-doc-group-3 (the FAKE Prompt pack — the
 *     whole-renderer md fixture: front matter, headings, emphasis, a soft
 *     line-break pair, task + ordered lists, the <instructions> quote, a
 *     table, a fenced block, a raw tag line, links, and the mixed
 *     Persian/English paragraph) — the styled Preview default, then Source;
 *   - the over-limit seat (fake-doc-group-4, past MARKDOWN_PREVIEW_LIMIT_
 *     BYTES): Source default + the "Show preview" label on the preview half
 *     (ONE control — checked in the DOM, not only photographed);
 *   - the doceditor stage's Preview (the [Edit | Preview] pair, D5's open).
 *
 *   node capture-markdown.mjs --out <dir> --tag <tag> [--w 393] [--h 873]
 *
 * THE SHOTS (each one non-blank-checked like the folderimport driver):
 *   <tag>-preview-light         the doc detail's styled Preview (light)
 *   <tag>-preview-dark          the same seat, dark
 *   <tag>-preview-fa            the same seat, Farsi (RTL — the mixed-
 *                               direction paragraph is the point)
 *   <tag>-source-light          the Source view (today's ClampedPlain card)
 *                               after tapping the Source half by its label
 *   <tag>-overlimit-light       the over-limit document: the Source default
 *                               + the "Show preview" affordance
 *   <tag>-editor-preview-light  the editor sheet's Preview (fake-doc-group-3)
 *   <tag>-editor-preview-fa     the same seat, Farsi
 *
 * Start the dev server FROM harness/ first (`bun run dev`). FAKE data only.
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
  console.error("usage: capture-markdown.mjs --out <dir> --tag <tag> [--w] [--h]");
  process.exit(1);
}
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", args, { encoding: "utf8", timeout: 90000 });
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

/** Strip the harness chrome, pin the root to the viewport (the 2026-12-30
 *  lesson), set the 16px rem. */
function prep() {
  ab(
    "eval",
    `(() => { const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); }; ` +
      `document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip); ` +
      `Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness')).forEach(strip); ` +
      `const root = document.querySelector('#root > div'); if (root) { root.style.height = '${H}px'; root.style.overflow = 'hidden'; } ` +
      `document.documentElement.style.fontSize = '16.00px'; return 'ok'; })()`,
  );
  ab("wait", "500");
}

function shot(name) {
  const file = join(OUT, `${TAG}-${name}.png`);
  ab("screenshot", file);
  const nb = nonBlank(file);
  const ok = nb.sd > 4 && nb.colors > 50 && nb.size > 8000;
  console.log(`${ok ? "OK " : "BAD"} ${TAG}-${name}.png  sd=${nb.sd} colors=${nb.colors} bytes=${nb.size}`);
  if (!ok) process.exitCode = 1;
}

/** Open a stage URL at the driver's viewport and prep it. */
function openStage(stage) {
  ab("open", `${BASE}/?stage=${stage}`);
  ab("set", "viewport", String(W), String(H));
  prep();
}

/** agent-browser prints an eval result as a JSON-encoded string
 *  ('"clicked"') — unwrap one level so plain comparisons work. */
function unwrap(raw) {
  const s = raw.trim();
  return s.startsWith('"') && s.endsWith('"') ? JSON.parse(s) : s;
}

/** Tap a radio half by its accessible label (the pair's own aria-label —
 *  "Source"/«منبع»; the radio/button selectors cover RNW's role mapping). */
function tapRadio(label) {
  return unwrap(
    ab(
      "eval",
      `(() => { const els = Array.from(document.querySelectorAll('[role="radio"], [role="button"]')); ` +
        `const t = els.find((b) => (b.getAttribute('aria-label') || '').includes(${JSON.stringify(label)})); ` +
        `if (t) { t.click(); return 'clicked'; } return 'not-found'; })()`,
    ),
  );
}

/** Does the page's own text speak the words? (the over-limit affordance
 *  check — the label is on the preview half of the switch, so it is present
 *  regardless of the renderer's landing state). A boolean eval result may
 *  print quoted or bare depending on the agent-browser build — accept both. */
function hasText(words) {
  const r = unwrap(ab("eval", `document.body.innerText.includes(${JSON.stringify(words)})`));
  return r === true || r === "true";
}

mkdirSync(OUT, { recursive: true });

/* the doc detail's styled Preview — light, dark, fa (the mixed-direction
 * paragraph is the fa shot's point). */
for (const [name, q] of [
  ["preview-light", "docdetail&doc=fake-doc-group-3&theme=light"],
  ["preview-dark", "docdetail&doc=fake-doc-group-3&theme=dark"],
  ["preview-fa", "docdetail&doc=fake-doc-group-3&theme=light&locale=fa"],
]) {
  openStage(q);
  shot(name);
}

/* the Source view — tap the Source half (its own aria-label; the fa half
 * speaks «منبع», the en pass only needs the en word). */
openStage("docdetail&doc=fake-doc-group-3&theme=light");
const tapped = tapRadio("Source");
console.log(`source tap: ${tapped}`);
if (tapped !== "clicked") process.exitCode = 1;
ab("wait", "400");
shot("source-light");

/* the over-limit document — Source default + the "Show preview" label. */
openStage("docdetail&doc=fake-doc-group-4&theme=light");
const affordance = hasText("Show preview");
console.log(`over-limit "Show preview" label: ${affordance ? "present" : "MISSING"}`);
if (!affordance) process.exitCode = 1;
shot("overlimit-light");

/* the editor sheet's Preview — light + fa (D5: an md draft under the limit
 * opens on Preview; the [Edit | Preview] pair rides above the mode row). */
for (const [name, q] of [
  ["editor-preview-light", "doceditor&doc=fake-doc-group-3&theme=light"],
  ["editor-preview-fa", "doceditor&doc=fake-doc-group-3&theme=light&locale=fa"],
]) {
  openStage(q);
  shot(name);
}

console.log("done");
