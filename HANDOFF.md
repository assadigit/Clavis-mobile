# Handoff — Clavis Mobile (Build Session 42 — §125 the folder-word round: the code half SHIPPED to origin/main as 4a0ed18; the v0.24.0 RELEASE FLIGHT UNRESOLVED — the owner's billing wall on the runner + this window's box lost the disk for the fallback)

**Where the project stands: the §125 strings round (folder ≡ category, one
container, one word — پوشه throughout) is DONE, all six gates green twice,
D52 ×5 at 0.24.0/26/26, the release plumbing (release-v0.24.0.yml armed,
create-release.py --tag-message, build-all.sh guards bumped, the old copies'
push triggers retired) and the paste-ready notes all PUSHED.** What did NOT
land: the v0.24.0 release itself. Two walls: (1) the GitHub runner refuses
to provision — the arming push and the Run-button flight both
completed-failure with ZERO steps and a 22-byte log archive (the §123
billing wall; the OWNER must lift it: Settings → Billing and plans — the
workflow is armed and will fly on the next qualifying push or dispatch);
(2) this window's box built deep into the natives (the 429 wall BROKEN —
see BUILD_LOG Session 42 for the aliyun beforeSettings init script) but
lost the disk war (the §41 recipe rides the same entry — the exact resume
steps, caches to clear, the NDK-after-natives staging, the copy-the-APK-out
rule). The desktop twin shipped as v1.24.0/v1.24.1.

## The next session's flight (the exact steps)

1. The runner path first: dispatch release-v0.24.0.yml (Run button) — if
   it starts (steps appear), the conductor does everything (gates →
   build-all.sh → create-release.py → report-status.py).
2. The box-local fallback: follow BUILD_LOG Session 42's recipe verbatim
   (aliyun init script, cache clears, staged frees, CMAKE_BUILD_PARALLEL_LEVEL=1).
3. The ledgers to finish: DECISIONS §125 is grafted (code + facts so far);
   CHANGELOG's v0.24.0 entry + the flight's facts (APK sha/bytes, release
   id, digest re-check) ride the release commit.

## The owner's device checklist (rides the v0.24.0 Release notes)

The editor's Folder label + picker (Pick a folder / No folder / New
folder…), the Library's "No folder" chip, the import count "folders", the
same surfaces in فارسی («پوشه»، «گزینش پوشه»، «بدون پوشه») — install over
v0.23.0, same signing key, data stays.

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
