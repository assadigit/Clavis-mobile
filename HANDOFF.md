# Handoff — Clavis Mobile (Build Session 40, round 5 — the runner war: the v0.22.0 release pipeline is ARMED at nine commits; the workflow file itself awaits the owner's one-minute web-UI step — the App's permission wall on .github/workflows/)

**Where the project stands: the §122 code half is DONE and green — aa3fa3c
carries it (typecheck ×4 ZERO, vitest 408/408, ESLint, token lint, AA
contrast 30/30; D52's first three places at 0.22.0/24/24) and the release
notes are ready (`docs/releases/v0.22.0-release-notes.md`). What is NOT
done: the APK, the tag, the Release. The APK war died with its build boxes
TWICE (BUILD_LOG Session 40, rounds 1–4 — the disk war, the OOM war; the
round-4 box was IN FLIGHT when recycled, and the fixed
`scripts/build-all.sh` + `create-release.py` died with it each time, the
recipe surviving only as prose). Round 5 moved the release half to
GitHub-hosted runners (§123).**

**This window armed the kit — nine commits on main (e40e3c5 → 222cade):**

- `scripts/release-trigger.txt` — the marker (any scripts/** push re-flies);
- `scripts/build-all.sh` — the §78 build half: the six gates, the
  `CLAVIS_ENV=production` prebuild (CNG + the §73 signing injection), the
  §40 memory guards embedded (Xmx1536m / workers 2 / in-process Kotlin /
  no daemon, the newline-safe gradle.properties patch, the pkill
  hygiene), arm64-v8a, aapt/apksigner verification, `apk-facts.json`;
- `scripts/create-release.py` — the release half: the annotated tag (never
  moved), the D52 guard with `--require-tag`, the Release from the
  paste-ready notes, the `app-release.apk` asset, the server-served
  digest re-check, `build/release-facts.json`;
- `scripts/graft-ledgers.py` — the BUILD_LOG/DECISIONS appends + THIS
  file's rewrite, consuming `docs/ledger/session-40-round-5/`;
- `scripts/report-status.py` — a FAILED run writes STATUS.md (redacted)
  back into the repo; the repo is its own report channel;
- the round-5 ledger kit (BUILD_LOG-addendum + DECISIONS §123 + the
  post-release HANDOFF) + this interim HANDOFF.

**THE ONE MISSING PIECE — the workflow file itself
(`.github/workflows/release-v0.22.0.yml`): the GitHub App integration
that writes this repo can create every other path but CANNOT create
workflow files (the platform's separate workflows-write permission; the
write returns 403 "Resource not accessible by integration" on
.github/workflows/ paths specifically — verified twice, both the contents
and the trees APIs). THE OWNER'S ONE-MINUTE STEP closes it: open the repo
on github.com → Add file → Create new file → name it
`.github/workflows/release-v0.22.0.yml` → paste the content → Commit
directly to main. That commit IS the arming push — the workflow fires on
landing (its own path matches the trigger filter), or the Run button
(Actions → release-v0.22.0 → Run workflow) fires it afterward. If
Actions is disabled on the repo: Settings → Actions → General → Allow all
actions first. The conductor, verbatim: checkout (fetch-depth 0) →
oven/setup-bun@v2 → actions/setup-java@v4 Temurin 21 → `bash
scripts/build-all.sh` (id: ritual) → `python3 scripts/create-release.py
--tag v0.22.0 --title "Clavis Mobile v0.22.0 — Custom sorting + the
slimmer آیتم جدید" --notes-file docs/releases/v0.22.0-release-notes.md
--facts packages/app/android/app/build/outputs/apk/apk-facts.json` (id:
deploy, GITHUB_TOKEN) → `python3 scripts/graft-ledgers.py --from
docs/ledger/session-40-round-5 --facts …apk-facts.json --release-facts
build/release-facts.json` (id: graft, GITHUB_TOKEN + RUN_URL) →
`python3 scripts/report-status.py` (if: always, the three step outcomes
+ RUN_URL). Triggers: workflow_dispatch + push touching scripts/** or
the workflow file; permissions: contents: write; concurrency: the
release group, no cancel; the GITHUB_TOKEN's own commits never
re-trigger it.**

## The honest ledger for the record

- The round-4 addendum's "resume order in download/README.md" died with
  the box (this window's download/ held only the environment's
  placeholder) — the order it named is executed by the pipeline instead:
  the APK check → the tag push → create-release (patched for v0.22.0) →
  the ledger resolution.
- The pipeline re-executes the gates on the EXACT tree before anything
  ships; the keystore stays in this private repo (§73); no credential is
  ever written to a file (D48/§7 — the runner's GITHUB_TOKEN is
  job-scoped; any local box's PAT rides env-vars only).
- A FIRST-FLIGHT failure is EXPECTED-class (a fresh runner, a new
  pipeline): if any phase fails, report-status.py lands STATUS.md (the
  redacted log tails) in docs/ledger/session-40-round-5/ — read it, fix
  the fault, push to scripts/** — the pipeline re-flies itself.
- **NOT VERIFIED, as ever:** anything on a device — the owner's install IS
  the device test (the v0.22.0 notes' checklist); iOS (§63).

## The next round (after v0.22.0 lands)

The multi-vault round (§121): **desktop v1.23.0 is ALREADY RELEASED** (the
vault registry + switcher + migration shipped). The mobile port is next:
**v0.23.0 / versionCode 25** — `core/vaults.ts` (the registry + active
pointer + per-vault keys, the shape of the desktop's `internal/vaults`),
the vaults.json at the data root (never SecureStore, never synced), the
one-time byte-preserving move into `vaults/<id>/` ("Main"), the
home-surface dropdown + Manage-vaults page, per-vault backups. Every new
surface string rides the §120 dictionaries (en+fa) from day one. Read
`docs/specs/multi-vault.md` + DECISIONS §121 + the desktop's v1.23.0 as
the reference before writing code. When the round is green, bump D52's
five places and copy the release workflow for v0.23.0 — the pipeline
ships it.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48 (the
PAT never enters a file), §78's honest build record, §110's node-pure
tests + the device checklist riding the Release notes.
