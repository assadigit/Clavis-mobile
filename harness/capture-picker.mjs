/**
 * capture-picker.mjs — the picker sheet's capture + measurement driver
 * (dev-only, UNSHIPPED — the harness family; nothing here enters any
 * release gate or the APK). docs/picker/SPEC.md §10 asks for shots per
 * phase with fake data; this driver makes them through the REAL seat.
 *
 *   node capture-picker.mjs --out <dir> --tag <tag> [--w 393] [--h 873]
 *        [--locale en|fa] [--scale 1] [--rem 16] [--themes light,dark]
 *        [--only seat,matrix,recent,search,suggest]
 *        [--name "<words>"] [--recent "<marks>"]   (the matrix's seeds: the
 *        full header — Suggested + Recent + chips — for the §11 full check)
 * *
 * THE SEAT (the real one — the `editor` stage + a click on the avatar tile):
 *   <tag>-editor-before-<theme>      the editor with a FAKE typed draft
 *   <tag>-sheet-icon-<theme>         the sheet open on Icons, over the editor
 *   <tag>-sheet-emoji-<theme>        the Emoji tab (the segmented control)
 *   <tag>-editor-after-<theme>       after ✕ — the editor, the draft INTACT
 *   and three MEASURED lines (not eyeballed): the sheet's rect against the
 *   viewport, the grid's cell widths/alignment (every cell equal, ≥ 44dp,
 *   the last row in line with the first), and the draft read back from the
 *   name input after the sheet closed.
 * THE MATRIX (the `iconpicker` stage — the real sheet over a FAKE backdrop):
 *   <tag>-stage-{icon,emoji,field}-<theme>   the three seats × the themes,
 *   each with the same rect + cell measurements.
 * RECENT (Phase 2, SPEC §6 — the stage seeded through the real store seam):
 *   <tag>-recent-both-<theme>      both kinds on the entry seat
 *   <tag>-recent-field-<theme>     emoji only on the custom-field seat
 * SEARCH (Phase 2, SPEC §5 — typed into the REAL search box on the REAL seat):
 *   <tag>-search-results-<theme>   "mail" — the results; Recent + chips hidden
 *   <tag>-search-empty-<theme>     "zzqq" — the no-match sentence + Clear search
 *   <tag>-search-cleared-<theme>   after Clear search — the browse view is back
 *   <tag>-search-emoji-<theme>     the Emoji tab: «ایمیل» (fa) / "e-mail" — 📧
 *   <tag>-pick-recorded-<theme>    a cell tapped, the sheet reopened: the pick
 *                                  leads the Recent row (the §6 round trip)
 * SUGGEST (Phase 3, SPEC §7 — a FAKE name typed into the REAL name box):
 *   <tag>-suggest-entry-<theme>    "Gmail wifi key" → the Suggested row on the
 *                                  entry seat (brand first, then the table, then names)
 *   <tag>-suggest-empty-<theme>    a name with no matching word → no row
 *   <tag>-suggest-field-<theme>    a custom field renamed "Email" → emoji only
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
  console.error("usage: capture-picker.mjs --out <dir> --tag <tag> [--w] [--h] [--locale] [--scale] [--rem] [--themes] [--only seat|matrix]");
  process.exit(1);
}
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const LOCALE = arg("locale", "en");
const SCALE = Number(arg("scale", "1"));
const REM = Number(arg("rem", "16"));
const ONLY = arg("only", "seat,matrix");
/* The matrix's optional seeds (the full-check shots carry every header row). */
const SEED_NAME = arg("name", "");
const SEED_RECENT = arg("recent", "");
const themes = arg("themes", "light,dark").split(",");
const BASE = "http://127.0.0.1:5183";

