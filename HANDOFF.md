# Handoff — Clavis Mobile (Build Session 45 — §126 W1 the UX-writing round: v0.25.0's code half DONE + PUSHED; the release flight in progress — Path A down (the fourth §123 signature), the box-local §41/§42 recipe armed)
## Where W1 stands (2026-12-12, the flight window)

The strings round is DONE and PUSHED (5663601): the per-target placeholders
(the "GitHub token" new-folder bug killed at the root), the full
sentence-level audit (23 glossary rows — every failure toast to the
recovery-first shape, the empty states to why+next, the star concept to
Favorites everywhere, three fa-walk finds), the six gates green
(typecheck ×4, vitest 454/454, ESLint, token lint, AA 30/30, D52 ×5 at
0.25.0/27/27), the release plumbing armed (release-v0.25.0.yml + the
23-row glossary notes at docs/releases/v0.25.0-release-notes.md + the
v0.24.0 copy's push trigger retired). The desktop twin's code half is
pushed with CI green in its repo.

**The flight:** Path A flew and failed at ZERO steps (run 48915882747 —
the FOURTH §123 signature; the billing wall stands until the owner lifts
the private-repo spending limit in Settings → Billing and plans). Path B
(the box-local §41/§42 recipe) is armed from this window's box: the
toolchain provisioned (Temurin 21.0.13.1 + the SDK list), the aliyun
beforeSettings init script in place, the repo at the
byte-identical-length path outside the GC tree, the caches cleared — the
next steps are the gradle convergence (start at the S42 lesson:
-Xmx1152m + org.gradle.parallel=false beside the §40 guards), the APK
copied out the moment it exists, then
`scripts/create-release.py --tag v0.25.0 --title "Clavis Mobile v0.25.0 —
The UX-writing round (every sentence audited)" --notes-file
docs/releases/v0.25.0-release-notes.md --facts
packages/app/android/app/build/outputs/apk/apk-facts.json --tag-message
"v0.25.0 — §126 W1 the UX-writing round: per-target placeholders + the
full sentence-level audit, both languages (the lockstep pair with the
desktop's v1.25.0)"` with the token riding the environment (D48/§7). When
the Release is live, this handoff is rewritten for the shipped state and
points at W2.



**Where the project stands: v0.24.0 / versionCode 26 / buildNumber 26 is
RELEASED.** The §125 strings round (folder ≡ category, one container, one
word — پوشه throughout; the code 4a0ed18, the ledgers 50311d9) was built,
verified, tagged and released from this window's box. **Release 478872910
is live at
https://github.com/assadigit/Clavis-mobile/releases/tag/v0.24.0** with the
signed APK attached (`app-release.apk`, 30,373,137 bytes, sha256
32b5f7148ab638e60936218a26b6fa037a35ad837b3cbc8924748632c93f06e0) — the
server-served asset digest byte-identical to the build, releases/latest
returning v0.24.0. The annotated tag v0.24.0 sits on the release tree
50311d9 (the D52 guard green with `--require-tag`); aapt read
versionCode 26 / 0.24.0 / minSdk 33 / arm64-v8a / INTERNET absent (D9);
apksigner V2 cert
71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359 (the
§73 lineage — installs over every prior release). The desktop twin shipped
as v1.24.0/v1.24.1 — the lockstep pair is CLOSED.

## The flight (the honest record — BUILD_LOG Session 42's flown entry)

Path A first: the workflow dispatched (run 48876829704) —
completed-failure at ZERO steps, the third identical §123 signature; the
runner's billing wall is STILL UP (the owner must lift the private-repo
spending limit in Settings → Billing and plans; the workflow stays armed
and re-flyable from the Run button after). Path B, the §41/§42 recipe:
toolchain from zero, the aliyun `beforeSettings` init script (the 429 wall
never fired), the repo outside the GC's tree at a byte-identical-length
path (no node_modules wipe all flight), config/autolinking caches cleared.
THREE gradle rounds, two OOMs before the convergence: **-Xmx1152m +
org.gradle.parallel=false** beside the §40 guards — BUILD SUCCESSFUL in
13m 37s (the disk war rode along at 97% peak; no ENOSPC ever killed a
task). The lesson for any future 4.1GiB box: the §40 guards' -Xmx1536m is
still too big when the first worklets CMake task runs — cut the heap to
1152m and disable project parallelism; the natives then converge in one
flight.

