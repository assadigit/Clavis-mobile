/** UX16 A8 — the AFTER captures: the picker levels open on the avatar tap
 * (the emoji side + the lucide side), both themes. */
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
  // the EMOJI side (a no-iconName item — the default side)
  ab("open", `${BASE}/?stage=editor&item=fake-item-4${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "1500");
  ab("eval", "(() => { const el = document.querySelector('[aria-label=\"Pick an emoji\"]'); el?.click(); return 'ok'; })()");
  ab("wait", "900");
  strip();
  shot(`2026-12-28-ux16-a8-emojipicker-${theme}.png`);
  // the LUCIDE side (an iconName-bearing item)
  ab("open", `${BASE}/?stage=editor&item=fake-item-0${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "1500");
  ab("eval", "(() => { const el = document.querySelector('[aria-label=\"Pick an icon\"]'); el?.click(); return 'ok'; })()");
  ab("wait", "900");
  strip();
  shot(`2026-12-28-ux16-a8-iconpicker-${theme}.png`);
  done.push(`emojipicker-${theme}`, `iconpicker-${theme}`);
}
console.log(done.join("\n"));
