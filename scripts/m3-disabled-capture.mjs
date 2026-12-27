/**
 * M3 — the disabled-state A/B capture driver (the raised-dim seats).
 * Usage:
 *
 *   node scripts/m3-disabled-capture.mjs
 *
 * The seats whose disabled state renders statically on the FAKE-only
 * harness: the editors' Save CTAs (the newitem stage's empty form — the
 * disabled Save at the raised 0.7; the doceditor stage's empty draft —
 * the same). Both themes at 390×844, the harness chrome removed per
 * shot. The BEFORE set is the M2 round's AFTER captures
 * (2026-12-27-m2-after-{newitem,doceditor}-*.png — that tree IS the M3
 * baseline, dc73d71); the pixel diff lives in the M3 record.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "assets");
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", join(OUT, name)], { timeout: 60000 });
}

const stages = [
  ["newitem", "newitem", ""],
  ["doceditor", "doceditor", ""],
];

ab("set", "viewport", "390", "844");

const results = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    ab(
      "eval",
      "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
        "Array.from(document.querySelectorAll('span'))" +
        ".filter((s) => (s.textContent || '').includes('harness'))" +
        ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'",
    );
    shot(`2026-12-27-m3-disabled-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
