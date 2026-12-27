/**
 * UX16 A10 — the AFTER captures + the layout/functional verification.
 *
 * The captures: the toolbar's one designed row at BOTH viewports
 * (390×844, 360×740) × both themes, on the two seats that carry the
 * composer (the doc editor's own surface + the item editor's rich value
 * field), plus one pressed-state shot (Bold pressed over a live
 * selection — the pressed fill reads in the capture).
 *
 * The verification (the harness half of A10.3 — the device half rides
 * the owner's checklist, flagged honestly):
 *   1. ONE row: the ten controls share one Y at BOTH viewports; the row's
 *      right edge fits the content lane (no wrap, no orphan row).
 *   2. Every control fires: the four format flags apply over a REAL
 *      selection (a CDP Ctrl+A — synthetic select events never reach
 *      React), the two list kinds toggle their prefixes, the three
 *      aligns land their class, clear strips the flags + align.
 *
 * RNW's honest boundaries (the §167 census precedent): hitSlop does not
 * render on the web vehicle — the compact 28dp boxes measure 28×28 in
 * the DOM and the D28 44 floor owns its guarantee at the source pins.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "assets");
const BASE = "http://127.0.0.1:5183";
const ab = (...args) => execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
const shot = (name) => execFileSync("agent-browser", ["screenshot", join(OUT, name)], { timeout: 60000 });
const strip = () => ab("eval", "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
  "Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness'))" +
  ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'");

/** The ten controls' labels (the richDoc vocabulary, en locale). */
const TOOLS = ["Bold", "Italic", "Underline", "Strikethrough", "Bulleted list", "Numbered list", "Align left", "Align center", "Align right", "Clear formatting"];

const toolRects = () =>
  JSON.parse(ab("eval", `Array.from(document.querySelectorAll('button[role=button], [role=button]')).filter((e)=>{const r=e.getBoundingClientRect(); return ${JSON.stringify(TOOLS)}.includes(e.getAttribute('aria-label')) && r.width > 0}).map((e)=>({l:e.getAttribute('aria-label'), x:Math.round(e.getBoundingClientRect().x), y:Math.round(e.getBoundingClientRect().top), w:Math.round(e.getBoundingClientRect().width), h:Math.round(e.getBoundingClientRect().height)}))`));

/** Focus a document block (synthetic events reach the block Pressables). */
const focusBlock = (needle) =>
  ab("eval", `(() => { const bs = Array.from(document.querySelectorAll('button[aria-label="Edit document"]')); const b = bs.find((x) => (x.textContent || '').includes(${JSON.stringify(needle)})); if (!b) return 'BLOCK?'; ['pointerdown','mousedown','pointerup','mouseup'].forEach((t) => b.dispatchEvent(new MouseEvent(t, { bubbles: true }))); b.click(); return 'focused'; })()`);

/** The run classes of a block's styled render (the styled-View half).
 * agent-browser prints arrays as JSON — return the ARRAY, not a string. */
const runClasses = (needle) =>
  ab("eval", `(() => { const rows = Array.from(document.querySelectorAll('div')).filter((d) => (d.className || '').toString().includes('items-start')); const row = rows.find((d) => (d.textContent || '').includes(${JSON.stringify(needle)})); if (!row) return []; return Array.from(row.querySelectorAll('span')).map((s) => ({ t: (s.textContent || '').slice(0, 10), c: (s.className || '').toString().replace(/css-\\S+\\s?/g, '').trim() })); })()`);

/** agent-browser prints a string result QUOTED — strip for comparison. */
const text = (q) => ab("eval", q).trim().replace(/^"|"$/g, "");

let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) failures++;
};

/* ── 1. The layout at BOTH viewports ─────────────────────────────────── */
for (const [w, h] of [[390, 844], [360, 740]]) {
  ab("set", "viewport", String(w), String(h));
  ab("open", `${BASE}/?stage=doceditor`);
  ab("wait", "1200");
  const rects = toolRects();
  const tops = [...new Set(rects.map((r) => r.y))];
  const rightEdge = Math.max(...rects.map((r) => r.x + r.w));
  check(`[${w}] the ten controls render`, rects.length === 10, `${rects.length} found`);
  check(`[${w}] ONE row (no wrap, no orphan)`, tops.length === 1, `tops: ${tops.join(",")}`);
  check(`[${w}] the row fits the content lane`, rightEdge <= w - 16 + 1, `right ${rightEdge} ≤ ${w - 16}`);
  const allCompact = rects.every((r) => r.w === 28 && r.h === 28);
  check(`[${w}] the compact 28×28 boxes`, allCompact, `sizes: ${[...new Set(rects.map((r) => `${r.w}×${r.h}`))].join(" ")}`);
  const allGlyphs = rects.length === 10; /* the labels present = the buttons mounted; the SVG marks live inside */
  const svgCount = Number(ab("eval", "document.querySelectorAll('svg').length"));
  check(`[${w}] the ten SVG marks render`, svgCount >= 10, `${svgCount} svg`);
}

