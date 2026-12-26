/**
 * The 2026-12-26 enlargement round (§181 twin) — in-situ capture driver
 * for the phone's dev harness: every empty seat at its NEW enlarged size,
 * both themes, at a phone viewport (390x844).
 * Usage: node harness/capture-eu.mjs
 * Saves to docs/assets/2026-12-26-eu-m-<seat>-<theme>.png
 */
import { execFileSync } from "node:child_process";

const OUT = "/home/z/my-project/clavis-mobile/docs/assets";
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/2026-12-26-eu-m-${name}.png`], { timeout: 60000 });
  console.log("saved", name);
}
function openStage(stage, theme, extra = "") {
  ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? "&theme=dark" : ""}`);
  ab("wait", "700");
}

execFileSync("mkdir", ["-p", OUT]);
execFileSync("agent-browser", ["set", "viewport", "390", "844"]);

/* 1. The first-run welcome hero — the corrected vault, viewport-capped. */
for (const theme of ["light", "dark"]) {
  openStage("library", theme, "&empty=1");
  shot(`hero-${theme}`);
}

/* 2. The three tab views' empties (clean-slate vault): the star, the
      clock, the bin — all at the 264px step. */
for (const theme of ["light", "dark"]) {
  for (const stage of ["favoritesview", "recentview", "trashview"]) {
    openStage(stage, theme, "&empty=1");
    shot(`${stage}-${theme}`);
  }
}

/* 3. The quick sheet's nothing-yet — the vault at the 198px step. */
for (const theme of ["light", "dark"]) {
  openStage("recent", theme, "&empty=1");
  shot(`quick-nothing-${theme}`);
}

/* 4. The quick sheet's searched not-found — the magnifier at 198px. */
for (const theme of ["light", "dark"]) {
  openStage("recent", theme); // FAKE data
  ab("eval", `(() => {
    const input = document.querySelector('input');
    if (!input) return 'no input';
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, 'zzzz');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return 'typed';
  })()`);
  ab("wait", "500");
  shot(`quick-notfound-${theme}`);
}
console.log("ALL MOBILE CAPTURES DONE");
