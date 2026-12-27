/** UX16 A7 — the AFTER captures: the starless list rows (Library +
 * Favorites), the detail star's live toggle (the fixed seat), both themes. */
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
  for (const [name, stage] of [["library", "library"], ["favoritesview", "favoritesview"]]) {
    ab("open", `${BASE}/?stage=${stage}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1500");
    strip();
    shot(`2026-12-28-ux16-a7-${name}-${theme}.png`);
    done.push(`${name}-${theme}`);
  }
  // the detail star's live toggle: open the Postal code detail, star it
  ab("open", `${BASE}/?stage=library${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "1500");
  ab("eval", "(() => { const rows = [...document.querySelectorAll('[role=button]')].filter(b => b.textContent.includes('FAKE Postal code')); rows[rows.length-1]?.click(); return 'ok'; })()");
  ab("wait", "600");
  shot(`2026-12-28-ux16-a7-detail-unstarred-${theme}.png`);
  ab("eval", "(() => { const star = [...document.querySelectorAll('[role=button]')].find(b => (b.getAttribute('aria-label') || '').startsWith('Favorite ')); star?.click(); return 'ok'; })()");
  ab("wait", "600");
  strip();
  shot(`2026-12-28-ux16-a7-detail-starred-${theme}.png`);
  // unstar to leave the fixture clean
  ab("eval", "(() => { const star = [...document.querySelectorAll('[role=button]')].find(b => (b.getAttribute('aria-label') || '').startsWith('Unfavorite ')); star?.click(); return 'ok'; })()");
  ab("wait", "400");
  done.push(`detail-unstarred-${theme}`, `detail-starred-${theme}`);
}
console.log(done.join("\n"));
