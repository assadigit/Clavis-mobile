/**
 * capture-redesign.mjs — the redesign's screenshot driver (dev-only, UNSHIPPED —
 * the harness family; nothing here enters any release gate or the APK).
 *
 * Drives the dev harness through the agent-browser CLI, the way the repo's
 * earlier capture drivers (scripts/ux16-*.mjs) did. THE 2026-12-29 LESSON:
 * the harness dev server must run FROM THIS FOLDER (`bun run dev` in harness/);
 * the repo root has no dev script, and starting it there is why two capture
 * windows came back empty.
 *
 *   node capture-redesign.mjs --out <dir> --tag <tag> [--w 393] [--h 873]
 *                            [--stages home:library:,detail:detail:&item=fake-item-2,...]
 *                            [--themes light,dark] [--locale en|fa]
 *                            [--rem 16] [--scale 1]
 *
 * Stages are `name:stage:extra` (extra = a raw query suffix). `--rem 16` is the
 * device's true rem since the Phase 1 fix (inlineRem: 16); `--rem 14` emulates
 * the pre-fix phone for honest before-shots. `--scale 1.3` approximates Android
 * font scale (rem-based classes scale; inline dp styles do not — recorded
 * approximation). Every shot is verified non-blank (luma stddev + distinct
 * colour count via PIL) and the harness's own toggle bar is stripped per shot.
 * FAKE data only — the harness never sees a real vault.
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
  console.error("usage: capture-redesign.mjs --out <dir> --tag <tag> [--w] [--h] [--stages] [--themes] [--locale] [--rem] [--scale]");
  process.exit(1);
}
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const LOCALE = arg("locale", "en");
const REM = Number(arg("rem", "16"));
const SCALE = Number(arg("scale", "1"));
const BASE = "http://127.0.0.1:5183";

const DEFAULT_STAGES = [
  "home:library:", "recent:recentview:", "favorites:favoritesview:", "trash:trashview:",
  "detail:detail:&item=fake-item-2", "detailmasked:detail:&item=fake-item-0",
  "groupdetail:groupdetail:", "docdetail:docdetail:", "docdetailrich:docdetail:&doc=fake-doc-group-2",
  "editor:editor:&item=fake-item-4", "newitem:newitem:", "doceditor:doceditor:",
  "settings:settings:", "shared:shared:", "newsheet:newsheet:", "tabbar:tabbar:",
  "toast:toastsuccess:", "notice:notice:", "confirm:confirm:", "vaults:vaults:",
  "iconpicker:iconpicker:&pick=icon", "emojipicker:iconpicker:&pick=emoji",
];
const stages = (arg("stages", DEFAULT_STAGES.join(","))).split(",").filter(Boolean).map((s) => {
  const [name, stage, extra = ""] = s.split(":");
  return { name, stage, extra };
});
const themes = arg("themes", "light,dark").split(",");

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 90000 });
}
function nonBlank(file) {
  // Luma standard deviation (0 = a flat image) + distinct-colour count, via PIL.
  const out = execFileSync(
    "python3",
    ["-I", "-c",
      "import sys;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert('L');s=ImageStat.Stat(im);c=Image.open(sys.argv[1]).convert('RGB').getcolors(maxcolors=1<<24);print(f'{s.stddev[0]:.1f} {len(c)}')",
      file],
    { encoding: "utf8", timeout: 30000 },
  ).trim();
  const [sd, colors] = out.split(" ").map(Number);
  const size = statSync(file).size;
  return { sd, colors, size };
}

mkdirSync(OUT, { recursive: true });
ab("set", "viewport", String(W), String(H));
const results = [];
for (const theme of themes) {
  for (const s of stages) {
    const q = `${BASE}/?stage=${s.stage}${s.extra}${theme === "dark" ? "&theme=dark" : ""}${LOCALE === "fa" ? "&locale=fa" : ""}`;
    ab("open", q);
    ab("wait", "1500");
    // Strip harness chrome (the theme toggle's fixed bar) and set the rem / font scale.
    ab(
      "eval",
      `(() => { const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); }; ` +
        `document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip); ` +
        `Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness')).forEach(strip); ` +
        /* Viewport-truth mode (the 2026-12-30 Phase-2 lesson): the browser
         * root grows with the FlatList's full content (the page scrolls),
         * which pushed the floating New button below the fold — the device
         * never page-grows. Pin the app root to the viewport so every
         * capture renders the phone's fold truth. */
        `const root = document.querySelector('#root > div'); if (root) { root.style.height = '${H}px'; root.style.overflow = 'hidden'; } ` +
        `document.documentElement.style.fontSize = '${(REM * SCALE).toFixed(2)}px'; return 'ok'; })()`,
    );
    ab("wait", "400");
    const file = join(OUT, `${TAG}-${s.name}-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
    ab("screenshot", file);
    const { sd, colors, size } = nonBlank(file);
    const ok = sd > 2 && size > 5000 && colors > 8;
    results.push(`${ok ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${sd.toFixed(1)} colors=${colors} bytes=${size}`);
    if (!ok) process.exitCode = 2;
  }
}
console.log(results.join("\n"));
