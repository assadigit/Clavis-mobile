/**
 * M2 — the baseline dimension measurement (M2.1: "record the phone's
 * baseline dimensions... Measure BEFORE changing"). A read-only DOM probe
 * over the FAKE-only harness: opens each M2 stage at 390x844 (light; dark
 * shares every geometry) and measures the REAL rendered numbers — row
 * heights, tile sizes, gaps, indents, touch targets, type sizes, radii.
 *
 * Usage:  node scripts/m2-baseline-measure.mjs
 *
 * The harness passes NativeWind classNames onto DOM nodes verbatim, so the
 * probe can find seats by their class vocabulary and read
 * getBoundingClientRect() + getComputedStyle() — the rendered truth, not
 * the source's intent. The m1-divider-measure.mjs discipline (measure,
 * print, record), applied to geometry.
 */
import { execFileSync } from "node:child_process";

const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

/** Page-side helpers, injected into every probe body. */
const HELPERS = `
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x*10)/10, y: Math.round(r.y*10)/10, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10 }; };
  const byClass = (frag) => Array.from(document.querySelectorAll('div,button,[role]')).filter((el) => (el.className || '').toString().includes(frag));
  const fontSize = (el) => getComputedStyle(el).fontSize;
  const radius = (el) => getComputedStyle(el).borderRadius;
  const gapsOf = (els) => { const rs = els.map(rect); const g = []; for (let i = 1; i < rs.length; i++) g.push(Math.round((rs[i].y - (rs[i-1].y + rs[i-1].h))*10)/10); return g; };
`;

/** Runs a probe in the page; the body is a return-taking arrow fn source. */
function probe(stage, extra, body) {
  ab("open", `${BASE}/?stage=${stage}${extra}`);
  ab("wait", "1000");
  const js = `JSON.stringify(function () { ${HELPERS} ${body} }())`;
  const out = ab("eval", js);
  return JSON.parse(out);
}

const results = {};

/* ── the library tree: entry rows, tiles, indents, copy targets ────────── */
results.library = probe("library", "", `
    const rows = byClass('min-h-14').filter((el) => rect(el).w > 300);
    const rowRects = rows.map(rect);
    const tiles = byClass('bg-well').filter((el) => rect(el).h >= 24 && rect(el).h <= 56 && rect(el).w === rect(el).h);
    const copies = byClass('min-h-11').filter((el) => rect(el).w > 20 && rect(el).w < 70);
    const chevrons = byClass('min-w-6').map((el) => rect(el).w).slice(0, 8);
    const nameEl = rows[0]?.querySelector('span');
    const spans = rows[0] ? Array.from(rows[0].querySelectorAll('span')) : [];
    const listGap = rows[0] ? getComputedStyle(rows[0].parentElement).gap : null;
    return {
      rowCount: rows.length,
      rowHeights: rowRects.map((r) => r.h).slice(0, 14),
      rowGaps: gapsOf(rows).slice(0, 14),
      firstRowX: rowRects.map((r) => r.x).slice(0, 14),
      tileSizes: tiles.slice(0, 8).map((el) => rect(el).h),
      copyRects: copies.slice(0, 6).map(rect),
      chevrons,
      listGap,
      nameFont: nameEl ? fontSize(nameEl) : null,
      metaFont: spans.length > 1 ? fontSize(spans[spans.length - 1]) : null,
    };`);

/* ── the QuickSheet rows + footer ──────────────────────────────────────── */
results.quick = probe("recent", "", `
    const rows = byClass('min-h-11').filter((el) => rect(el).w > 250 && (el.className || '').includes('flex-row'));
    const headers = Array.from(document.querySelectorAll('span')).filter((s) => (s.className || '').toString().includes('uppercase'));
    return {
      sheetRowCount: rows.length,
      rowHeights: rows.map((el) => rect(el).h).slice(0, 12),
      rowGaps: gapsOf(rows).slice(0, 12),
      headerFont: headers.length ? fontSize(headers[0]) : null,
    };`);

/* ── settings: group cards, rows, radio pills, section headers ─────────── */
results.settings = probe("settings", "", `
    const cards = byClass('rounded-xl').filter((el) => (el.className || '').includes('border') && rect(el).w > 250);
    const rows = byClass('min-h-12').filter((el) => rect(el).w > 250);
    const pills = byClass('rounded-full').filter((el) => (el.className || '').includes('h-11'));
    const sectionHeaders = Array.from(document.querySelectorAll('span')).filter((s) => (s.className || '').toString().includes('uppercase'));
    const innerRows = byClass('py-2').filter((el) => rect(el).w > 250);
    return {
      cardCount: cards.length,
      cardRadii: cards.slice(0, 4).map((el) => radius(el)),
      settingRowCount: rows.length,
      settingRowHeights: rows.map((el) => rect(el).h).slice(0, 10),
      pillCount: pills.length,
      pillHeights: pills.slice(0, 4).map((el) => rect(el).h),
      sectionHeaderFont: sectionHeaders.length ? fontSize(sectionHeaders[0]) : null,
      innerRowCount: innerRows.length,
      innerRowHeights: innerRows.slice(0, 6).map((el) => rect(el).h),
    };`);