## The owner's device checklist (the honest gate — rides the v0.24.0 Release notes)

Install v0.24.0 over v0.23.0 (same signing key — no uninstall, data
stays); the editor's **Advanced options**: the field says **Folder**
(پوشه), the picker **Pick a folder** (گزینش پوشه) with **No folder**
(بدون پوشه) and **New folder…**; the Library's chip row: **No folder**
where it said Uncategorized; Data tools → Import backup: the sentence
counts **folders**; toggle زبان to فارسی and check the same surfaces
(«پوشه»، «گزینش پوشه»، «بدون پوشه»). Nothing about the data changes —
no migration, no format change (the untouched 453-test suite is the
proof); the five reworded leaves' glossary table rides the Release notes
as the review surface.

## What shipped (§125 — the classification ontology)

Folder and category were always one entity; from v0.24.0 there is exactly
one user-created container and it is called **Folder** on every surface,
both languages, both apps. Five strings-only leaves reworded
(`editorFields.category`, `noneCategory`, `pickCategory`,
`library.uncategorized`, `dataTools.contains` — the fifth find,
`noneCategory`'s fa mirror, was the spec's audit's miss); keys frozen,
wire names stay (`categoryId`/`categories[]` forever — G5/D3); the
ontology table (Vault / Folder / Kind / Group / Item / Tag) pinned in
docs/specs/folder-category-unification.md and DECISIONS §125.

## The next round (the owner picks)

The §125 line is CLOSED on both platforms (desktop v1.24.0/v1.24.1,
mobile v0.24.0). The roadmap's open Phase 2 board (SPEC §12.1): the
shared scan/merge home (§5.10's UI — the engine already ships in core),
the zip import/export successors (D58 — replacing the folder
import/export deferred items), the block-screenshots toggle (§6.4,
Android FLAG_SECURE), plus the §121 tail's documented v2 candidates
(open-any-folder-as-vault, vault-to-vault entry copy). Read SPEC §12 +
DECISIONS before writing code.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48
(the PAT never enters a file), §78's honest build record, §110's
node-pure tests + the device checklist riding the Release notes.

## The next round (§126 — the UX & reliability round, SPECCED 2026-12-12, no code yet)

The owner's four reports are audited and the spec is grafted:
`docs/specs/ux-reliability-round.md` (DECISIONS §126; the desktop twin's
spec + DECISIONS §71 in its repo). **Four sessions, four lockstep pairs:**
W1 the UX-writing round v0.25.0/vc27 + desktop v1.25.0 (the per-target
placeholders killing the "GitHub token" new-folder bug + the full
sentence-level audit of every strings table, both languages, the
glossary riding the Release notes); W2 full-content search
v0.26.0/vc28 + v1.26.0 (the §59 amendment, SEARCH-ONLY — the content
index at tier 1, ids-not-snippets, the redaction envelope untouched —
NOW WITH THE SCOPE SETTING per the owner's follow-up: "Redact content
from search", default OFF = the full search, ON = today's §59 behavior,
device-local, live re-index on flip — the spec's W2 carries the design); W3 the drag/drop
rework v0.27.0/vc29 + v1.27.0 (the hit-test/render pipeline rework + the
drag preview + smooth autoscroll; the §122/tri-zone semantics kept);
W4 backups v0.28.0/vc30 + v1.28.0 (the BackupNow manual verb, retention
cap 30, the 3-recent + Show-all UI). The next session starts at W1 —
read the spec + §126 + this file first. The §41 box-local build recipe
(the §40 guards + **-Xmx1152m + org.gradle.parallel=false** — the
BUILD_LOG S42 lesson) stands for every mobile flight while the runner's
billing wall is up.
