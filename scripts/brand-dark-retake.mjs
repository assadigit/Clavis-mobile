/**
 * The dark-flip retake (dev-only): probes the harness's dark page for the
 * flip-ink (#F3F6F9 — tokens.dark.text); if the Appearance override took,
 * retakes the round's dark AFTER captures.
 */
import { execFileSync } from "node:child_process";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", name], { timeout: 60000 });
}
const OUT = "/home/z/my-project/repos/Clavis-mobile/docs/assets";

ab("open", "http://127.0.0.1:5183/?stage=recent&theme=dark");
ab("wait", "2500");
const probe = ab(
  "eval",
  `JSON.stringify((function(){ let ink=0, brand=0; for (const svg of document.querySelectorAll("svg[viewBox='0 0 24 24']")) { const fills=Array.from(svg.querySelectorAll("path")).map(p=>p.getAttribute("fill")); if (fills.includes("#F3F6F9")) ink++; if (fills.includes("#4285f4")) brand++; } return {svgs: document.querySelectorAll("svg").length, ink, brand}; })())`,
);
console.log(probe);
if (!probe.includes('"ink":0')) {
  for (const [name, stage, extra] of [
    ["recent", "recent", ""],
    ["detail", "detail", "&item=fake-item-0"],
    ["group", "group", ""],
    ["editor", "editor", "&item=fake-item-0"],
  ]) {
    ab("open", `http://127.0.0.1:5183/?stage=${stage}${extra}&theme=dark`);
    ab("wait", "700");
    shot(`${OUT}/2026-12-24-brand-after-phone-${name}-dark.png`);
    console.log(`${name}-dark retaken`);
  }
  // the picker's Brands tab (tap walk)
  ab("open", "http://127.0.0.1:5183/?stage=editor&item=fake-item-0&theme=dark");
  ab("wait", "700");
  const s1 = ab("snapshot");
  const adv = (s1.slice(s1.indexOf("Advanced options"), s1.indexOf("Advanced options") + 80).match(/\[ref=(e\d+)\]/) || [])[1];
  if (!adv) throw new Error("advanced row not found");
  ab("click", adv);
  ab("wait", "300");
  const s2 = ab("snapshot");
  const trig = (s2.slice(s2.indexOf("Pick an icon") - 40, s2.indexOf("Pick an icon") + 60).match(/\[ref=(e\d+)\]/) || [])[1];
  if (!trig) throw new Error("trigger not found");
  ab("click", trig);
  ab("wait", "500");
  const s3 = ab("snapshot");
  const b = s3.indexOf("Brands");
  const ref = (s3.slice(b - 60, b + 30).match(/\[ref=(e\d+)\]/) || [])[1];
  if (ref) {
    ab("click", ref);
    ab("wait", "700");
    shot(`${OUT}/2026-12-24-brand-after-phone-picker-brands-dark.png`);
    console.log("picker-brands-dark retaken");
  }
} else {
  console.log("FLIP STILL LIGHT — retake skipped");
}
