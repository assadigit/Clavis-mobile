/**
 * The round's live probe #2 (dev-only): the group member rows' tiles.
 * Usage: node scripts/brand-probe2.mjs [url]
 */
import { execFileSync } from "node:child_process";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

const url = process.argv[2] ?? "http://127.0.0.1:5183/?stage=group&theme=dark";
ab("open", url);
ab("wait", "800");
const expr = `JSON.stringify((function(){
  const rows = document.querySelectorAll("[class*=min-h-14]");
  return Array.from(rows).slice(0, 5).map((row) => {
    const svg = row.querySelector("svg[viewBox='0 0 24 24']");
    const fills = svg ? Array.from(svg.querySelectorAll("path")).map((p) => p.getAttribute("fill")) : null;
    const name = row.textContent.slice(0, 24);
    return { name, fills };
  });
})())`;
console.log(ab("eval", expr).slice(0, 700));
