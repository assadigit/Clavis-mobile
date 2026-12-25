/**
 * UX Round 14 M2 — the editors' AFTER captures (A3 the pencil walk, A4 the
 * pill, A5 the note chip), both themes. The detail walk needs the TAP
 * (Reveal → the pencil appears), so this driver does the walk per theme.
 */
import { execFileSync } from "node:child_process";

const OUT = "/home/z/clavis-mobile/docs/assets";
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/${name}`], { timeout: 60000 });
}

for (const theme of ["light", "dark"]) {
  // A5 + the full-state pencil: the Postal code item (note + full value).
  ab("open", `${BASE}/?stage=detail&item=fake-item-4${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m2-after-note-chip-${theme}.png`);
  // A3's walk: the masked Gmail item — Reveal → the pencil appears.
  ab("open", `${BASE}/?stage=detail&item=fake-item-0${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m2-after-masked-${theme}.png`);
  const snap = ab("snapshot");
  const m = /- button "Reveal" \[ref=(\w+)\]/.exec(snap);
  if (m) {
    ab("click", m[1]);
    ab("wait", "500");
    shot(`2026-12-25-ux14-m2-after-revealed-${theme}.png`);
  }
  // A4: the editor's note pill (content-seeded open).
  ab("open", `${BASE}/?stage=editor&item=fake-item-4${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
  shot(`2026-12-25-ux14-m2-after-note-pill-${theme}.png`);
}
console.log("m2 after captures done");
