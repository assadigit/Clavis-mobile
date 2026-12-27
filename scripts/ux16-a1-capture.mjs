/**
 * UX Round 16 A1 — the AFTER capture set (the shadow seats): the library
 * rows, the item detail (header tile + member rows), the group detail, the
 * quick sheet's copy group — both themes at 390×844, A/B-able against
 * 2026-12-28-ux16-before-*.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "assets");
const BASE = "http://127.0.0.1:5183";
const ab = (...args) => execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
const shot = (name) => execFileSync("agent-browser", ["screenshot", join(OUT, name)], { timeout: 60000 });

const STAGES = [
  ["library", "library", ""],
  ["detail", "detail", "&item=fake-item-2"],
  ["groupdetail", "groupdetail", ""],
  ["recent", "recent", ""],
];
ab("set", "viewport", "390", "844");
const done = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of STAGES) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    ab("eval", "document.querySelectorAll('[data-harness-controls]').forEach((el) => el.remove());" +
      "Array.from(document.querySelectorAll('span')).filter((s) => (s.textContent || '').includes('harness'))" +
      ".forEach((s) => { let p = s; while (p && !(p.parentElement && p.parentElement.style.position === 'fixed')) p = p.parentElement; p?.parentElement?.remove(); }); 'ok'");
    shot(`2026-12-28-ux16-a1-${name}-${theme}.png`);
    done.push(`${name}-${theme}`);
  }
}
console.log(done.join("\n"));
