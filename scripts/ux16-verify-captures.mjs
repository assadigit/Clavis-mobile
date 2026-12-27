#!/usr/bin/env node
/**
 * UX Round 16 — the capture-set non-blank verifier (the m4-verify-captures
 * bottom half, ux16-shaped): every 2026-12-28-ux16-*.png is non-blank
 * (≥3 distinct colors, top color < 99.5%), the right viewport for its tag
 * (-small- → 360×740, else 390×844), and — for the picker rows — not the
 * Unknown-stage placeholder (distinct ≥ 3 already covers the blank case;
 * the picker check is the click landed, verified separately by eye).
 *
 *   node scripts/ux16-verify-captures.mjs
 */
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "docs", "assets");

const files = readdirSync(ASSETS).filter((f) => /^2026-12-28-ux16-[a-z0-9-]+-(light|dark)\.png$/.test(f));
if (files.length === 0) {
  console.error("ux16-verify-captures: no captures matched");
  process.exit(1);
}

const r = spawnSync(
  "python3",
  [
    "-c",
    `
from PIL import Image
from collections import Counter
import json, os
rows = []
for f in ${JSON.stringify(files)}:
    img = Image.open(os.path.join(${JSON.stringify(ASSETS)}, f)).convert("RGB")
    px = list(img.getdata())
    c = Counter(px)
    top, topn = c.most_common(1)[0]
    distinct = len(c)
    nonblank = distinct >= 3 and topn / len(px) < 0.995
    rows.append({"f": f, "w": img.size[0], "h": img.size[1], "distinct": distinct, "topfrac": round(topn/len(px), 4), "ok": nonblank})
print(json.dumps(rows))
`,
  ],
  { encoding: "utf8" },
);
if (r.status !== 0) throw new Error(r.stderr);
const rows = JSON.parse(r.stdout);
let bad = 0;
for (const row of rows) {
  if (!row.ok) {
    console.error(`NON-BLANK FAIL: ${row.f} distinct=${row.distinct} topfrac=${row.topfrac}`);
    bad++;
  }
  const small = row.f.includes("-small-");
  if (small ? row.w !== 360 || row.h !== 740 : row.w !== 390 || row.h !== 844) {
    console.error(`SIZE FAIL: ${row.f} ${row.w}x${row.h}`);
    bad++;
  }
}
console.log(`ux16 captures: ${rows.length - bad}/${rows.length} verified non-blank + sized`);
process.exit(bad === 0 ? 0 : 1);
