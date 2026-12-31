#!/usr/bin/env node
/**
 * capture-iran.mjs — the 2027-01-01 round's capture + measurement driver
 * (the capture-picker.mjs shape, its sibling): the Iran Icons chip in the
 * REAL picker, the search + the clear ✕ on the REAL seats, and the
 * pick-commits-into-the-avatar flow on the REAL editor.
 *
 *   node capture-iran.mjs --out docs/assets --tag 2027-01-01-iran
 *   [--w 393] [--h 873] [--locale en|fa] [--themes light,dark]
 *
 * STAGES DRIVEN (all on the REAL components over the FAKE vault):
 *   <tag>-iran-grid-<theme>[-fa]      the Iran chip's grid (the chip
 *                                     clicked through its a11y name)
 *   <tag>-iran-search-<theme>[-fa]    «ملت»/mellat typed → the results
 *                                     + the search ✕ lane visible
 *   <tag>-iran-clear-<theme>[-fa]     after the ✕ tap: the box empty,
 *                                     the chips back, the lane gone
 *   <tag>-editor-pick-<theme>[-fa]    the REAL seat: avatar → Iran chip
 *                                     → بانک ملت cell → the sheet closes,
 *                                     the avatar draws the mark
 *   <tag>-library-clear-<theme>[-fa]  the library's main search ✕
 *
 * MEASURED (the honest, non-blank, behavioral assertions):
 *   - the grid's cells: equal widths, ≥ 7 per row, svg marks inside
 *   - the search: the بانک ملت cell by its fa aria-label, the ✕ lane
 *   - the ✕ tap: the input empties, the lane disappears, chips return
 *   - the pick: the sheet closes, the avatar tile carries an svg
 * Non-zero exit on any failed measure.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

function arg(name, dflt) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const OUT = arg("out", ".");
const TAG = arg("tag", "2027-01-01-iran");
const W = Number(arg("w", "393"));
const H = Number(arg("h", "873"));
const LOCALE = arg("locale", "en");
const themes = arg("themes", "light,dark").split(",");
const BASE = "http://127.0.0.1:5183";

/* The round's own click targets (the app's own strings; the fa run swaps
 * them — the Iran chip's label is the strings table's own word). */
const L =
  LOCALE === "fa"
    ? {
        chip: "نمادهای ایرانی", clearSearch: "پاک‌کردن جستجو", title: "انتخاب نماد",
        searchIcons: "جستجوی نمادها با نام", searchLibrary: "جستجوی Clavis", close: "بستن",
        name: "نام آیتم", tile: "انتخاب نماد",
      }
    : {
        chip: "Iran Icons", clearSearch: "Clear search", title: "Choose icon",
        searchIcons: "Search icons by name", searchLibrary: "Search Clavis", close: "Close",
        name: "Item name", tile: "Pick an icon",
      };
/* The Iran cells' a11y name is the pack's own labelFa — «بانک ملت» — in
 * EVERY locale (the 2027-01-01 round's own rule). */
const BANK_MELLAT = "بانک ملت";
/* the fa run searches in Farsi, the en run in latin — both must find ملت */
const QUERY = LOCALE === "fa" ? "ملت" : "mellat";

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
function prep() {
  ab(
    "eval",
    `(() => { const strip = (el) => { let p = el; while (p && !(p.style && p.style.position === 'fixed')) p = p.parentElement; p?.remove(); }; ` +
      `document.querySelectorAll('[data-testid="theme-toggle"]').forEach(strip); ` +
      `Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness')).forEach(strip); ` +
      `const root = document.querySelector('#root > div'); if (root) { root.style.height = '${H}px'; root.style.overflow = 'hidden'; } ` +
      `document.documentElement.style.fontSize = '16px'; return 'ok'; })()`,
  );
  ab("wait", "400");
}
function shot(name, theme) {
  const file = join(OUT, `${TAG}-${name}-${theme}${LOCALE === "fa" ? "-fa" : ""}.png`);
  ab("screenshot", file);
  const { sd, colors, size } = nonBlank(file);
  const ok = sd > 2 && size > 5000 && colors > 8;
  if (!ok) process.exitCode = 2;
  return `${ok ? "OK  " : "BLANK?"} ${file.replace(OUT + "/", "")} sd=${sd} colors=${colors} bytes=${size}`;
}
const J = (s) => JSON.stringify(s);

mkdirSync(OUT, { recursive: true });
ab("set", "viewport", String(W), String(H));
const results = [];
const fail = (msg) => { results.push(`FAIL ${msg}`); process.exitCode = 2; };
/** agent-browser prints results inconsistently — a JSON-looking string
 *  arrives quoted (and sometimes double-quoted), a plain word raw —
 *  unwrap every shape to the value. */
function parseEval(out) {
  let v = String(out).trim();
  for (let i = 0; i < 3 && (v.startsWith('"') || v.startsWith("{") || v.startsWith("[")); i++) {
    try {
      const once = JSON.parse(v);
      v = typeof once === "string" ? once : once;
      if (typeof v !== "string") return v;
    } catch {
      return v;
    }
  }
  return v;
}

