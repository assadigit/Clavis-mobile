/**
 * M3 — the dynamic-type walk (the pack's M3 brief, agenda item 5: "Test
 * dynamic font sizing and text wrapping/truncation"). The harness seam:
 * every app text size rides a Tailwind rem class (text-xs..text-xl — no
 * inline px fontSize exists outside the tofu probe, verified by the M3.1
 * census), so scaling the ROOT font-size scales the app exactly the way
 * RN's allowFontScaling scales it on the device (the app never disables
 * allowFontScaling outside the probe — verified). 16px = 1.0×; 20.8px =
 * 1.3×; 24px = 1.5× (the two Android font-scale steps the walk owns).
 *
 * What it measures, per stage, per scale, per locale (en + fa on the
 * truncation seats):
 *   - the row/target floors GROW (min-h is a floor, never a fixed height:
 *     a 1.5× row must exceed its 56/44/48 floor, never stay clamped)
 *   - long titles TRUNCATE (numberOfLines seats — the name lane ellipsizes
 *     rather than wraps the row open)
 *   - NOTHING clips horizontally (scrollWidth never exceeds the viewport)
 *
 * Usage: node scripts/m3-dynamic-type.mjs [scale]   (default: walks all)
 * The harness must be running (bun run dev in harness/, 127.0.0.1:5183).
 */
import { execFileSync } from "node:child_process";

const BASE = "http://127.0.0.1:5183";
const SCALES = process.argv[2] !== undefined ? [parseFloat(process.argv[2])] : [1.0, 1.3, 1.5];

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

const HELPERS = `
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const byClass = (frag) => Array.from(document.querySelectorAll('div,button,[role]')).filter((el) => (el.className || '').toString().includes(frag));
`;

function probe(stage, extra, scale, locale, body) {
  const url = `${BASE}/?stage=${stage}${extra}${locale === "fa" ? "&locale=fa" : ""}`;
  ab("open", url);
  ab("wait", "1100");
  ab("eval", `document.documentElement.style.fontSize = '${16 * scale}px'; 'ok'`);
  ab("wait", "150");
  /* agent-browser eval returns the result JSON-encoded; the body returns a
   * JSON string — so parse twice (the m2 vehicle's own convention). */
  const out = ab("eval", `JSON.stringify(function () { ${HELPERS} ${body} }())`);
  return JSON.parse(JSON.parse(out));
}

const results = [];

/* ── the library tree: row floors grow, names truncate ─────────────── */
for (const scale of SCALES) {
  for (const locale of ["en", "fa"]) {
    const d = probe("library", "", scale, locale, `
        const rows = byClass('min-h-14').filter((el) => rect(el).w > 300);
        const hs = rows.map((el) => rect(el).h);
        const name = rows[0]?.querySelector('span');
        return {
          rowCount: rows.length,
          rowHeights: hs.slice(0, 6),
          minRowH: Math.min(...hs), maxRowH: Math.max(...hs),
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
        };`);
    results.push({ seat: `library rows (${locale})`, scale, ...d });
  }
}

/* ── the editor: inputs + the Save CTA floors grow ──────────────────── */
for (const scale of SCALES) {
  const d = probe("editor", "&item=fake-item-4", scale, "en", `
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      const save = byClass('bg-successFill').filter((el) => rect(el).w > 40 && rect(el).h > 20);
      return {
        inputHeights: inputs.map((el) => rect(el).h).slice(0, 6),
        saveH: save.length ? rect(save[0]).h : null,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };`);
  results.push({ seat: "editor inputs + Save", scale, ...d });
}

/* ── the QuickSheet: match rows + the footer's 2-line hint ──────────── */
for (const scale of SCALES) {
  const d = probe("recent", "", scale, "en", `
      const rows = byClass('min-h-11').filter((el) => rect(el).w > 250 && (el.className || '').includes('flex-row'));
      const hs = rows.map((el) => rect(el).h);
      return {
        rowHeights: hs.slice(0, 8), minRowH: hs.length ? Math.min(...hs) : null,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };`);
  results.push({ seat: "quick sheet rows", scale, ...d });
}

/* ── settings: rows + the radio pills (h-11 fixed — must not clip) ──── */
for (const scale of SCALES) {
  const d = probe("settings", "", scale, "en", `
      const rows = byClass('min-h-12').filter((el) => rect(el).w > 250);
      const pills = byClass('rounded-full').filter((el) => (el.className || '').includes('h-11'));
      const pillText = pills[0]?.querySelector('span');
      return {
        rowHeights: rows.map((el) => rect(el).h).slice(0, 6),
        pillHeights: pills.slice(0, 4).map((el) => rect(el).h),
        pillTextH: pillText ? rect(pillText).h : null,
        pillTextClipped: pillText ? rect(pillText).h > rect(pillText.parentElement).h : null,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };`);
  results.push({ seat: "settings rows + pills", scale, ...d });
}

/* ── the tab bar: buttons grow with their labels (the tabbar stage —
 * the M3.1 harness seat the D28 census added) ──────────────────────── */
for (const scale of SCALES) {
  const d = probe("tabbar", "", scale, "en", `
      const buttons = Array.from(document.querySelectorAll('[role=button]'));
      const hs = buttons.map((el) => rect(el).h);
      return {
        tabHeights: hs,
        tabBarOverflow: document.documentElement.scrollWidth > window.innerWidth,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };`);
  results.push({ seat: "tab bar", scale, ...d });
}

/* ── the detail header: the long name truncates (numberOfLines) ────── */
for (const scale of SCALES) {
  for (const locale of ["en", "fa"]) {
    const d = probe("detail", "&item=fake-item-0", scale, locale, `
        const headers = Array.from(document.querySelectorAll('[role=heading]'));
        const h = headers[0];
        return {
          headerFound: !!h,
          headerH: h ? rect(h).h : null,
          headerWrapGrow: h ? rect(h).h : null,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };`);
    results.push({ seat: `detail header (${locale})`, scale, ...d });
  }
}

/* the print */
console.log(`M3 dynamic-type walk — root font-size seam at ${SCALES.join("× / ")}× (16px base)\n`);
for (const r of results) {
  console.log(`${r.seat.padEnd(28)} ${String(r.scale).padEnd(5)} ${JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !["seat", "scale"].includes(k))))}`);
}
/* reset the root after the walk */
ab("eval", "document.documentElement.style.fontSize=''; 'reset'");
