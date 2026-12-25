#!/usr/bin/env python3
"""create-release.py — the release half of the §78 ritual (Session 40, round 5 — §123).

The v0.21 flow's script, durable and patched for v0.22.0: after build-all.sh
has produced and VERIFIED the signed APK (apk-facts.json in hand), this
closes the release — in order, refusing anything destructive:

  1. the annotated tag vX.Y.Z is created at HEAD (never moved: a remote tag
     that exists at another commit is a refusal, not a re-point);
  2. the D52 five-place guard runs with --require-tag (the tag is its fifth
     place) — a mismatch refuses before anything is published;
  3. the tag is pushed (credentials: the environment's token via a one-shot
     credential helper — NEVER a file, D48/§7);
  4. the GitHub Release is created from the repo's paste-ready notes file;
  5. the APK is uploaded as `app-release.apk` (the §73 asset name the README
     documents);
  6. the SERVER-SERVED asset is downloaded back and its sha256 compared to
     the build's — the byte-identity check the §39 resolution ritualized;
  7. build/release-facts.json is written for the ledger graft.

Idempotence: when the tag AND the release with its APK asset already exist
(a re-run after a success), it exits 0 having moved nothing.

Token: GITHUB_TOKEN or CLAVIS_GH_TOKEN from the environment (the GitHub
runner provides GITHUB_TOKEN scoped to contents:write; a local box uses the
owner's PAT, env-var only). The token is never echoed, written, or committed.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request

REPO_DEFAULT = "assadigit/Clavis-mobile"
API = "https://api.github.com"
ASSET_NAME = "app-release.apk"  # the §73 asset name the README documents


def die(msg: str) -> "None":
    print(f"create-release: FATAL: {msg}", file=sys.stderr)
    sys.exit(1)


def token() -> str:
    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("CLAVIS_GH_TOKEN")
    if not tok:
        die("no GITHUB_TOKEN/CLAVIS_GH_TOKEN in the environment (env-var only — D48/§7).")
    return tok


def git(*args: str, cwd: str) -> str:
    r = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        die(f"git {' '.join(args)} failed: {r.stderr.strip()}")
    return r.stdout.strip()


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def api(method: str, path: str, tok: str, body: dict | None = None,
        accept: str = "application/vnd.github+json") -> tuple[int, dict | bytes]:
    url = path if path.startswith("http") else f"{API}{path}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", f"Bearer {tok}")
    req.add_header("Accept", accept)
    req.add_header("X-GitHub-Api-Version", "2022-11-28")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req) as resp:
            raw = resp.read()
            # Parse whenever the accept header implies JSON - "application/vnd.github+json"
        # included (the earlier startswith("application/json") check returned RAW
        # BYTES for every SUCCESS response, crashing the Release step on
        # created["id"]; the octet-stream asset download stays raw bytes).
        return resp.status, (json.loads(raw) if raw and "json" in accept else raw)
    except urllib.error.HTTPError as e:
        try:
            payload = e.read()
            parsed = json.loads(payload) if payload else {}
        except Exception:
            parsed = {}
        return e.code, parsed
    except urllib.error.URLError as e:
        die(f"network error on {url}: {e}")


def push_tag(tag: str, cwd: str, tok: str) -> None:
    """Push the tag; the env token rides a ONE-SHOT credential helper —
    never a file, never a URL, never an argument echo (D48/§7)."""
    helper = (
        "!f() { test \"$1\" = get && "
        "printf 'username=token\\npassword=%s\\n' \"$CLAVIS_PUSH_TOKEN\"; }; f"
    )
    env = dict(os.environ, CLAVIS_PUSH_TOKEN=tok)
    r = subprocess.run(
        ["git", "-c", "credential.helper=", "-c", f"credential.helper={helper}",
         "push", "origin", f"refs/tags/{tag}"],
        cwd=cwd, capture_output=True, text=True, env=env,
    )
    if r.returncode != 0:
        die(f"tag push failed: {r.stderr.strip()}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--tag", required=True, help="the vX.Y.Z tag")
    ap.add_argument("--title", required=True, help="the Release title")
    ap.add_argument("--notes-file", required=True, help="paste-ready Release body")
    ap.add_argument("--facts", required=True, help="apk-facts.json from build-all.sh")
    ap.add_argument("--tag-message", default=None,
                    help="the annotated tag's message (default: '<tag> — the release (the §78 ritual)')")
    ap.add_argument("--repo", default=REPO_DEFAULT)
    ap.add_argument("--out", default="build/release-facts.json")
    args = ap.parse_args()

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
    facts = json.load(open(os.path.join(root, args.facts)))
    apk_path = os.path.join(root, facts["path"])
    apk_sha = facts["sha256"]
    # The tag rides verbatim (vX.Y.Z - the house convention the D52 guard's
    # fifth place reads and the whole tag history carries). An earlier patch
    # stripped the v here, creating a local "0.22.0" the guard refused
    # ("no vX.Y.Z tag at HEAD") - the runner would hit the same wall; the
    # tag, the ref paths, the Release's tag_name and release-facts.json all
    # take args.tag exactly as passed.
    tag = args.tag

    tok = token()
    repo = args.repo

    # 0. The remote tag's state — a tag is never moved.
    status, remote_tag = api("GET", f"/repos/{repo}/git/ref/tags/{tag}", tok)
    head = git("rev-parse", "HEAD", cwd=root)
    if status == 200:
        tag_sha = remote_tag["object"]["sha"]  # type: ignore[index]
        # The annotated tag ref points at the TAG OBJECT; its commit differs.
        status2, tag_obj = api("GET", f"/repos/{repo}/git/tags/{tag}", tok)
        tag_commit = tag_obj["object"]["sha"] if status2 == 200 else tag_sha  # type: ignore[index]
        status3, release = api("GET", f"/repos/{repo}/releases/tags/{tag}", tok)
        if status3 == 200:
            assets = release.get("assets", [])  # type: ignore[index]
            if any(a.get("name") == ASSET_NAME for a in assets):
                print(f"create-release: {tag} already tagged and released with {ASSET_NAME} — "
                      "nothing moved (the war is won; see BUILD_LOG).")
                # §130's fix: the no-op path used to crash writing its facts
                # file — build/ never exists on a re-flight (the first flight
                # creates it in the build-half's own steps). mkdir the parent
                # so the idempotent re-flight exits 0, as designed.
                out_path = os.path.join(root, args.out)
                os.makedirs(os.path.dirname(out_path) or root, exist_ok=True)
                json.dump({"tag": tag, "already_live": True,
                           "release_url": release.get("html_url", "")},  # type: ignore[index]
                          open(out_path, "w"), indent=2)
                return
            die(f"tag {tag} exists but the release lacks {ASSET_NAME} — inspect manually; "
                "this tool never re-points or re-uploads.")
        if tag_commit != head:
            die(f"tag {tag} sits at {tag_commit[:8]} while HEAD is {head[:8]} — "
                "a tag is never moved; the release belongs to the tagged tree.")
        print(f"create-release: tag {tag} already at HEAD; resuming at the release step.")
    else:
        # 1. The annotated tag at HEAD (locally), then the D52 guard.
        # The tag carries its own identity via one-shot -c flags — the
        # RUNNER's git has none (the box-local flights never saw this; the
        # same shape the STATUS commit uses; never a config write).
        git("-c", "user.name=Z User", "-c", "user.email=z@container",
            "tag", "-a", tag, "-m", args.tag_message or f"{tag} — the release (the §78 ritual)", cwd=root)
        guard = subprocess.run(["node", "tools/check-version.mjs", "--require-tag"],
                               cwd=root, capture_output=True, text=True)
        print(guard.stdout.strip())
        if guard.returncode != 0:
            die(f"the D52 guard refused (five-place mismatch):\n{guard.stderr.strip()}")
        push_tag(tag, root, tok)
        print(f"create-release: pushed the annotated tag {tag} at {head[:8]}.")

    # 2. The Release, from the repo's paste-ready notes.
    notes = open(os.path.join(root, args.notes_file), encoding="utf-8").read()
    status, created = api("POST", f"/repos/{repo}/releases", tok, {
        "tag_name": tag,
        "target_commitish": head,
        "name": args.title,
        "body": notes,
        "draft": False,
        "prerelease": False,
    })
    if status not in (201,):
        if status == 422:
            die("release creation refused (422) — a release for this tag may already exist "
                "in a partial state; inspect it manually before re-running.")
        die(f"release creation failed ({status}): {created}")
    rel_id = created["id"]  # type: ignore[index]
    rel_url = created["html_url"]  # type: ignore[index]
    print(f"create-release: Release {rel_id} live at {rel_url}")

    # 3. The APK asset (§73's app-release.apk).
    upload = created["upload_url"].split("{")[0]  # type: ignore[index]
    up_url = f"{upload}?name={ASSET_NAME}"
    with open(apk_path, "rb") as f:
        apk_bytes = f.read()
    req = urllib.request.Request(up_url, data=apk_bytes, method="POST")
    req.add_header("Authorization", f"Bearer {tok}")
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("Content-Type", "application/octet-stream")
    try:
        with urllib.request.urlopen(req) as resp:
            asset = json.loads(resp.read())
    except urllib.error.HTTPError as e:
        die(f"asset upload failed ({e.code}): {e.read()[:500]!r}")
    asset_id = asset["id"]
    print(f"create-release: uploaded {ASSET_NAME} ({facts['bytes']:,} bytes, "
          f"sha256 {apk_sha[:16]}…) as asset {asset_id}")

    # 4. The server-served digest re-check (the §39 ritual): the asset as
    #    GitHub now serves it must be byte-identical to the build.
    status, served = api("GET", f"/repos/{repo}/releases/assets/{asset_id}", tok,
                         accept="application/octet-stream")
    if status != 200 or not isinstance(served, bytes):
        die(f"could not re-download the asset for the digest check ({status}).")
    served_sha = hashlib.sha256(served).hexdigest()
    digest_ok = served_sha == apk_sha
    print(f"create-release: server-served asset sha256 {served_sha}")
    print(f"create-release: digest byte-identical to the build: {digest_ok}")

    # 5. releases/latest must return the new tag (the §39 check).
    status, latest = api("GET", f"/repos/{repo}/releases/latest", tok)
    latest_ok = status == 200 and latest.get("tag_name") == tag  # type: ignore[index]
    print(f"create-release: releases/latest -> {latest.get('tag_name')} (expected {tag})")

    if not digest_ok:
        die("the server-served asset digest does NOT match the build — the release is "
            "up but unverified; inspect before announcing.")
    if not latest_ok:
        print("create-release: WARNING: releases/latest has not flipped yet "
              "(marking/sort lag) — re-check in a minute.")

    os.makedirs(os.path.join(root, os.path.dirname(args.out)), exist_ok=True)
    with open(os.path.join(root, args.out), "w") as f:
        json.dump({
            "tag": tag, "release_id": rel_id, "release_url": rel_url,
            "asset_name": ASSET_NAME, "asset_id": asset_id,
            "apk_sha256": apk_sha, "apk_bytes": facts["bytes"],
            "server_served_sha256": served_sha, "digest_ok": digest_ok,
            "latest_ok": latest_ok, "head": head, "already_live": False,
        }, f, indent=2)
    print(f"create-release: COMPLETE — {tag} tagged, Release {rel_id} live, asset verified.")
    print(f"create-release: wrote {args.out} for the ledger graft.")


if __name__ == "__main__":
    main()
