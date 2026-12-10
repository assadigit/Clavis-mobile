# Handoff — Clavis Mobile (Build Session 41 — v0.23.0 IS SHIPPED: the multi-vault round, the mobile half of §121 in lockstep with the desktop's v1.23.0; the option the owner asked for is live on the device)

**Where the project stands: v0.23.0 / versionCode 25 / buildNumber 25 is
RELEASED.** The §124 tree (0f12fcb — the §124 code beneath it plus two
repairs this session: the orphan sheet retired, the workflow copy un-wedged)
was built, verified, tagged and released from this window's capable box.
**Release 477462993 is live at
https://github.com/assadigit/Clavis-mobile/releases/tag/v0.23.0** with the
signed APK attached (`app-release.apk`, 30,373,305 bytes, sha256
9eaadf4f01906ea54bf1888ea82c37c84ee88b80e8c68402af8f71db260e60a5) — the
server-served asset digest byte-identical to the build, releases/latest
returning v0.23.0. The tag v0.23.0 sits on the release tree (the D52 guard
green with `--require-tag`); aapt read versionCode 25 / 0.23.0 / minSdk 33 /
arm64-v8a / INTERNET absent (D9); apksigner V2 cert
71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359… (the
§73 lineage — installs over every prior release). The gates at the flying
tree: typecheck ×4 ZERO, vitest 453/453, ESLint, token lint, AA contrast
30/30.

## What shipped (§124 — the multi-vault round)

One Clavis, many vaults — the Obsidian model, Clavis-shaped. The registry
(`core/vaults.ts` — vaults.json beside the vaults/ folders, device-local,
never SecureStore, never synced), the one-time byte-preserving migration
(the pre-migration backup first, the registry written last, idempotent —
the existing vault becomes "Main", renamable), the per-vault key
(one vault's dead key never locks the others), the per-vault export slug.
The surface the owner could not find is now the home screen's own title:
the Library header's appName is REPLACED by the vault chip (the active
vault's name + chevron) — one tap opens the switcher sheet (the vaults
list with the Active chip, «New vault…», «Manage vaults…»), the same door
in Settings' Vault row. Switching drops the session and boots the chosen
vault through the ONE shared open path; **«New vault…» names it and Create
makes it and switches in one action** (a fresh key + folder + starter
vault); rename/remove are registry-only with the refusals inline; the
notices ride the §85 one-shot banner. The 24-leaf vaults.* table rides
both languages («گاوصندوق» throughout).

## The owner's device checklist (the honest gate — also rides the Release notes)

Install v0.23.0 over the current build (same signing key — no uninstall);
the migrated first launch with its one-time banner; create a second vault,
switch back and forth, per-vault backups with the vault-id filename,
rename/remove with their refusal sentences; the same surfaces in فارسی.

## The runner (§123) — a change in the weather

The billing wall is LIFTED: the workflow flights now START (three
completed-failure runs on the record). The arming push's flight (run
48673590522) failed with no step detail in the API and an empty log
archive — a startup-class failure the OWNER should inspect in the Actions
tab (Settings → Billing and plans is now about the spending limit, not a
failed payment, if the annotation reappears). This release flew from the
window's box regardless — the designed fallback; the pipeline's source
(`.github/workflows/release-v0.23.0.yml` + `scripts/build-all.sh` +
`scripts/create-release.py` + `scripts/report-status.py`) is unchanged and
re-flyable from the Run button.

## The next round (the owner picks)

The §121 multi-vault line is DONE on both platforms (desktop v1.23.0,
mobile v0.23.0). The roadmap's open Phase 2 board (SPEC §12.1): the
shared scan/merge home (§5.10's UI — the engine already ships in core), the
zip import/export successors (D58 — replacing the folder-import/export
deferred items), the block-screenshots toggle (§6.4, Android FLAG_SECURE),
plus the §121 tail's documented v2 candidates (open-any-folder-as-vault,
vault-to-vault entry copy). Read SPEC §12 + DECISIONS before writing code.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48 (the
PAT never enters a file), §78's honest build record, §110's node-pure tests
+ the device checklist riding the Release notes.