/* ── the tab bar ────────────────────────────────────────────────────────── */
results.tabbar = probe("library", "", `
    const bar = byClass('border-t').filter((el) => rect(el).w > 350 && rect(el).h > 30 && rect(el).y > 600);
    const buttons = byClass('min-h-14').filter((el) => rect(el).w < 120 && rect(el).w > 30 && rect(el).y > 600);
    const labels = Array.from(document.querySelectorAll('span')).filter((s) => rect(s).y > 700 && rect(s).h < 24);
    return {
      barRect: bar.length ? rect(bar[0]) : null,
      buttonHeights: buttons.map((el) => rect(el).h).slice(0, 8),
      buttonWidths: buttons.map((el) => rect(el).w).slice(0, 8),
      labelFont: labels.length ? fontSize(labels[0]) : null,
    };`);

/* ── the vault switcher rows ────────────────────────────────────────────── */
results.vaults = probe("vaults", "", `
    const rows = byClass('min-h-12').filter((el) => rect(el).w > 200);
    return {
      rowCount: rows.length,
      rowHeights: rows.map((el) => rect(el).h).slice(0, 10),
    };`);

/* ── the NewSheet choice rows ───────────────────────────────────────────── */
results.newsheet = probe("newitem", "", `
    const rows = byClass('min-h-12').filter((el) => rect(el).w > 200);
    return {
      rowCount: rows.length,
      rowHeights: rows.map((el) => rect(el).h).slice(0, 6),
    };`);

/* ── the editor sheet: header, inputs, Save CTA ─────────────────────────── */
results.editor = probe("editor", "&item=fake-item-4", `
    const header = byClass('pt-12').filter((el) => rect(el).w > 300);
    const realInputs = Array.from(document.querySelectorAll('input'));
    const save = byClass('min-h-11').filter((el) => rect(el).w > 40 && rect(el).h > 30 && rect(el).y < 160);
    return {
      headerRect: header.length ? rect(header[0]) : null,
      inputCount: realInputs.length,
      inputHeights: realInputs.map((el) => rect(el).h).slice(0, 8),
      saveRect: save.length ? rect(save[save.length - 1]) : null,
    };`);

/* ── the detail: value card + member wells ──────────────────────────────── */
results.detail = probe("detail", "&item=fake-item-0", `
    const wells = byClass('bg-well').filter((el) => rect(el).w > 200);
    const cards = byClass('rounded-xl').filter((el) => rect(el).w > 250);
    return {
      cardRadii: cards.slice(0, 4).map((el) => radius(el)),
      wellCount: wells.length,
      wellHeights: wells.map((el) => rect(el).h).slice(0, 6),
    };`);

/* ── the NewSheet choice rows (the real sheet — M2.5) ──────────────────── */
results.newsheet = probe("newsheet", "", `
    const rows = byClass('min-h-12').filter((el) => rect(el).w > 200);
    return {
      rowCount: rows.length,
      rowHeights: rows.map((el) => rect(el).h).slice(0, 6),
    };`);

/* ── the group detail: member rows + the group copy CTA ────────────────── */
results.groupdetail = probe("groupdetail", "", `
    const memberRows = byClass('min-h-12').filter((el) => rect(el).w > 200);
    const tiles = byClass('bg-well').filter((el) => rect(el).h >= 24 && rect(el).h <= 56 && rect(el).w === rect(el).h);
    return {
      memberRowCount: memberRows.length,
      memberRowHeights: memberRows.map((el) => rect(el).h).slice(0, 8),
      tileSizes: tiles.slice(0, 6).map((el) => rect(el).h),
    };`);

/* ── the document editor sheet ──────────────────────────────────────────── */
results.doceditor = probe("doceditor", "", `
    const header = byClass('pt-12').filter((el) => rect(el).w > 300);
    const realInputs = Array.from(document.querySelectorAll('textarea'));
    return {
      headerRect: header.length ? rect(header[0]) : null,
      inputCount: realInputs.length,
      inputHeights: realInputs.map((el) => rect(el).h).slice(0, 4),
    };`);

/* Print the record. */
for (const [stage, data] of Object.entries(results)) {
  console.log(`\n=== ${stage} ===`);
  console.log(JSON.stringify(data, null, 1));
}
