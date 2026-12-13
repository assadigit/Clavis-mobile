# Handoff — Clavis Mobile (Build Session 47 — §126 W3 the drag/drop rework round: v0.27.0 RELEASED 2026-12-13 — the lockstep pair with the desktop's v1.27.0 CLOSES; both twins fly)

## W3, SHIPPED (2026-12-13) — the mobile half of the pair CLOSED

**v0.27.0 / versionCode 29 / buildNumber 29 is RELEASED.** The code (a6ad2cf — the five-point engine: content-relative hit-testing, the drag preview, memoized TreeRowItem rows, the 250 ms arm, smooth autoscroll at ~20 dp/60 ms; the §122/tri-zone drop semantics preserved; no new strings), the gates re-run at the flying tree (typecheck ×4, vitest 483/483, ESLint, token lint, AA 30/30, D52 ×5 at 0.27.0/29/29), the ledgers (this commit), the box-local flight (from ZERO — the recycle had eaten every box-side asset including the clone and the on-disk handoff; two rounds: round 20's OOM find — the included builds spawn orphaned KotlinCompileDaemons unless the kotlin guards ride the GLOBAL ~/.gradle/gradle.properties; round 21 converged in 16m26s with the NDK freed at the strip window and the dd probe as the only honest space-meter — df lies on this box), and the release half (create-release.py: the D52 guard green with --require-tag, **Release 480719932 live** with `app-release.apk` as asset 875980226, the APK 30,380,045 bytes, sha256 b6713d3cd1bd815246a1b8d85cebfb419dda12c6843f08a822f9e9fad5e94281, the server-served digest byte-identical, releases/latest → v0.27.0). The runner's billing wall stands (run 49146800174: ZERO steps in 4 s, the ninth §123 signature — owner-liftable in Settings → Billing and plans; release-v0.27.0.yml stays armed and re-flyable; its deploy step is idempotent, a re-flight is a no-op after a success). The owner's copy: `download/Clavis-v0.27.0.apk`. The desktop twin SHIPPED as v1.27.0 (Release 480045555, main e1a1ad2 — the four-ledger record, read-only) — **the W3 pair is CLOSED; both twins fly.**

## The owner's device checklist (rides the v0.27.0 Release notes)

Install v0.27.0 over v0.26.0 (same signing key — no uninstall, data stays); **press-and-hold a folder's grip** (~a quarter second — it arms faster now), drag it onto another folder and release — the "Into" pill docks into the folder as you hover, and the move lands; **drag an entry to the edge of a long list** — the list scrolls smoothly under your finger (no hops) and the rows stay accurate: drop mid-scroll and the landing is where the pill said; **drag between two rows** — the insertion line under your finger highlights and the drop reorders exactly there; **rest the drag on a closed folder** for about half a second — it expands and you can drop inside; toggle زبان to فارسی and repeat the two or three moves — the pills («پیش از …», «پس از …», «درون …») and toasts read clean. Nothing about the data changes — no migration, no format change (the untouched 483-test suite is the proof).

## The next round: W4 — the backups round (v0.28.0/vc30 + the desktop's v1.28.0)

The §126 spec's W4 section is the plan of record (the BackupNow manual verb, retention cap 30, the 3-recent + Show-all UI; the desktop twin's v1.28.0 in its repo). Read the spec + §126 + this file + BUILD_LOG Session 47's flight lessons (the global-kotlin-guards rule for included builds + the dd probe as the only honest space-meter on a df-lying overlayfs) before writing code. The runner's billing wall stays the honest first try (one dispatch only — nine §123 signatures now; if the wall stands, Path B per the §41/§42/§47 recipe).

## W2, SHIPPED (2026-12-13) — the mobile half of the pair CLOSED

**v0.26.0 / versionCode 28 / buildNumber 28 is RELEASED.** The code (9205bdf — the prior window's pushed engine + setting, WALKED and re-gated by this window: the tree was read against the spec, the six gates run twice more, vitest 480/480 every pass), the ledgers (2d4a572), the box-local flight (three gradle rounds: the allprojects 429 find — the RN root template's repositories apply BEFORE beforeProject, so the init script's new fourth leg REWRITES every mavenCentral() URL to the aliyun mirror at add time; the modules-2 mid-flight lesson — frees ride BETWEEN rounds; the converged 14m59s round with the NDK freed right after the last native task — 1.9G under R8's feet at 99% full — and the copy-out watcher's mid-signature catch sharpened: pull early, read the facts from the FINAL bytes after apksigner verifies), and the release half (create-release.py from the flight tree: the D52 guard green with --require-tag, **Release 479694764 live** with `app-release.apk` as asset 871149941, the APK 30,378,929 bytes, sha256 d5b843210de90e803b94ee00f048bb062c14d28397c5ef3087feb648a440c3dc, the server-served digest byte-identical — GitHub's own asset digest answers the same sha256 — releases/latest → v0.26.0). The runner's billing wall stands (runs 48984072195 + 49000804448: ZERO steps, the fifth and sixth §123 signatures — owner-liftable in Settings → Billing and plans; release-v0.26.0.yml stays armed and re-flyable). The owner's copy: `download/Clavis-v0.26.0.apk`. The desktop twin (v1.26.0) is in flight in its repo — the W2 pair closes with the twin.

