## Build Session 40, round 5 (§123) — {{DATE}} — the runner war: the release pipeline moves to GitHub-hosted runners

1. **THE DECISION (and why):** the v0.22.0 APK war died with the build
   boxes TWICE (rounds 1–4: the disk war, the OOM war; the fixed
   `build-all.sh` itself was lost with each recycle — the recipe survived
   only as prose). From §123 the release ritual runs on a GitHub-hosted
   runner from scripts committed to this repo
   (`.github/workflows/release-v0.22.0.yml` + `scripts/build-all.sh` +
   `scripts/create-release.py` + `scripts/graft-ledgers.py` +
   `scripts/report-status.py`): the gates, the build, the tag, the
   Release, the asset, the digest re-check, the ledger graft — one
   flight, one report. The trigger is the owner's (the Run button, or a
   push touching `scripts/**` / the workflow file); the fallback is
   unchanged — any capable box runs `bash scripts/build-all.sh`, the
   same source the runner reads.

2. **THE DISCIPLINE, PRESERVED:** the six gates run BEFORE anything
   ships; the tag is created only after the APK verifies; the D52 guard
   runs with `--require-tag` before anything is published; a tag is
   never moved and a release never re-uploaded over (create-release.py
   refuses); the §73 keystore stays in this private repo, read at
   prebuild by withAndroidSigning — it never leaves; no credential is
   ever written to a file (D48/§7): the runner's GITHUB_TOKEN is
   job-scoped to `contents: write`, and the env-var-only rule holds for
   any PAT a local box supplies.

3. **THE LEDGER (grafted by the run's own facts):** the APK
   {{APK_BYTES}} bytes, sha256 {{APK_SHA256}}; aapt versionCode
   {{VERSION_CODE}} / {{VERSION_NAME}} / minSdk {{MIN_SDK}} / {{ABI}};
   apksigner cert {{CERT}}… (the §73 lineage). Release {{RELEASE_ID}} at
   {{RELEASE_URL}}, the server-served asset digest byte-identical, and
   releases/latest returning {{TAG}}. The gates: {{GATES}}. The run:
   {{RUN_URL}}; the tree {{HEAD_SHA}}.

4. **THE REVERT:** delete the workflow and the scripts — the next release
   returns to the per-box ritual, unchanged. (The runner's cost rides the
   repo's Actions minutes; a private repo's free tier covers these
   flights comfortably.)

5. **THE HONESTY NOTE (recorded):** the device checklist remains the
   owner's test, as ever — the pipeline verifies what a machine can
   (gates, manifest, signer, digest); it cannot verify an install on the
   owner's phone. iOS stays out of scope (§63).
