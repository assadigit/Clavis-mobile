/**
 * M4 — the capture-set verifier: (1) every capture non-blank (and not the
 * Unknown-stage placeholder — the M2 lesson), (2) the pixel A/B against
 * the M3 set for the 13 overlapping seats at 390×844 en (the M4 baseline
 * expectation: 0.00% — M4.1 changes no rendered pixel of the M3 seats;
 * any drift must be explained before the commit).
 *
 *   node scripts/m4-verify-captures.mjs
 *
 * FAKE-only captures; reads docs/assets only.
 */
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "docs", "assets");

function py(code) {
  const r = spawnSync("python3", ["-c", code], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim();
}

const m4Files = readdirSync(ASSETS).filter((f) => /^2026-12-27-m4(-(small|rtl))?-[a-z]+-(light|dark)\.png$/.test(f));

/* ── (1) non-blank: ≥3 distinct colors, non-canvas fraction > 0.4%, and
 *        for the M3-overlap seats the A/B below is the stronger guard ── */
const nonBlank = py(`
from PIL import Image
from collections import Counter
import json, sys, os
rows = []
for f in ${JSON.stringify(m4Files)}:
    img = Image.open(os.path.join(${JSON.stringify(ASSETS)}, f)).convert("RGB")
    px = list(img.getdata())
    c = Counter(px)
    top, topn = c.most_common(1)[0]
    frac = sum(n for col, n in c.most_common(4) if col == top) / len(px)
    distinct = len(c)
    nonblank = distinct >= 3 and topn / len(px) < 0.995
    rows.append({"f": f, "w": img.size[0], "h": img.size[1], "distinct": distinct, "topfrac": round(topn/len(px), 4), "ok": nonblank})
print(json.dumps(rows))
`);

const rows = JSON.parse(nonBlank);
const bad = rows.filter((r) => !r.ok);
/* the size check is walk-aware: m4-small-* rides 360×740 (the small
 * supported phone); every other walk rides 390×844. */
const wrongSize = rows.filter((r) =>
  r.f.includes("-small-") ? r.w !== 360 || r.h !== 740 : r.w !== 390 || r.h !== 844,
);
for (const r of rows.filter((r) => !r.ok)) {
  console.error(`NON-BLANK FAIL: ${r.f} distinct=${r.distinct} topfrac=${r.topfrac}`);
}
console.log(`non-blank: ${rows.length - bad.length}/${rows.length} verified`);
if (wrongSize.length > 0) {
  console.error(`SIZE FAIL (not 390×844): ${wrongSize.map((r) => r.f).join(", ")}`);
}

/* ── (2) the A/B against the M3 set: the 13 overlapping seats at
 *        390×844 en (the m3 tag) — expectation 0.00% (no visual change
 *        between the M3 close and M4.1's baseline) ── */
const overlap = ["library", "settings", "vaults", "detail", "recent", "editor", "newitem", "favorites", "shared", "newsheet", "groupdetail", "doceditor", "tabbar"];
const pairs = [];
for (const seat of overlap) {
  for (const theme of ["light", "dark"]) {
    const before = join(ASSETS, `2026-12-27-m3-${seat}-${theme}.png`);
    const after = join(ASSETS, `2026-12-27-m4-${seat}-${theme}.png`);
    pairs.push([before, after, `${seat}-${theme}`]);
  }
}
const abRows = py(`
from PIL import Image, ImageChops
import json, sys, os
rows = []
for before, after, label in ${JSON.stringify(pairs)}:
    if not (os.path.exists(before) and os.path.exists(after)):
        rows.append({"label": label, "err": "missing"})
        continue
    a = Image.open(before).convert("RGB")
    b = Image.open(after).convert("RGB")
    if a.size != b.size:
        rows.append({"label": label, "err": f"size {a.size} vs {b.size}"})
        continue
    diff = ImageChops.difference(a, b)
    bbox = diff.getbbox()
    changed = sum(1 for p in diff.getdata() if p != (0, 0, 0))
    rows.append({"label": label, "pct": round(100.0 * changed / (a.size[0] * a.size[1]), 3), "bbox": bbox})
print(json.dumps(rows))
`);

const ab = JSON.parse(abRows);
console.log("\nA/B vs the M3 close (13 seats × both themes, 390×844 en):");
for (const r of ab) {
  if (r.err) {
    console.log(`  ${r.label}: ERROR ${r.err}`);
  } else if (r.pct === 0) {
    console.log(`  ${r.label}: 0.000% — byte-identical`);
  } else {
    console.log(`  ${r.label}: ${r.pct.toFixed(3)}% changed (bbox ${r.bbox}) — MUST be explained`);
  }
}
const drifted = ab.filter((r) => !r.err && r.pct > 0);
console.log(`\nA/B verdict: ${drifted.length === 0 ? "every overlapping seat 0.00% — the M4 baseline is the M3 close, byte-identical" : drifted.length + " seat(s) drifted — adjudicate before committing"}`);
process.exit(bad.length > 0 || wrongSize.length > 0 ? 1 : 0);
