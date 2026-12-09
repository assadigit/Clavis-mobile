# Handoff — Clavis Mobile (Build Session 40 — v0.22.0 IS SHIPPED via the runner war: pushed, tagged, released, asset verified — the §122 custom-sort round + the آیتم جدید restructure are live)

**Where the project stands: v0.22.0 / versionCode 24 / buildNumber 24 is
RELEASED.** The §122 code tree (aa3fa3c — the gated 408/408 tree) was built,
verified, tagged and released by the §123 pipeline on a GitHub-hosted
runner: **Release {{RELEASE_ID}} is live at {{RELEASE_URL}}** with the
signed APK attached (`{{ASSET_NAME}}`, {{APK_BYTES}} bytes, sha256
{{APK_SHA256}}) — the server-served asset digest byte-identical to the
build, releases/latest returning {{TAG}}. The tag {{TAG}} sits on the
release tree (the D52 guard green with `--require-tag`); aapt read
versionCode {{VERSION_CODE}} / {{VERSION_NAME}} / minSdk {{MIN_SDK}} /
{{ABI}} / INTERNET absent (D9); apksigner V2 cert {{CERT}}… (the §73
lineage — installs over every prior release). The run's own record:
{{RUN_URL}}.

## The release pipeline is now repo infrastructure (§123)

Every future release re-flies the same ritual from the repo's own source:
`.github/workflows/release-v0.22.0.yml` + `scripts/build-all.sh` (the six
gates, the production prebuild, the §40 memory guards, the
aapt/apksigner verification) + `scripts/create-release.py` (the tag, the
guard, the Release, the asset, the digest re-check) +
`scripts/graft-ledgers.py` (the ledger append/rewrite — this file) +
`scripts/report-status.py` (a failed run writes STATUS.md back to the
repo; the repo is its own report channel). The trigger: the owner's Run
button or a push touching `scripts/**` / the workflow file; the fallback:
`bash scripts/build-all.sh` on any capable box. Copy the workflow for
each new vX.Y.Z (bump the tag + title in the deploy step) — the D52
five-place guard refuses any mismatch.

## What shipped (the §122 round — the code half's own record, unchanged)

The Custom sort (drag once → Custom, sticky; the override modal
«ترتیب دلخواه جایگزین شود؟»; the folder-drag trap closed — planDrop's
freeze + re-anchored drop) and the آیتم جدید restructure (نام آیتم +
محتوای آیتم primary, کلید retired, یادداشت behind the sticky-note icon,
«تنظیمات پیشرفته», the owner's visibility wordings, paddingBottom 64).
Gates on the release tree: typecheck ×4 at ZERO, vitest **408/408**, ESLint,
token lint, AA contrast 30/30, D52 ×5 green with `--require-tag`. The
Release notes: `docs/releases/v0.22.0-release-notes.md` (what's-new, the
§78 device checklist, the 295-leaf fa/en glossary).

## The honest ledger for the record

- The APK war's boxes died twice; round 5 moved the release half to
  GitHub-hosted runners rather than rebuilding a third toolchain (§123 —
  DECISIONS carries the decision; BUILD_LOG Session 40 round 5 carries the
  flight's facts).
- **NOT VERIFIED, as ever:** anything on a device — the owner's install IS
  the device test (the v0.22.0 notes' checklist: install over the current
  build, the Custom sort + override modal, the folder drag under A→Z, the
  آیتم جدید form in both languages, user data untouched); iOS (§63).

## The next round (the order the owner set)

The multi-vault round (§121): **desktop v1.23.0 is ALREADY RELEASED** (the
vault registry + switcher + migration shipped; its Release notes carry the
regenerated glossary). The mobile port is next: **v0.23.0 / versionCode
25** — `core/vaults.ts` (the registry + active pointer + per-vault keys,
the shape of the desktop's `internal/vaults`), the vaults.json at the data
root (never SecureStore, never synced), the one-time byte-preserving move
into `vaults/<id>/` ("Main"), the home-surface dropdown + Manage-vaults
page, per-vault backups. Every new surface string rides the §120
dictionaries (en+fa) from day one. Read `docs/specs/multi-vault.md` +
DECISIONS §121 + the desktop's v1.23.0 as the reference before writing
code. When the round is green, bump D52's five places to 0.23.0/25/25 and
copy the release workflow for v0.23.0 — the pipeline ships it.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48 (the
PAT never enters a file), §78's honest build record, §110's node-pure
tests + the device checklist riding the Release notes.