/* The click targets speak the app's own strings (the fa run swaps them). */
const L =
  LOCALE === "fa"
    ? { name: "نام آیتم", suggested: "پیشنهاد", tile: "انتخاب نماد", tileEmoji: "انتخاب ایموجی", emoji: "شکلک", icons: "نمادها", close: "بستن", title: "انتخاب نماد", searchIcons: "جستجوی نمادها با نام", searchEmoji: "جستجوی شکلک‌ها با نام", clearSearch: "پاک‌کردن جستجو", recent: "اخیراً استفاده‌شده", categories: "دسته‌های نماد" }
    : { name: "Item name", suggested: "Suggested", tile: "Pick an icon", tileEmoji: "Pick an emoji", emoji: "Emoji", icons: "Icons", close: "Close", title: "Choose icon", searchIcons: "Search icons by name", searchEmoji: "Search emoji by name", clearSearch: "Clear search", recent: "Recent", categories: "Icon categories" };
const DRAFT = "FAKE typed draft";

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
 *  lesson), set the rem / font scale. */
function prep() {
  ab(
    "eval",
    `(() => { const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); }; ` +
      `document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip); ` +
      `Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness')).forEach(strip); ` +
      `const root = document.querySelector('#root > div'); if (root) { root.style.height = '${H}px'; root.style.overflow = 'hidden'; } ` +
      `document.documentElement.style.fontSize = '${(REM * SCALE).toFixed(2)}px'; return 'ok'; })()`,
  );
  ab("wait", "400");
}

/** The sheet's geometry, measured in the DOM: its rect against the
 *  viewport, and the grid's cells (the role=button cells inside the list —
 *  every width equal, the floor, the last row's offsets vs the first's). */
const MEASURE = `(() => {
  const __TITLE__ = ${JSON.stringify(L.title)};
  /* the sheet = ITS header's grandparent (the rounded-t-sheet card) —
   * found by the sheet's own title, so the editor's header behind it
   * never matches */
  const hdr = Array.from(document.querySelectorAll('h1[role="heading"]')).find((h) => h.textContent === __TITLE__);
  const sheet = hdr ? hdr.parentElement.parentElement : null;
  const r = sheet ? sheet.getBoundingClientRect() : null;
  /* the grid cells: the sheet's buttons minus the header pair, the Clear
   * search button and the chips (the chips live in the sideways scroller —
   * a content container with a set 48px height) */
  const skip = /^(Remove|برداشتن|Close|بستن|Clear search|پاک‌کردن جستجو)$/;
  const cells = sheet ? Array.from(sheet.querySelectorAll('button')).filter((el) => {
    const b = el.getBoundingClientRect();
    if (skip.test(el.getAttribute('aria-label') || '')) return false;
    if ((el.parentElement.getAttribute('style') || '').includes('height: 48px')) return false;
    return b.width > 0 && b.width < 120 && b.height >= 40;
  }) : [];
  const ws = cells.map((c) => Math.round(c.getBoundingClientRect().width * 10) / 10);
  const hs = cells.map((c) => Math.round(c.getBoundingClientRect().height * 10) / 10);
  const uniq = (a) => Array.from(new Set(a));
  /* rows are VISUAL: cells grouped by their top edge (the Suggested and
   * Recent header rows are not seven wide, so a fixed chunking would
   * misread the grid's last row) */
  const byTop = new Map();
  for (const c of cells) {
    const top = Math.round(c.getBoundingClientRect().top);
    if (!byTop.has(top)) byTop.set(top, []);
    byTop.get(top).push(Math.round(c.getBoundingClientRect().left));
  }
  const rowTops = [...byTop.keys()].sort((a, b) => a - b);
  const row1 = byTop.get(rowTops[0]);
  const lastRow = byTop.get(rowTops[rowTops.length - 1]);
  const off = lastRow.map((x, i) => x - row1[i]);
  return JSON.stringify({
    viewport: [innerWidth, innerHeight],
    sheet: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), share: +(r.height / innerHeight).toFixed(3), left: Math.round(r.left), right: Math.round(r.right) } : null,
    cells: cells.length,
    widths: uniq(ws),
    heights: uniq(hs),
    minWidth: ws.length ? Math.min(...ws) : null,
    lastRowCount: lastRow.length,
    lastRowOffsetDiff: uniq(off),
  });
})()`;

