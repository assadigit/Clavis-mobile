/**
 * UX Round 16 A2 — the AFTER capture set (the retirement seats): the tab
 * bar (five tabs, NO key), the Library header (no key), the Recent page
 * (the honest replacement) — both themes at 390×844.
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
  ["tabbar", "tabbar", ""],
  ["library", "library", ""],
  ["recentview", "recentview", ""],
  ["favoritesview", "favoritesview", ""],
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
    shot(`2026-12-28-ux16-a2-${name}-${theme}.png`);
    done.push(`${name}-${theme}`);
  }
}
console.log(done.join("\n"));
