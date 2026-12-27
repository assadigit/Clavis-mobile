/** UX16 A6 — the AFTER captures: the header boundary on all THREE detail
 * variants (item, group, document), both themes, both viewports. */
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
  ["detail", "detail", "&item=fake-item-0"],
  ["groupdetail", "groupdetail", ""],
  ["docdetail", "docdetail", ""],
];
const done = [];
for (const [vw, vh, tag] of [[390, 844, ""], [360, 740, "-small"]]) {
  ab("set", "viewport", String(vw), String(vh));
  for (const theme of ["light", "dark"]) {
    for (const [name, stage, extra] of STAGES) {
      ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
      ab("wait", "1200");
      strip();
      shot(`2026-12-28-ux16-a6-${name}${tag}-${theme}.png`);
      done.push(`${name}${tag}-${theme}`);
    }
  }
}
console.log(done.join("\n"));
