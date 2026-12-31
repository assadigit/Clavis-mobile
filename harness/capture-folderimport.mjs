/**
 * capture-folderimport.mjs — the M1 folder-import review sheet's capture
 * driver (dev-only, UNSHIPPED — the harness family; nothing here enters any
 * release gate or the APK). docs/specs/markdown-import-and-preview.md §7 M1
 * asks for the review sheet seen in light, dark and Farsi with FAKE data;
 * this driver makes the shots through the REAL seat — the `folderimport`
 * harness stage, whose review rows come from the REAL engine verb over the
 * FAKE vault (not hand-built fixtures).
 *
 *   node capture-folderimport.mjs --out <dir> --tag <tag> [--w 393] [--h 873]
 *        [--locale en|fa] [--themes light,dark]
 *
 * THE SHOTS (every row vocabulary in one list — new, the three duplicate
 * kinds, the three can't-import seats, the item-header "as" line):
 *   <tag>-review-<theme>     the review sheet over the FAKE library
 *   <tag>-applyall-light     the apply-to-all row + the locked rows' muted
 *                            effective words
 *   <tag>-empty-light        the empty state (the explainer + the pick
 *                            button — the frozen W5 shape)
 *   <tag>-applied-light      after tapping Import N files: the summary
 *                            toast over the library (the REAL engine's own
 *                            counts for the FAKE files)
 *   <tag>-review-fa          the Farsi review (RTL, the fa strings)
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
  console.error("usage: capture-folderimport.mjs --out <dir> --tag <tag> [--w] [--h] [--locale] [--themes]");
  process.exit(1);
}
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const LOCALE = arg("locale", "en");
const themes = arg("themes", "light,dark").split(",");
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
  /* The fa pass names its own files (review-fa, …) — never overwriting the
     en set (the first run of this driver did exactly that; fixed). */
  const named = LOCALE === "fa" ? `${name}${name.endsWith("-fa") ? "" : "-fa"}` : name;
  const file = join(OUT, `${TAG}-${named}.png`);
  ab("screenshot", file);
  const nb = nonBlank(file);
  const ok = nb.sd > 4 && nb.colors > 50 && nb.size > 8000;
  console.log(`${ok ? "OK " : "BAD"} ${TAG}-${named}.png  sd=${nb.sd} colors=${nb.colors} bytes=${nb.size}`);
  if (!ok) process.exitCode = 1;
}

/** The Import button's label per locale (the app's own string). */
const importLabel = LOCALE === "fa" ? "درون‌ریزی" : "Import";

mkdirSync(OUT, { recursive: true });
ab("open", `${BASE}/?stage=folderimport&pick=review&theme=light&locale=${LOCALE}`);
ab("set", "viewport", String(W), String(H));
prep();
shot(`review-${themes[0]}`);

if (themes.includes("dark")) {
  ab("open", `${BASE}/?stage=folderimport&pick=review&theme=dark&locale=${LOCALE}`);
  ab("set", "viewport", String(W), String(H));
  prep();
  shot("review-dark");
}

ab("open", `${BASE}/?stage=folderimport&pick=applyall&theme=light&locale=${LOCALE}`);
ab("set", "viewport", String(W), String(H));
prep();
shot("applyall-light");

ab("open", `${BASE}/?stage=folderimport&pick=empty&theme=light&locale=${LOCALE}`);
ab("set", "viewport", String(W), String(H));
prep();
shot("empty-light");

/* The applied shot: the review, then tap the Import button — the REAL
 * engine applies the FAKE batch and the stage shows the summary toast. */
ab("open", `${BASE}/?stage=folderimport&pick=review&theme=light&locale=${LOCALE}`);
ab("set", "viewport", String(W), String(H));
prep();
ab("eval",
  `(() => { const btns = Array.from(document.querySelectorAll('[role="button"]')); ` +
    `const t = btns.find((b) => (b.getAttribute('aria-label') || b.textContent || '').includes(${JSON.stringify(importLabel)})); ` +
    `if (t) { t.click(); return 'clicked'; } return 'not-found'; })()`);
ab("wait", "600");
shot("applied-light");

console.log("done");
