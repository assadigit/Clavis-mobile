#!/usr/bin/env python3
"""graft-ledgers.py — the ledger half of the release (Session 40, round 5 — §123).

After create-release.py has shipped v0.22.0, this grafts the session's
records INTO the repo, in the house formats:

  - BUILD_LOG.md    : the round-5 addendum APPENDED at the tail;
  - DECISIONS.md    : the §123 entry APPENDED at the tail;
  - HANDOFF.md      : REWRITTEN with the post-release successor handoff;
  - CHANGELOG.md    : untouched — the Session-40 entry already exists and
                      carries no unresolved channel claim (nothing to graft).

The kit under docs/ledger/session-40-round-5/ is consumed and removed
(the graft is its own record). Placeholders {{KEY}} resolve from
apk-facts.json + release-facts.json + env (RUN_URL, DATE, HEAD_SHA) —
and the graft is all-or-nothing: every placeholder must resolve BEFORE
any file is touched.

Idempotence: a kit directory that is absent means the graft already ran —
exit 0 having done nothing (a re-run of the whole pipeline is a no-op).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from datetime import date

REPO_DEFAULT = "assadigit/Clavis-mobile"
COMMIT_MSG = (
    "release: v0.22.0 — the runner war's ledger (Session 40 round 5, §123: the "
    "BUILD_LOG/DECISIONS/HANDOFF records grafted from the release run's own facts; "
    "the round-5 kit consumed; HANDOFF passes the next round to §121's multi-vault)"
)


def die(msg: str) -> None:
    print(f"graft-ledgers: FATAL: {msg}", file=sys.stderr)
    sys.exit(1)


def git_root() -> str:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"],
                       capture_output=True, text=True)
    if r.returncode != 0:
        die("not inside the repo")
    return r.stdout.strip()


def interpolate(text: str, values: dict) -> str:
    missing = sorted(set(re.findall(r"\{\{(\w+)\}\}", text)) - set(values))
    if missing:
        die(f"unresolved placeholders in the kit: {', '.join(missing)} "
            "(the graft refuses half-substituted ledgers)")
    return re.sub(r"\{\{(\w+)\}\}", lambda m: str(values[m.group(1)]), text)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--from", dest="kit", required=True, help="the kit dir")
    ap.add_argument("--facts", required=True, help="apk-facts.json")
    ap.add_argument("--release-facts", required=True, help="release-facts.json")
    ap.add_argument("--repo", default=REPO_DEFAULT)
    args = ap.parse_args()

    root = git_root()
    kit = os.path.join(root, args.kit)
    if not os.path.isdir(kit):
        print("graft-ledgers: the kit dir is absent — the graft already ran; no-op.")
        return

    facts = json.load(open(os.path.join(root, args.facts)))
    rel = json.load(open(os.path.join(root, args.release_facts)))
    if rel.get("already_live"):
        die("the release reports already-live (no fresh facts) — the ledgers were "
            "grafted by the original run; this re-run has nothing to do.")
    values = {
        "TAG": rel["tag"], "DATE": date.today().isoformat(),
        "RELEASE_ID": rel["release_id"], "RELEASE_URL": rel["release_url"],
        "ASSET_NAME": rel["asset_name"], "APK_SHA256": rel["apk_sha256"],
        "APK_BYTES": f"{rel['apk_bytes']:,}",
        "VERSION_NAME": facts["versionName"], "VERSION_CODE": facts["versionCode"],
        "MIN_SDK": facts["minSdk"], "ABI": facts["abi"], "CERT": facts["cert"],
        "RUN_URL": os.environ.get("RUN_URL", "the run's Actions log"),
        "HEAD_SHA": rel.get("head", ""),
        "GATES": ("typecheck ×4 ZERO, vitest 408/408, ESLint, token lint, "
                  "AA contrast 30/30, the D52 guard green with --require-tag"),
    }

    # Read + interpolate everything FIRST (all-or-nothing).
    bl_kit = os.path.join(kit, "BUILD_LOG-addendum.md")
    de_kit = os.path.join(kit, "DECISIONS-entry.md")
    ho_kit = os.path.join(kit, "HANDOFF.md")
    for p in (bl_kit, de_kit, ho_kit):
        if not os.path.isfile(p):
            die(f"the kit lacks {os.path.basename(p)}")
    bl_text = interpolate(open(bl_kit, encoding="utf-8").read(), values)
    de_text = interpolate(open(de_kit, encoding="utf-8").read(), values)
    ho_text = interpolate(open(ho_kit, encoding="utf-8").read(), values)

    # BUILD_LOG / DECISIONS: append at the tail (the house order).
    for target, addition in (("BUILD_LOG.md", bl_text), ("DECISIONS.md", de_text)):
        path = os.path.join(root, target)
        body = open(path, encoding="utf-8").read()
        if addition.strip() in body:
            print(f"graft-ledgers: {target} already carries this entry — skipped.")
            continue
        if body and not body.endswith("\n"):
            body += "\n"
        with open(path, "a", encoding="utf-8") as f:
            f.write(("\n" if body.strip() else "") + addition.rstrip("\n") + "\n")
        print(f"graft-ledgers: appended to {target}")

    # HANDOFF: the full rewrite (each session's successor).
    with open(os.path.join(root, "HANDOFF.md"), "w", encoding="utf-8") as f:
        f.write(ho_text.rstrip("\n") + "\n")
    print("graft-ledgers: HANDOFF.md rewritten")

    # Consume the kit + commit everything it touched, as ONE commit (the
    # deletions staged together with the ledger edits — a pathspec'd commit
    # would strand the staged deletions in the index). The adds are scoped
    # to the four paths: the build's untracked outputs never ride a ledger
    # commit.
    import shutil
    shutil.rmtree(kit, ignore_errors=True)
    kit_posix = args.kit.rstrip("/")
    r = subprocess.run(
        ["git", "add", "-A", "--", kit_posix, "BUILD_LOG.md", "DECISIONS.md", "HANDOFF.md"],
        cwd=root, capture_output=True, text=True)
    if r.returncode != 0:
        die(f"git add failed: {r.stderr.strip()}")
    r = subprocess.run(
        ["git", "-c", "user.name=Z User", "-c", "user.email=z@container",
         "commit", "-m", COMMIT_MSG],
        cwd=root, capture_output=True, text=True)
    if r.returncode != 0:
        die(f"the ledger commit failed: {r.stderr.strip()}")

    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("CLAVIS_GH_TOKEN")
    if tok:
        helper = (
            "!f() { test \"$1\" = get && "
            "printf 'username=token\\npassword=%s\\n' \"$CLAVIS_PUSH_TOKEN\"; }; f"
        )
        env = dict(os.environ, CLAVIS_PUSH_TOKEN=tok)
        r = subprocess.run(
            ["git", "-c", "credential.helper=", "-c", f"credential.helper={helper}",
             "push", "origin", "HEAD:main"],
            cwd=root, capture_output=True, text=True, env=env)
        if r.returncode != 0:
            die(f"the ledger push failed: {r.stderr.strip()}")
        print("graft-ledgers: pushed to main.")
    else:
        print("graft-ledgers: no env token — the ledger commit is local; push it with "
              "the next credential (env-var only, D48/§7).")
    print("graft-ledgers: COMPLETE — the ledgers carry the release.")


if __name__ == "__main__":
    main()
