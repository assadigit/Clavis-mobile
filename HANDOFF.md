# Handoff — Clavis Mobile (Build Session 40, round 5 — the runner war: the v0.22.0 release pipeline is ARMED; the code half is green at 408/408, the APK war's boxes died twice, the ritual moved to GitHub-hosted runners)

**Where the project stands: the §122 code half is DONE and green — aa3fa3c
carries it (typecheck ×4 ZERO, vitest 408/408, ESLint, token lint, AA
contrast 30/30; D52's first three places at 0.22.0/24/24) and the release
notes are ready (`docs/releases/v0.22.0-release-notes.md`). What is NOT
done: the APK, the tag, the Release. The APK war died with its build boxes
TWICE (BUILD_LOG Session 40, rounds 1–4 — the disk war, the OOM war; the
round-4 box was IN FLIGHT when recycled, and the fixed
`scripts/build-all.sh` + `create-release.py` died with it each time, the
recipe surviving only as prose).**

**This window's move (§123 — the decision): the release half now runs on a
GitHub-hosted runner, from scripts committed to the repo.** The kit (this
window's arming commits):

- `.github/workflows/release-v0.22.0.yml` — the conductor: gates → build →
  tag → Release → asset → digest re-check → ledger graft;
- `scripts/build-all.sh` — the §78 ritual's build half: the six gates, the
  `CLAVIS_ENV=production` prebuild (CNG + the §73 signing injection), the
  §40 memory guards embedded (Xmx1536m, in-process Kotlin, no daemon,
  workers 2, the newline-safe gradle.properties patch, the pkill
  hygiene), arm64-v8a, aapt/apksigner verification, `apk-facts.json`;
- `scripts/create-release.py` — the release half: the annotated tag (never
  moved), the D52 guard with `--require-tag`, the Release from the
  paste-ready notes, the `app-release.apk` asset, the server-served
  digest re-check, `build/release-facts.json`;
- `scripts/graft-ledgers.py` — the BUILD_LOG/DECISIONS appends + THIS
  file's rewrite, consuming `docs/ledger/session-40-round-5/`;
- `scripts/report-status.py` — a FAILED run writes STATUS.md (redacted:
  the §73 secrets never land in a commit) back into the repo; the repo is
  its own report channel, so the next window reads the diagnosis and
  re-flies.

**The trigger:** the workflow fires on any push touching `scripts/**` or
the workflow file itself (the arming commit fires it), or the owner's Run
button (Actions → release-v0.22.0 → Run workflow). If Actions is disabled
on the repo: Settings → Actions → General → Allow all actions, then run it.
The fallback unchanged: any capable box runs `bash scripts/build-all.sh` —
the recipe is IN the repo now, not in a box's memory.

## The honest ledger for the record

- The round-4 addendum's "resume order in download/README.md" died with
  the box (this window's download/ holds only the environment's
  placeholder) — the order it named is executed by the pipeline instead:
  the APK check → the tag push → create-release (patched for v0.22.0) →
  the ledger resolution.
- The pipeline re-executes the gates on the EXACT tree before anything
  ships; the keystore stays in this private repo (§73); no credential is
  ever written to a file (D48/§7 — the runner's GITHUB_TOKEN is
  job-scoped; any local box's PAT rides env-vars only).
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
