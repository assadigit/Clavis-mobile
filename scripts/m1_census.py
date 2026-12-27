#!/usr/bin/env python3
"""M1 capture census — the top colors per capture (the §192 A/B discipline).
Usage: python3 scripts/m1_census.py before|after [file-glob-suffix]"""
import collections, glob, os, sys
from PIL import Image

suffix = sys.argv[1] if len(sys.argv) > 1 else "before"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob(os.path.join(root, "docs/assets", f"2026-12-27-m1-{suffix}-*.png"))):
    im = Image.open(f).convert("RGB")
    c = collections.Counter(im.getdata())
    top = "  ".join(f"#{r:02X}{g:02X}{b:02X}:{n}" for (r, g, b), n in c.most_common(8))
    print(f"{os.path.basename(f):48} {top}")