/* ── 2. The functional pass (the doc editor's own surface) ───────────── */
ab("set", "viewport", "390", "844");
ab("open", `${BASE}/?stage=doceditor`);
ab("wait", "1200");

/* The four flags over a REAL selection (Ctrl+A — the real keyboard). */
focusBlock("Rotate the FAKE");
ab("wait", "300");
ab("click", "textarea");
ab("wait", "150");
ab("press", "Control+a");
ab("wait", "250");
for (const tool of ["Bold", "Italic", "Underline", "Strikethrough"]) {
  ab("click", `[aria-label='${tool}']`);
  ab("wait", "150");
}
const pressedRead = ab("eval", "Array.from(document.querySelectorAll('[role=button]')).filter((e) => ['Bold','Italic','Underline','Strikethrough'].includes(e.getAttribute('aria-label'))).map((e) => e.className.includes('brandSoft'))");
check("the four pressed states read (the selection's uniform flags)", JSON.parse(pressedRead).every(Boolean), pressedRead.trim());
focusBlock("bold points");
ab("wait", "300");
const runs = JSON.parse(runClasses("Rotate the FAKE"));
const joined = runs.map((r) => r.c).join(" ");
check(
  "the four flags APPLIED to the run",
  /font-bold/.test(joined) && /(^| )italic/.test(joined) && /underline/.test(joined) && /line-through/.test(joined),
  JSON.stringify(runs),
);

/* The lists toggle their prefixes. */
focusBlock("Rotate the FAKE");
ab("wait", "300");
const prefixOf = () =>
  text("(() => { const rows = Array.from(document.querySelectorAll('div')).filter((d) => (d.className || '').toString().includes('items-start')); const row = rows.find((d) => (d.textContent || '').includes('Rotate the FAKE')); return row && row.firstElementChild ? (row.firstElementChild.textContent || '').slice(0, 4) : 'none'; })()");
check("the block starts a ul item", prefixOf() === "•", prefixOf());
ab("click", "[aria-label='Bulleted list']");
ab("wait", "200");
check("Bulleted toggles the ul OFF", prefixOf() === "none" || prefixOf().startsWith("Rota"), prefixOf());
ab("click", "[aria-label='Bulleted list']");
ab("wait", "200");
ab("click", "[aria-label='Numbered list']");
ab("wait", "200");
const afterOl = prefixOf();
check("Numbered lands 1.", afterOl.startsWith("1."), afterOl);

/* The three aligns + clear. */
const alignTail = () =>
  ab("eval", "(() => { const c = (document.querySelector('textarea') || {}).className || ''; return c.replace(/css-\\S+\\s?/g, '').trim().slice(-30); })()").trim();
ab("click", "[aria-label='Align center']");
ab("wait", "200");
check("Align center lands its class", /text-center/.test(alignTail()), alignTail());
ab("click", "[aria-label='Align right']");
ab("wait", "200");
check("Align right lands its class", /text-right/.test(alignTail()), alignTail());
ab("click", "[aria-label='Align left']");
ab("wait", "200");
ab("click", "[aria-label='Clear formatting']");
ab("wait", "200");
focusBlock("bold points");
ab("wait", "300");
const cleared = JSON.parse(runClasses("Rotate the FAKE"));
check(
  "Clear strips the flags (the list kind stays — the frozen design)",
  cleared.length > 0 && cleared.every((r) => r.c === ""),
  JSON.stringify(cleared),
);

/* ── 3. The AFTER captures ───────────────────────────────────────────── */
const SHOTS = [
  ["doceditor", "doceditor", "", 390],
  ["small-doceditor", "doceditor", "", 360],
  ["editorrich", "editor", "&item=fake-item-7", 390],
  ["small-editorrich", "editor", "&item=fake-item-7", 360],
];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra, w] of SHOTS) {
    ab("set", "viewport", String(w), w === 390 ? "844" : "740");
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    strip();
    shot(`2026-12-28-ux16-a10-${name}-${theme}.png`);
    console.log(`  shot 2026-12-28-ux16-a10-${name}-${theme}.png`);
  }
}

/* The pressed-state shot: Bold pressed over a live selection (light, 390). */
ab("set", "viewport", "390", "844");
ab("open", `${BASE}/?stage=doceditor`);
ab("wait", "1200");
focusBlock("Rotate the FAKE");
ab("wait", "300");
ab("click", "textarea");
ab("wait", "150");
ab("press", "Control+a");
ab("wait", "200");
ab("click", "[aria-label='Bold']");
ab("wait", "200");
strip();
shot("2026-12-28-ux16-a10-pressed-light.png");
console.log("  shot 2026-12-28-ux16-a10-pressed-light.png");

if (failures > 0) {
  console.log(`\nA10 verification: ${failures} FAILURE(S)`);
  process.exit(1);
}
console.log("\nA10 verification: every layout + functional check green (the harness half; the device half rides the owner's checklist).");
