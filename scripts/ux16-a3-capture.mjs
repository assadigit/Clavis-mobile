/** UX16 A3 — the AFTER captures: the Recent page's Clear seat + the confirm
 * dialog + the cleared empty state, both themes. */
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

ab("set", "viewport", "390", "844");
const done = [];
for (const theme of ["light", "dark"]) {
  ab("open", `${BASE}/?stage=recentview${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "1200");
  strip();
  shot(`2026-12-28-ux16-a3-recentview-${theme}.png`);
  // the confirm dialog open
  ab("eval", "(() => { const c = [...document.querySelectorAll('[role=button]')].find(b => b.textContent.trim() === 'Clear'); c?.click(); return 'ok'; })()");
  ab("wait", "400");
  strip();
  shot(`2026-12-28-ux16-a3-clearconfirm-${theme}.png`);
  // confirm → the empty state
  ab("eval", "(() => { const cs = [...document.querySelectorAll('[role=button]')].filter(b => b.textContent.trim() === 'Clear'); cs[cs.length-1]?.click(); return 'ok'; })()");
  ab("wait", "500");
  strip();
  shot(`2026-12-28-ux16-a3-cleared-${theme}.png`);
  done.push(`${theme} × 3`);
}
console.log(done.join("\n"));