function shot(name, theme) {
  const file = join(OUT, `${TAG}-${name}-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
  ab("screenshot", file);
  const { sd, colors, size } = nonBlank(file);
  const ok = sd > 2 && size > 5000 && colors > 8;
  if (!ok) process.exitCode = 2;
  return `${ok ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${sd} colors=${colors} bytes=${size}`;
}

mkdirSync(OUT, { recursive: true });
ab("set", "viewport", String(W), String(H));
const results = [];

for (const theme of themes) {
  const q = (stage, extra = "") => `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}${LOCALE === "fa" ? "&locale=fa" : ""}`;

  if (ONLY.includes("seat")) {
    ab("open", q("editor", "&item=fake-item-4"));
    ab("wait", "1500");
    prep();
    /* a FAKE draft typed into the REAL name input */
    ab("fill", `[aria-label="${L.name}"]`, DRAFT);
    ab("wait", "300");
    results.push(shot("editor-before", theme));
    /* the REAL seat: the avatar tile opens the sheet */
    const tile = ab("eval", `!!document.querySelector('[aria-label="${L.tile}"]')`).trim() === "true" ? L.tile : L.tileEmoji;
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "700");
    results.push(shot("sheet-icon", theme));
    results.push(`MEASURED sheet-icon-${theme}: ` + ab("eval", MEASURE).trim());
    /* the segmented control: the Emoji tab */
    ab("click", `[role="radio"][aria-label="${L.emoji}"]`);
    ab("wait", "500");
    results.push(shot("sheet-emoji", theme));
    results.push(`MEASURED sheet-emoji-${theme}: ` + ab("eval", MEASURE).trim());
    /* ✕ closes the sheet only — the draft must read back intact */
    ab("click", `[aria-label="${L.close}"]`);
    ab("wait", "500");
    results.push(shot("editor-after", theme));
    const draft = JSON.parse(ab("eval", `(document.querySelector('[aria-label="${L.name}"]') || {}).value`).trim());
    results.push(`MEASURED draft-after-close-${theme}: ${JSON.stringify(draft)} ${draft === DRAFT ? "INTACT" : "CHANGED"}`);
    if (draft !== DRAFT) process.exitCode = 2;
    /* the sheet is gone when ITS title heading is (the editor's own
     * header and radios stay — it is the sheet that must close) */
    const stillOpen = ab("eval", `!!Array.from(document.querySelectorAll('h1[role="heading"]')).find((h) => h.textContent === ${JSON.stringify(L.title)})`).trim();
    results.push(`MEASURED sheet-open-after-close-${theme}: ${stillOpen}${stillOpen === "true" ? " (STILL OPEN)" : ""}`);
    if (stillOpen === "true") process.exitCode = 2;
  }

  if (ONLY.includes("recent")) {
    /* SPEC §6: the row seeded through the real store seam (the stub's
     * in-memory KV) — both kinds on the entry seat, emoji only on the
     * custom-field seat */
    for (const [pick, seed] of [["icon", "brand:github,😀,Star,Key,Wifi,Lock,Coffee,Apple"], ["field", "brand:github,😀,Star,Key,Smile"]]) {
      ab("open", q("iconpicker", `&pick=${pick}&recent=${encodeURIComponent(seed)}`));
      ab("wait", "1500");
      prep();
      results.push(shot(`recent-${pick === "field" ? "field" : "both"}`, theme));
      const recentCells = JSON.parse(ab("eval", `(() => { const h = Array.from(document.querySelectorAll('h1[role="heading"]')).find((x) => x.textContent === ${JSON.stringify(L.title)}); const sheet = h.parentElement.parentElement; const label = Array.from(sheet.querySelectorAll('span,div')).find((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(L.recent)}); const row = label ? label.parentElement : null; const cells = row ? Array.from(row.querySelectorAll('button')) : []; return cells.map((c) => (c.querySelector('svg') || c.textContent.trim() ? '+' : 'EMPTY:') + c.getAttribute('aria-label')); })()`).trim());
      results.push(`MEASURED recent-${pick}-${theme}: ${JSON.stringify(recentCells)}`);
      if (recentCells.some((c) => String(c).startsWith('EMPTY:'))) process.exitCode = 2;
    }
  }

  if (ONLY.includes("search")) {
    /* SPEC §5 — typed into the REAL search box on the REAL seat */
    ab("open", q("editor", "&item=fake-item-4"));
    ab("wait", "1500");
    prep();
    const tile = ab("eval", `!!document.querySelector('[aria-label="${L.tile}"]')`).trim() === "true" ? L.tile : L.tileEmoji;
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "600");
    const hidden = () => ab("eval", `(() => { const cats = !!document.querySelector('[aria-label="${L.categories}"]'); const recent = Array.from(document.querySelectorAll('span,div')).some((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(L.recent)}); return 'categories=' + cats + ' recent=' + recent; })()`).trim();
    const cellsOf = () => JSON.parse(ab("eval", `(() => { const h = Array.from(document.querySelectorAll('h1[role="heading"]')).find((x) => x.textContent === ${JSON.stringify(L.title)}); const sheet = h.parentElement.parentElement; const sRect = sheet.getBoundingClientRect(); const vis = (r) => r.top >= sRect.top && r.bottom <= innerHeight && r.width > 0; return JSON.stringify(Array.from(sheet.querySelectorAll('button')).filter((b) => { const r = b.getBoundingClientRect(); return vis(r) && r.width < 120 && r.height >= 40 && r.height !== 48 && (b.parentElement.getAttribute('style') || '').indexOf('height: 48px') === -1 && !/^(Remove|برداشتن|Close|بستن|Clear search|پاک‌کردن جستجو)$/.test(b.getAttribute('aria-label') || ''); }).map((b) => b.getAttribute('aria-label'))); })()`).trim());
    ab("type", `[aria-label="${L.searchIcons}"]`, "mail");
    ab("wait", "500");
    results.push(shot("search-results", theme));
    const r1 = cellsOf();
    results.push(`MEASURED search-results-${theme}: ${r1.length} cells ${JSON.stringify(r1.slice(0, 8))} ${hidden()}`);
    ab("fill", `[aria-label="${L.searchIcons}"]`, "zzqq");
    ab("wait", "500");
    results.push(shot("search-empty", theme));
    /* the empty state is judged by its two parts (SPEC §5), not a cell
     * count — RNW's windowed list keeps a few recycled rows from the
     * previous query in the DOM for a moment (a harness artifact) */
    const emptyState = ab("eval", `(() => { const text = document.body.innerText; return (text.includes(${JSON.stringify(LOCALE === "fa" ? "«zzqq»" : "“zzqq”")}) ? "no-match-sentence" : "NO-SENTENCE") + " " + (document.querySelector('[aria-label=${JSON.stringify(L.clearSearch)}]') ? "clear-search-button" : "NO-BUTTON"); })()`).trim();
    results.push(`MEASURED search-empty-${theme}: ${emptyState} ${hidden()}`);
    ab("click", `[aria-label="${L.clearSearch}"]`);
    ab("wait", "500");
    results.push(shot("search-cleared", theme));
    results.push(`MEASURED search-cleared-${theme}: ${cellsOf().length} cells ${hidden()}`);
    /* the Emoji tab + a Farsi query: the alias table reaches the English names */
    ab("click", `[role="radio"][aria-label="${L.emoji}"]`);
    ab("wait", "400");
    const faQuery = LOCALE === "fa" ? "ایمیل" : "e-mail";
    ab("fill", `[aria-label="${L.searchEmoji}"]`, faQuery);
    ab("wait", "500");
    results.push(shot("search-emoji", theme));
    results.push(`MEASURED search-emoji-${theme} (${faQuery}): ${JSON.stringify(cellsOf())}`);
    /* SPEC §6's round trip: tap a cell (the sheet applies + closes), reopen —
     * the pick now leads the Recent row */
    ab("click", `[aria-label="${L.close}"]`);
    ab("wait", "400");
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "600");
    ab("click", `[aria-label="Apple"]`);
    ab("wait", "500");
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "700");
    results.push(shot("pick-recorded", theme));
    const lead = JSON.parse(ab("eval", `(() => { const label = Array.from(document.querySelectorAll('span,div')).find((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(L.recent)}); const row = label ? label.parentElement : null; const first = row ? row.querySelector('button') : null; return first ? first.getAttribute('aria-label') : null; })()`).trim());
    results.push(`MEASURED pick-recorded-${theme}: recent leads with ${JSON.stringify(lead)}${lead === "Apple" ? " (RECORDED)" : " (NOT RECORDED)"}`);
    if (lead !== "Apple") process.exitCode = 2;
  }

  if (ONLY.includes("suggest")) {
    /* SPEC §7 — a FAKE name typed into the REAL name box, then the sheet
     * opened from the avatar tile: the Suggested row follows the name */
    const suggestedRow = () => JSON.parse(ab("eval", `(() => { const label = Array.from(document.querySelectorAll('span,div')).find((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(L.suggested)}); const row = label ? label.parentElement : null; const cells = row ? Array.from(row.querySelectorAll('button')) : []; return cells.map((c) => (c.querySelector('svg') || c.textContent.trim() ? '+' : 'EMPTY:') + c.getAttribute('aria-label')); })()`).trim());
    ab("open", q("editor", "&item=fake-item-4"));
    ab("wait", "1500");
    prep();
    ab("fill", `[aria-label="${L.name}"]`, "Gmail wifi key");
    ab("wait", "300");
    const tile = ab("eval", `!!document.querySelector('[aria-label="${L.tile}"]')`).trim() === "true" ? L.tile : L.tileEmoji;
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "700");
    results.push(shot("suggest-entry", theme));
    const row1 = suggestedRow();
    results.push(`MEASURED suggest-entry-${theme}: ${JSON.stringify(row1)}`);
    if (row1.length === 0 || row1.some((c) => String(c).startsWith("EMPTY:"))) process.exitCode = 2;
    /* a name with no matching word → the row hides */
    ab("click", `[aria-label="${L.close}"]`);
    ab("wait", "400");
    /* a name with no dictionary word at all (even "postal" would match
     * the dataset's "postal horn" emoji — the rule is honest that way) */
    ab("fill", `[aria-label="${L.name}"]`, "Zqqxv wvvk");
    ab("wait", "300");
    ab("click", `[aria-label="${tile}"]`);
    ab("wait", "700");
    results.push(shot("suggest-empty", theme));
    results.push(`MEASURED suggest-empty-${theme}: ${suggestedRow().length} cells (the row hides)`);
    /* the custom-field seat (the real sheet in its emoji-only mode over
     * the stage): a field named "Email" suggests emoji alone */
    ab("open", q("iconpicker", `&pick=field&name=${encodeURIComponent(LOCALE === "fa" ? "ایمیل" : "Email")}`));
    ab("wait", "1500");
    prep();
    results.push(shot("suggest-field", theme));
    const rowF = suggestedRow();
    results.push(`MEASURED suggest-field-${theme}: ${JSON.stringify(rowF)}`);
    if (rowF.length === 0 || rowF.some((c) => String(c).startsWith("EMPTY:"))) process.exitCode = 2;
  }

  if (ONLY.includes("matrix")) {
    for (const pick of ["icon", "emoji", "field"]) {
      const seeds = `${SEED_NAME ? `&name=${encodeURIComponent(SEED_NAME)}` : ""}${SEED_RECENT ? `&recent=${encodeURIComponent(SEED_RECENT)}` : ""}`;
      ab("open", q("iconpicker", `&pick=${pick}${seeds}`));
      ab("wait", "1500");
      prep();
      results.push(shot(`stage-${pick}`, theme));
      results.push(`MEASURED stage-${pick}-${theme}: ` + ab("eval", MEASURE).trim());
    }
  }
}
console.log(results.join("\n"));
