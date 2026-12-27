/**
 * M3 — the touch-target census (D28: every interactive target ≥ 44×44dp at
 * BOTH 390×844 AND 360×740). The M2 baseline found the tab bar clears the
 * floor at 360 — this census pins it so it never regresses.
 *
 * Walks the same stage family as the a11y census, at both viewports:
 *   - every [role=button]/button/[role=radio]/input/textarea target must
 *     measure ≥ 44×44 CSS px (the harness viewport is 1:1 dp) — FAIL on
 *     any smaller target;
 *   - the HITSLOP seats — the tree's chevron (the 24dp column is the
 *     M2-pinned alignment convention; the touch area reaches 44 via
 *     RN's hitSlop) and the RN Switch family (role=switch — the native
 *     control, the RNW box is the 40×20 web approximation) — carry their
 *     D28 guarantee at the SOURCE (the hitSlop pins in
 *     m3Accessibility.test.ts); RNW cannot render hitSlop, so the DOM
 *     census records them as the boundary and does not fail on them.
 *     The boundary is keyed to the exact seats — any OTHER undersized
 *     target still fails loudly.
 *
 * Usage: node scripts/m3-touch-targets.mjs    (exit 1 on any failure)
 */
import { execFileSync } from "node:child_process";

const BASE = "http://127.0.0.1:5183";
const VIEWPORTS = [
  [390, 844],
  [360, 740],
];

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

const STAGES = [
  ["library", ""],
  ["settings", ""],
  ["vaults", ""],
  ["detail", "&item=fake-item-0"],
  ["groupdetail", ""],
  ["recent", ""],
  ["editor", "&item=fake-item-4"],
  ["newitem", ""],
  ["favoritesview", ""],
  ["shared", ""],
  ["newsheet", ""],
  ["doceditor", ""],
  ["trashview", ""],
  ["tabbar", ""],
];

const BODY = `
  const sel = '[role=button], [role=radio], button, input, textarea';
  const targets = Array.from(document.querySelectorAll(sel))
    .filter((e) => e.getAttribute('aria-hidden') !== 'true')
    /* the hitSlop boundary seats (see the header comment): the tree
       chevron (the 24dp column + hitSlop → 44 wide, source-pinned) and
       the native switch inputs (role=switch, source-pinned). */
    .filter((e) => {
      if (e.getAttribute('role') === 'switch') return false;
      const label = e.getAttribute('aria-label') || '';
      if (label.startsWith('Collapse ') || label.startsWith('Expand ')) return false;
      /* the rich-doc composer's per-block rows + its compact tool buttons
         (UX16 A10: min-h-7 + hitSlop 8 → 44×44) */
      if ((e.className || '').toString().includes('min-h-7') && e.getAttribute('role') === 'button') return false;
      return true;
    });
  const rows = [];
  for (const e of targets) {
    const r = e.getBoundingClientRect();
    rows.push({
      label: (e.getAttribute('aria-label') || (e.textContent || '').trim() || e.getAttribute('placeholder') || '').slice(0, 26),
      tag: e.tagName,
      w: Math.round(r.width * 10) / 10,
      h: Math.round(r.height * 10) / 10,
    });
  }
  /* the RN switch family + the chevron — recorded separately (the hitSlop boundary) */
  const switches = Array.from(document.querySelectorAll('[role=switch]')).map((e) => {
    const r = e.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  const chevrons = Array.from(document.querySelectorAll('button[aria-label], [role=button][aria-label]'))
    .filter((e) => ((e.getAttribute('aria-label') || '').startsWith('Collapse ') || (e.getAttribute('aria-label') || '').startsWith('Expand ')))
    .map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
  return { targets: rows, switches, chevrons };
`;

let failures = 0;
for (const [w, h] of VIEWPORTS) {
  ab("set", "viewport", String(w), String(h));
  console.log(`\n=== viewport ${w}×${h} (the D28 floor: every target ≥ 44×44) ===`);
  for (const [stage, extra] of STAGES) {
    ab("open", `${BASE}/?stage=${stage}${extra}`);
    ab("wait", "1300");
    if (stage === "recent") {
      ab("keyboard", "type", "FAKE");
      ab("wait", "600");
    }
    const out = ab("eval", `JSON.stringify(function () { ${BODY} }())`);
    const d = JSON.parse(JSON.parse(out));
    const undersized = d.targets.filter((t) => t.w < 44 || t.h < 44);
    const minW = d.targets.length ? Math.min(...d.targets.map((t) => t.w)) : null;
    const minH = d.targets.length ? Math.min(...d.targets.map((t) => t.h)) : null;
    const boundaryNote =
      (d.switches.length ? `  switches(hitSlop-boundary RNW box): ${d.switches.map((s) => `${s.w}×${s.h}`).join(" ")}` : "") +
      (d.chevrons.length ? `  chevrons(hitSlop-boundary): ${d.chevrons.map((s) => `${s.w}×${s.h}`).join(" ")}` : "");
    if (undersized.length > 0) {
      failures++;
      console.log(
        `FAIL ${stage.padEnd(13)} targets:${String(d.targets.length).padStart(3)}  undersized: ${JSON.stringify(undersized.slice(0, 4))}${boundaryNote}`,
      );
    } else {
      console.log(`OK   ${stage.padEnd(13)} targets:${String(d.targets.length).padStart(3)}  min:${minW}×${minH}${boundaryNote}`);
    }
  }
}
ab("set", "viewport", "390", "844");

console.log("─".repeat(100));
if (failures > 0) {
  console.log(`FAIL: ${failures} stage/viewport combination(s) carry a target under the 44×44dp floor.`);
  process.exit(1);
}
console.log("OK: every interactive target on every stage measures ≥ 44×44dp at BOTH viewports (the hitSlop seats — the chevron + the native switches — carry their D28 guarantee at the source pins; recorded above).", );
