/** UX16 A4 — the AFTER captures: the one-paragraph rule on both content
 * cards (item + document plain + document rich), collapsed and expanded,
 * both themes. */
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

const STAGES = [
  ["detail", "detail", "&item=fake-item-2"],
  ["docdetail", "docdetail", ""],
  ["docdetailrich", "docdetail", "&doc=fake-doc-group-2"],
];
ab("set", "viewport", "390", "844");
const done = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of STAGES) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
    ab("wait", "1200");
    strip();
    shot(`2026-12-28-ux16-a4-${name}-${theme}.png`);
    // the expanded state
    ab("eval", "(() => { const b = [...document.querySelectorAll('[role=button]')].find(x => x.textContent.trim() === 'View full'); b?.click(); return 'ok'; })()");
    ab("wait", "300");
    strip();
    shot(`2026-12-28-ux16-a4-${name}full-${theme}.png`);
    done.push(`${name}-${theme} ×2`);
  }
}
console.log(done.join("\n"));
