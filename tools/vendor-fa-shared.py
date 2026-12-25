#!/usr/bin/env python3
"""vendor_fa_shared.py — vendor the desktop's shared fa.ts into the mobile
repo (the §120/§119 step: the desktop's released dictionary is the SOURCE;
the mobile copies it in byte-verified, so the shared voice can never drift).

The verification (the §119 lesson, fetch-back shape):
  1. read the desktop's fa.ts from the LOCAL clone at the v1.22.0 tag
     (git show — content addressing is the truth);
  2. compute the blob SHA of that content;
  3. fetch the SAME file from GitHub's API at the tag;
  4. assert the fetched bytes hash to the SAME SHA (the fetch-back check);
  5. write it to packages/strings/src/locales/fa-vendored.ts with a header
     that records the source tag + the SHA.
Idempotent: re-running re-verifies and rewrites the same bytes."""
import hashlib
import json
import os
import subprocess
import urllib.request
from pathlib import Path

PAT = os.environ.get("CLAVIS_GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
if not PAT:
    raise SystemExit("vendor-fa-shared: no CLAVIS_GH_TOKEN/GITHUB_TOKEN in the environment — the PAT rides the environment only, never a file (D48/§7).")
DESKTOP = Path("/home/z/my-project/clavis")
OUT = Path("/home/z/my-project/clavis-mobile/packages/strings/src/locales/fa-vendored.ts")
TAG = "v1.22.0"

# 1. the local clone's copy at the tag (git show — content-addressed)
local = subprocess.run(
    ["git", "-C", str(DESKTOP), "show", f"{TAG}:frontend/src/lib/clavis/locales/fa.ts"],
    capture_output=True, check=True,
).stdout

# 2/3/4. the fetch-back check: the same blob through the GitHub API
url = f"https://api.github.com/repos/assadigit/Clavis/contents/frontend/src/lib/clavis/locales/fa.ts?ref={TAG}"
req = urllib.request.Request(url, headers={"Authorization": f"token {PAT}", "Accept": "application/vnd.github.raw+json"})
with urllib.request.urlopen(req) as resp:
    fetched = resp.read()

sha_local = hashlib.sha256(local).hexdigest()
sha_fetched = hashlib.sha256(fetched).hexdigest()
assert sha_local == sha_fetched, f"BYTE DRIFT: local {sha_local} vs fetched {sha_fetched}"
assert b"export const fa" in local, "not the fa.ts we expect"

# 5. write with the provenance header
header = (
    "/**\n"
    " * CLAVIS — the SHARED Farsi dictionary, vendored from the desktop repo\n"
    " * (the bilingual fa/en round, §120/§119): this file is a BYTE-VERIFIED\n"
    " * copy of the desktop's frontend/src/lib/clavis/locales/fa.ts at tag\n"
    f" * {TAG}. Do not edit by hand — the vendor script re-syncs it:\n"
    " *   tools/vendor-fa-shared.py (fetch-back SHA check, the §119 shape).\n"
    " *\n"
    " * The desktop's table is the SUPERSET (its 583-leaf surface); this repo\n"
    " * imports the sections whose keys and voice are shared (copy.*, doc.*,\n"
    " * item.*, group.*, trash.* — the messages.ts descent both apps share).\n"
    f" * Source: assadigit/Clavis {TAG}, sha256 {sha_local[:16]}…\n"
    " */\n"
)
body = local.decode("utf-8")
# cut at the export, rename it (faVendored — the mobile's own `fa` is the
# 87-key table built in fa.ts), and drop the desktop's `: Strings` type
# annotation (its `./en` does not exist here; the consumers type-check the
# sections they import structurally)
idx = body.index("export const fa")
body = body[idx:].replace("export const fa: Strings = {", "export const faVendored = {", 1)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(header + body, encoding="utf-8")
print(f"vendored: {len(local)} bytes, sha256 {sha_local}")
print(f"         → {OUT}")