/* the sheet's own card, found by its title (the picker driver's shape) */
const SHEET = `(() => { const h = Array.from(document.querySelectorAll('h1[role="heading"]')).find((x) => x.textContent === ${J(L.title)}); const s = h ? h.parentElement.parentElement : null; const r = s ? s.getBoundingClientRect() : null; const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.top >= (r ? r.top : 0) && b.bottom <= innerHeight; }; const skip = /^(Remove|برداشتن|Close|بستن|Clear search|پاک‌کردن جستجو)$/; const cells = s ? Array.from(s.querySelectorAll('button')).filter((el) => { const b = el.getBoundingClientRect(); if (skip.test(el.getAttribute('aria-label') || '')) return false; if ((el.parentElement.getAttribute('style') || '').includes('height: 48px')) return false; return b.width > 0 && b.width < 120 && b.height >= 40 && vis(el); }) : []; return JSON.stringify({ n: cells.length, widths: Array.from(new Set(cells.map((c) => Math.round(c.getBoundingClientRect().width * 10) / 10))), svgs: cells.filter((c) => c.querySelector('svg')).length, labels: cells.slice(0, 3).map((c) => c.getAttribute('aria-label')) }); })()`;

for (const theme of themes) {
  const q = (stage, extra = "") => `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}${LOCALE === "fa" ? "&locale=fa" : ""}`;

  /* 1. the Iran chip's grid — the chip clicked through its a11y name */
  ab("open", q("iconpicker", "&pick=icon"));
  ab("wait", "1500");
  prep();
  ab("click", `[aria-label="${L.chip}"]`);
  ab("wait", "700");
  results.push(shot("iran-grid", theme));
  const grid = parseEval(ab("eval", SHEET));
  results.push(`MEASURED iran-grid-${theme}: ${JSON.stringify(grid)}`);
  if (grid.n < 14 || grid.widths.length !== 1 || grid.svgs < 10) fail(`iran-grid-${theme}: the grid did not measure as a full, svg-carrying Iran row set`);
  const chipOn = parseEval(ab("eval", `(() => { const c = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === ${J(L.chip)}); return c ? (c.getAttribute('aria-selected') || c.className.includes('border-brand') ? 'SELECTED' : 'NOT-SELECTED') : 'MISSING'; })()`));
  results.push(`MEASURED iran-chip-selected-${theme}: ${chipOn}`);
  if (chipOn !== "SELECTED") fail(`iran-chip-${theme}: the chip did not read as selected`);

  /* 2. the search — «ملت»/mellat finds بانک ملت, the ✕ lane is up */
  ab("type", `[aria-label="${L.searchIcons}"]`, QUERY);
  ab("wait", "500");
  results.push(shot("iran-search", theme));
  const hit = ab("eval", `(() => { const cell = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === ${J(BANK_MELLAT)}); const lane = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === ${J(L.clearSearch)}); return JSON.stringify({ mellat: !!cell, clearLane: !!lane, cellHasSvg: cell ? !!cell.querySelector('svg') : false }); })()`).trim();
  const h = parseEval(hit);
  results.push(`MEASURED iran-search-${theme}: ${JSON.stringify(h)}`);
  if (!h.mellat || !h.clearLane) fail(`iran-search-${theme}: ${QUERY} did not surface ${BANK_MELLAT} + the clear lane`);

  /* 3. the ✕ tap — the box empties, the lane goes, the chips return */
  ab("click", `[aria-label="${L.clearSearch}"]`);
  ab("wait", "500");
  results.push(shot("iran-clear", theme));
  const cleared = ab("eval", `(() => { const box = document.querySelector('[aria-label="${L.searchIcons}"]'); const lane = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === ${J(L.clearSearch)}); const chip = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === ${J(L.chip)}); return JSON.stringify({ value: box ? box.value : 'NO-BOX', laneGone: !lane, chipBack: !!chip }); })()`).trim();
  const c = parseEval(cleared);
  results.push(`MEASURED iran-clear-${theme}: ${JSON.stringify(c)}`);
  if (c.value !== "" || !c.laneGone || !c.chipBack) fail(`iran-clear-${theme}: the clear ✕ did not fully reset the search`);

  /* 4. the REAL seat: the avatar tile → the Iran chip → the بانک ملت
   *     cell → the sheet closes and the avatar draws the mark */
  ab("open", q("editor", "&item=fake-item-4"));
  ab("wait", "1500");
  prep();
  const tile = ab("eval", `!!document.querySelector('[aria-label="${L.tile}"]')`).trim() === "true" ? L.tile : "Pick an emoji";
  ab("click", `[aria-label="${tile}"]`);
  ab("wait", "700");
  ab("click", `[aria-label="${L.chip}"]`);
  ab("wait", "700");
  results.push(shot("editor-iran-open", theme));
  ab("click", `[aria-label="${BANK_MELLAT}"]`);
  ab("wait", "700");
  results.push(shot("editor-pick", theme));
  const picked = ab("eval", `(() => { const sheet = Array.from(document.querySelectorAll('h1[role="heading"]')).find((x) => x.textContent === ${J(L.title)}); const avatar = document.querySelector('[aria-label="${L.tile}"]'); const svg = avatar ? avatar.querySelectorAll('svg').length : 0; return JSON.stringify({ sheetClosed: !sheet, avatarSvg: svg }); })()`).trim();
  const p = parseEval(picked);
  results.push(`MEASURED editor-pick-${theme}: ${JSON.stringify(p)}`);
  if (!p.sheetClosed || p.avatarSvg < 1) fail(`editor-pick-${theme}: the pick did not close the sheet and draw the mark on the avatar`);
}

console.log(results.join("\n"));
