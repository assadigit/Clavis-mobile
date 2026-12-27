#!/usr/bin/env python3
"""
M4 — the safety gate (the pack's TESTS/VLM_VISUAL_VERIFICATION.md, MANDATORY):
every capture OCR-scanned + secret-shape-swept BEFORE any VLM submission
(the desktop D5 discipline: tesseract + regex over the pixels).

  python3 scripts/m4-safety-sweep.py

Verdicts: ALLOW (FAKE-only, no secret shape) / FLAG (a shape to adjudicate
before submission). The harness is FAKE-only by construction; this sweep is
the independent pixel-level proof (the D5 §1 discipline).
"""
import json
import os
import re
import subprocess
import sys

ASSETS = "docs/assets"
FILES = sorted(
    f for f in os.listdir(ASSETS)
    if re.match(r"^2026-12-27-m4(-(small|rtl))?-[a-z]+-(light|dark)\.png$", f)
)

# The secret shapes (the D5 §1 family, mobile-extended): credential-ish
# prefixes, AWS/Slack/OpenAI key shapes, long hex/base64 runs, JWTs,
# "password:"/"secret:" label-value pairs — none of which the FAKE fixture
# carries in a real form.
SHAPES = [
    (r"ghp_[A-Za-z0-9]{20,}", "github PAT"),
    (r"gho_[A-Za-z0-9]{20,}", "github OAuth"),
    (r"github_pat_[A-Za-z0-9_]{20,}", "github fine-grained PAT"),
    (r"AKIA[0-9A-Z]{16}", "AWS key id"),
    (r"sk-[A-Za-z0-9]{20,}", "sk- API key"),
    (r"xox[baprs]-[A-Za-z0-9-]{10,}", "slack token"),
    (r"Bearer\s+[A-Za-z0-9._-]{20,}", "bearer token"),
    (r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}", "JWT"),
    (r"(?i)passw(or)?d\s*[:=]\s*\S{6,}", "password label"),
    (r"(?i)secret\s*[:=]\s*[A-Za-z0-9]{10,}", "secret label"),
    (r"[A-Fa-f0-9]{32,}", "hex run 32+"),
    (r"[A-Za-z0-9+/]{40,}={0,2}", "base64 run 40+"),
]

rows = []
for f in FILES:
    txt = subprocess.run(
        ["tesseract", os.path.join(ASSETS, f), "stdout", "--psm", "3", "-l", "eng"],
        capture_output=True, text=True, timeout=60,
    ).stdout
    hits = []
    for pattern, label in SHAPES:
        for m in re.finditer(pattern, txt):
            hits.append(f"{label}: {m.group(0)[:24]}…")
    # the FAKE-prefix discipline: entry names carry FAKE (fixtures)
    rows.append({"f": f, "chars": len(txt.strip()), "hits": hits})

flags = [r for r in rows if r["hits"]]
print(f"safety sweep: {len(rows)} captures OCR-scanned, {len(rows) - len(flags)} ALLOW, {len(flags)} FLAG")
for r in flags:
    print(f"FLAG {r['f']}: {r['hits']}")
with open("docs/assets/2026-12-27-m4-vlm/safety-sweep.json", "w") as fh:
    json.dump(rows, fh, indent=1)
sys.exit(1 if flags else 0)
