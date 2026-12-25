#!/usr/bin/env python3
"""report-status.py — the run's self-report (Session 40, round 5 — §123).

The pipeline has no API-side observer in its sandbox windows: a FAILED run
writes its own diagnosis back into the repo (STATUS.md inside the round-5
kit dir, committed + pushed) so the next window can read it, fix the fault,
and re-fly — the repo itself is the report channel. On success this script
does nothing (the graft step's commit is the success record).

Redaction, before anything is written: every value from keys/keystore.properties
(§73) and any line carrying a token-ish secret is stripped — no keystore
password, no GITHUB_TOKEN, ever lands in a commit or a log tail.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys

LOG_TAILS = ("/tmp/clavis-build.log", "/tmp/clavis-deploy.log", "/tmp/clavis-graft.log")
TAIL_LINES = 60


def main() -> None:
    # A phase whose outcome env is UNSET (a conductor shape without that
    # step — this workflow has no graft step) is ABSENT, not "unknown": a
    # green flight must not write a failed STATUS for a phase that never
    # existed. The green check below only counts phases that ran.
    outcomes = {k: v for k, v in ((k, os.environ.get(k)) for k in
                ("OUTCOME_RITUAL", "OUTCOME_DEPLOY", "OUTCOME_GRAFT")) if v is not None}
    if all(v == "success" for v in outcomes.values()):
        print("report-status: the run is green — the graft commit is the record; nothing to write.")
        return

    failed = [k.removeprefix("OUTCOME_").lower() for k, v in outcomes.items() if v == "failure"]
    not_reached = [k.removeprefix("OUTCOME_").lower() for k, v in outcomes.items() if v == "skipped"]
    run_url = os.environ.get("RUN_URL", "the run's Actions log")
    root = subprocess.run(["git", "rev-parse", "--show-toplevel"],
                          capture_output=True, text=True).stdout.strip() or "."

    # ── redaction set: every keystore.properties value + obvious secrets ──
    secrets: list[str] = []
    props = os.path.join(root, "keys", "keystore.properties")
    try:
        for line in open(props, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                value = line.split("=", 1)[1].strip()
                if value:
                    secrets.append(value)
    except OSError:
        pass
    for env_name in ("GITHUB_TOKEN", "CLAVIS_GH_TOKEN", "CLAVIS_PUSH_TOKEN"):
        v = os.environ.get(env_name)
        if v:
            secrets.append(v)

    def redact(text: str) -> str:
        for s in secrets:
            if s:
                text = text.replace(s, "[REDACTED]")
        # Belt and braces: password=… / Authorization headers.
        text = re.sub(r"(password|passwd|Authorization|Bearer)\s*[=:]\s*\S+", r"\1=[REDACTED]", text)
        return text

    parts = [
        "# STATUS — Session 40 round 5 (the runner war): a failed flight",
        "",
        f"- The run: {run_url}",
        f"- The failed phases: {', '.join(failed) or '(none — a step errored outside the named phases)'}"
        + (f" (not reached: {', '.join(not_reached)})" if not_reached else ""),
        "- Phases: ritual=build-all.sh, deploy=create-release.py, graft=graft-ledgers.py",
        "",
        "The kit (this directory) stays in place: fix the fault, push to `scripts/**`",
        "or the workflow file, and the pipeline re-flies itself. The fallback",
        "(a capable box: `bash scripts/build-all.sh`) is unchanged.",
    ]
    for log in LOG_TAILS:
        if not os.path.exists(log):
            continue
        lines = open(log, encoding="utf-8", errors="replace").read().splitlines()
        if not lines:
            continue
        tail = "\n".join(lines[-TAIL_LINES:])
        parts += ["", f"## tail of {log}", "", "```", redact(tail), "```"]

    status_path = os.path.join(root, "docs", "ledger", "session-40-round-5", "STATUS.md")
    os.makedirs(os.path.dirname(status_path), exist_ok=True)
    with open(status_path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts) + "\n")
    print(f"report-status: wrote {status_path} (phases: {', '.join(failed)})")

    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("CLAVIS_GH_TOKEN")
    if not tok:
        print("report-status: no env token — STATUS.md is local; push it when credentialed.")
        return
    helper = (
        "!f() { test \"$1\" = get && "
        "printf 'username=token\\npassword=%s\\n' \"$CLAVIS_PUSH_TOKEN\"; }; f"
    )
    env = dict(os.environ, CLAVIS_PUSH_TOKEN=tok)
    subprocess.run(["git", "add", "--", "docs/ledger/session-40-round-5/STATUS.md"], cwd=root)
    r = subprocess.run(
        ["git", "-c", "user.name=Z User", "-c", "user.email=z@container", "commit", "-m",
         f"docs: Session 40 round-5 STATUS — the flight failed at {', '.join(failed)} "
         "(the STATUS carries the redacted log tails; fix + re-fly via a scripts/** push)",
         "--", "docs/ledger/session-40-round-5/STATUS.md"],
        cwd=root, capture_output=True, text=True, env=env)
    if r.returncode != 0:
        print(f"report-status: STATUS commit failed: {r.stderr.strip()}")
        return
    r = subprocess.run(
        ["git", "-c", "credential.helper=", "-c", f"credential.helper={helper}",
         "push", "origin", "HEAD:main"],
        cwd=root, capture_output=True, text=True, env=env)
    print("report-status: STATUS pushed." if r.returncode == 0
          else f"report-status: STATUS push failed: {r.stderr.strip()}")


if __name__ == "__main__":
    main()
