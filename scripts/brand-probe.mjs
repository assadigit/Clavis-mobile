/**
 * The round's live probe (dev-only): reads the harness DOM for the brand
 * SVGs — the render-verification discipline (the desktop §173 lesson:
 * generated tables are verified by RENDERING, not data-shape checks).
 * Usage: node scripts/brand-probe.mjs
 */
import { execFileSync } from "node:child_process";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

const url = process.argv[2] ?? "http://127.0.0.1:5183/?stage=recent";
ab("open", url);
ab("wait", "800");
const expr = `JSON.stringify((function(){
  const out = { svgs: 0, brandGlyphs: [] };
  for (const svg of document.querySelectorAll("svg[viewBox='0 0 24 24']")) {
    out.svgs++;
    const fills = Array.from(svg.querySelectorAll("path")).map((p) => p.getAttribute("fill"));
    if (fills.length > 1) {
      out.brandGlyphs.push(fills);
    }
  }
  if (out.brandGlyphs.length === 0) {
    out.wells = Array.from(document.querySelectorAll("[class*=bg-well]")).slice(0, 8).map((w) => {
      const svg = w.querySelector("svg");
      const paths = svg ? Array.from(svg.querySelectorAll("path")).map((p) => p.getAttribute("fill")) : null;
      return { svg: !!svg, paths };
    });
  }
  return out;
})())`;
console.log(ab("eval", expr).slice(0, 1200));