## The owner's device checklist (rides the v0.26.0 Release notes)

Install v0.26.0 over v0.25.0 (same signing key — no uninstall, data
stays); **search a word that lives ONLY inside an item's value or a
group's document** (a hostname, a code word) — it is FOUND with the
default; **flip Settings → "Redact content from search" ON** → the same
word is not found, the hint under the box changes, live, no restart;
flip it back — found again; the Quick sheet searches the same way;
toggle زبان to فارسی and check «پاک‌کردن محتوا از جستجو» + the fa hint
under the box + a fa word inside a value. Nothing about the data
changes — no migration, no format change (the untouched 454-test
§59-parity suite is the proof).

## The next round: W3 — the drag/drop rework (v0.27.0/vc29 + the desktop's v1.27.0)

The mobile half per the spec's W3 section (its own repo's spec is the plan
of record): the hand-rolled drag pipeline gets the full rework — the
content-relative hit tests, the drag previews, memoized row rendering, the
250 ms settle, smooth autoscroll, the §122 three-zone semantics
preserved. The desktop half: the dnd-kit polish (container autoscroll,
the GapStrip ≥ 8px band, the 150 ms drop settle). Read the spec + §126 +
this file + BUILD_LOG Session 46's flight lessons (the allprojects leg +
the between-rounds frees) before writing code. W4 backups v0.28.0/vc30
follows.

## W1, SHIPPED (2026-12-12) — the lockstep pair CLOSED

**v0.25.0 / versionCode 27 / buildNumber 27 is RELEASED.** The code (5663601 — the per-target placeholders, the 23-row sentence audit, both languages), the ledgers (c032dac), the box-local flight (four gradle rounds: the buildscript 429 wall broken, the `org.gradle.parallel=true` survivor REPLACED in place, the ENOSPC wall beaten by the staged frees, the signed APK copied out the moment it existed), and the release half (create-release.py from the flight tree: the D52 guard green with --require-tag, **Release 479106213 live** with `app-release.apk` as asset 868326107, the APK 30,374,585 bytes, sha256 7eaa37c4324fe2603c66ab224cd1a89ffbbe5e0b3e500e095134422a9321664b, the server-served digest byte-identical, releases/latest → v0.25.0). The desktop twin shipped as v1.25.0 (Release 479080578, both artifacts byte-verified) — the W1 pair CLOSED. The runner's billing wall stands (the fourth §123 signature at the arming push — owner-liftable in Settings → Billing and plans; release-v0.25.0.yml stays armed and re-flyable for whenever a capable runner returns).

## The owner's device checklist (rides the v0.25.0 Release notes)

Install v0.25.0 over v0.24.0 (same signing key — no uninstall, data stays);
the + New menu's three create forms each carry their own placeholder — New
folder (نام پوشه), New group (مثلاً کلیدهای Acme API), New item (مثلاً توکن
GitHub); the item content field says "e.g. postal code — or anything"; the
Quick sheet's section header says Favorites & frequent; any failing action
leads with "Try again —"; empty states say what's next (Nothing here yet —
add an item / the trash's 30 days sentence); toggle زبان to فارسی and
check the same surfaces. Nothing about the data changes — no migration, no
format change (the untouched suites the proof); the 23-row glossary rides
the Release notes as the review surface.

## The next round: W2 — full-content search + the scope setting (v0.26.0/vc28; the desktop's v1.26.0)

The spec's W2 section + the §126 amendment are the plan of record:
**"Redact content from search" — default OFF** (nothing redacted = the
full content search, the owner's "off mode"; ON restores today's §59
metadata-only index), device-local (never vault state — G3), en+fa, one
row in Settings' toggles, the engine gates LIVE (instant re-index on
flip; the search-hint reflects the state); mobile: BuildEntries gains the
optional content field built only when the store's full VaultData feeds
it (in-process — no envelope to cross); the tests: content-hit cases,
ranking, the toggle gating, the device-local-persistence proof. W3 drag
v0.27.0/vc29, W4 backups v0.28.0/vc30 follow; the spec's split table is
the plan of record. Read the ledgers + the spec before writing code.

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
(«پوشه»، «گزینش پوشه»، «بدون پوشه»). Nothing about the data changes — no
migration, no format change (the untouched 453-test suite is the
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
