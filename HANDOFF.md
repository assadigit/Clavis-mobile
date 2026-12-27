## Session 2026-12-27 — M0 THE DESIGN-SYSTEM MOBILE PROGRAMME OPENS: the current-state audit + the desktop-parity map (the Implementation Pack's M0; DECISIONS §163; DOCS-ONLY — no implementation)

**Goal (per the pack's M0 brief):** the mobile current-state audit and desktop-parity mapping — audit the existing packages/tokens system, map the desktop's flown D1 contract (its v1.51.1 tree) onto the mobile token package, record the security invariants that must not move, audit the inherited §192 separator-hairline rule against the phone's own seats, and produce the audit report. No implementation; M1 owns every change.

**Status: DONE — the audit is complete, committed and pushed (docs + one read-only measurement script; zero app code, zero token values touched).** The deliverables: `docs/audits/2026-12-27-m0-mobile-audit-parity.md` (the M0 record: checkpoints M0.1–M0.6 with evidence) + `scripts/m0-hairline-audit.mjs` (rerunnable, read-only — prints the §192 trio for every separator seat, both themes, plus the desktop-vs-mobile dark-gap table). **The headline findings, all measured:** (1) the mobile dark theme is still the pre-D1 Bitwarden import (#65ABFF primary, #6BF178 neon success, #202733/#121A27 BW surfaces — the audit's §5 matrix maps every role to its desktop D1 counterpart, theme by theme); (2) the mobile has NO between-item hairline token (every 1px line rides the one `glassBorder`; the `divider` tokens exist but have zero consumers) and its separators OVER-CONTRAST in both themes — dark #3D4756 on #202733 = **1.60:1 / +209% relative** (~2× the desktop's owner-rejected 1.26:1 clutter read, above the raised tier), dark well #2C3542 on #1A222E = 1.29:1/+123%, light rows #D5DDE8 on #FFFFFF = 1.37:1/−28% vs the desktop's approved ~1.16:1/~6%; (3) focus rings sit below the desktop D4 visibility bar (.25/.35 vs .75); (4) the light theme is 23/38 roles byte-identical, the 15 gaps being "desktop has it, mobile has no token" plus the `light.solidSurfaceRaised`=#26303E port artifact. **The gates re-run green on the audited tree (the M1 baseline): typecheck ×4, vitest 798/798, ESLint, token lint, AA 34/34, check:version 0.43.0/49.** The four fixed invariants (D3 byte-exact clavis-data.json, D6 AES-256-GCM + OS-wrapped key, D7 manual import/export only / no INTERNET permission, D12 the redaction envelope) verified at their seams and recorded as frozen for the whole programme. The desktop D5 acceptance (its §191) and the hairline inheritance (its §192/§193) verified from its repo's records.

**Known boundaries (honest):** no baseline captures this round (docs-only; the existing 2026-12-25/26 capture sets are the M1 before-state of record); no device/emulator ran — all verification is code-level measurement + gate runs; the §73/§123 keystore standing item remains owner-side.

**Next session: M1 — the mobile semantic token implementation** (per the pack's M1 brief + this audit): the dark rework onto the D1 slate ramp + deep-brand fills + emerald/switch fixes (the §5 matrix's M1 column), the between-item hairline role split from the audit's §4.4 evidence (measured value, under the raised tier), the focus-ring alpha to the D4 bar, the contrast pair-list growth + pin re-aims + the harness mirror regeneration, the before/after captures both themes at 390×844. Read the audit + DECISIONS §163 first; no release this lane without the owner's order.

---

## Session 2026-12-26 (the same day, follow-up) — THE EMPTY-STATE UPGRADE ON THE PHONE: 2.75x enlargement + the two replacement artworks (the desktop's §181 twin lane)

**Goal (per the desktop's AGENTS discipline):** the owner's follow-up directives — (1) the empty-state illustrations are too small and must sit 2.5-3x larger, (2) the right panel gains its own no-selection artwork (the pack's hero — DESKTOP-ONLY, the phone has no detail column), (3) the uploaded update pack's instructions (the corrected vault, the premium glass keys) — both apps, this lane the phone's.

**Status: DONE AND VERIFIED RELEASED — v0.43.0/vc49/bn49 FLOWN: run 51964168525 ALL GREEN after the one-byte conductor fix (the arming push's `@2` miss, §162's honest note); the annotated tag v0.43.0, Release 498546609 live with the notes + the APK (38,190,657 bytes, sha256 addb1c31…, byte-verified on re-download); releases/latest → v0.43.0. The desktop's twin (v1.50.0) flew the same day.** The build: every seat 2.75x larger (the tab empties + the searched no-results 96 → 264 px; the quick sheet's pair 72 → 198 px; the welcome hero 160 → 440 px viewport-capped at width-32 — the honest physical ceiling on narrow screens, §161); the corrected vault rides the welcome hero, the premium glass two-keys the shared art (the phone's future seat); the set switches to the 1024 px masters (the retired 384s delete — the enlarged seats at 2-3x DPI pass the 384 ceiling, §159's own clause fired). Theme STATE (useColorScheme), no treatments, decorative a11y, the seats' words/layout — the §159 contract unchanged. Verified: 12 in-situ harness captures both themes at a 390x844 viewport (VLM-passed); the artwork's multi-hue gate is the desktop's §181 record (the same PNG bytes). Gates: typecheck x4, vitest 798/798, ESLint, token lint, AA 34/34, the D52 guard green pre-push.

**Known boundaries (honest):** the right-panel hero is desktop-only (no phone equivalent — recorded); the human device smoke test is the owner's; the desktop's §181 carries the two-hue honest finds.

**Next session:** the owner's device checklist (the hero against their own screen, the three tab empties, the quick sheet's pair, both themes).

---

## Session 2026-12-26 (wrap-up) — THE ILLUSTRATION COMMISSION FLOWN ON THE PHONE: v0.42.0/vc48/bn48 — both apps verified, everything pushed and released

**Goal:** the owner's directive — check the whole spec is done for BOTH apps (the phone and the desktop), make sure everything is pushed, committed, deployed, released; verify nothing remains.

**Status: DONE AND VERIFIED — v0.42.0 FLOWN (run 51956465879 ALL GREEN; releases/latest → v0.42.0).** The verification sweep before the flight: the 16 runtime assets byte-identical to the artist's pack (7 states × light/dark at 384 px + the vault's 1024 px master pair, RGBA, transparent corners); the nine seats re-read in the tree (the welcome hero 160 px, Recent/Favorites/Trash 96 px, the search no-results 96 px, the quick sheet's nothing-yet + not-found 72 px, the TreeList plain-empty defensive); the theme seam re-read (useColorScheme — the theme STATE, never a surface sniff; resizeMode contain; decorative a11y); the Shared view's check icon untouched per the brief. The flight: the D52 five-place stamp 0.42.0/48 + the guards SAYING 48/0.42.0 + release-v0.42.0.yml armed (the v0.41.0 copy's trigger retired the same push) + the paste-ready notes; the arming push AUTO-FIRED the workflow — the six gates + the prebuild + the APK + the aapt/apksigner verification + the deploy (the annotated tag, the Release, the APK asset, the digest re-check) all green first try. Nothing remains in this lane: no open PRs, no open issues, the old branches are superseded history (their content landed on main via later commits). The desktop's twin (v1.49.0) flew the same day in its own repo.

**Known boundaries (honest):** the human device smoke test is the owner's (the captures are the browser harness, not a phone screen); the artist-level hue findings stay recorded (the desktop's §179 record; the phone's real surfaces pass).

**Next session:** the owner's next round from their report; the standing candidates stay queued (the §147 Add Login companion, the §148/§149/§151 deferred mirrors).

---

## Session 2026-12-26 — THE ILLUSTRATION COMMISSION LANDS ON THE PHONE: the empty states gain the artist's brand set (the desktop's §179 twin lane)

**Goal:** the owner's directive — the delivered pack takes effect on BOTH apps; this lane wires the phone's nine reachable seats per the brief.

**Status: DONE AND RELEASED — v0.42.0 flew the same day (the wrap-up session; DECISIONS §160).** The build: `EmptyIllustration`/`EmptyHeroIllustration` (ui/EmptyIllustration.tsx — useColorScheme-driven variant choice, resizeMode contain, decorative a11y) over `packages/app/assets/illustrations/{light,dark}/` (the 384 px renders + the vault's 1024 px master pair); the seats — the firstRun welcome hero (160 px), Recent/Favorites/Trash (96 px), the library search no-results (96 px), the quick sheet's nothing-yet + not-found (72 px); the TreeList plain-empty wired defensively (firstRun covers the empty vault); the Shared view's check icon untouched (the brief's boundary). The harness grew three capture stages (recentview/favoritesview/trashview). The mapping + verification record: docs/assets/artist/2026-12-26-illustration-integration.md; DECISIONS §159.

**Known boundaries (honest):** the human device smoke test is the owner's (the captures are the browser harness, not a phone screen); the folder art has no reachable phone seat; the artist-level hue findings ride the desktop's §179 record (on saturated blue-gray the folder/trash/search dark bodies soften at 96 px — accents survive; the phone's real surfaces pass).

**Next session:** the owner's device checklist (the welcome hero, the three tab empties, the quick sheet's two states, both themes) — the flight is closed.

---

## Session 2026-12-26 — ROUND 15's phone mirrors BUILT + FLOWN: v0.41.0/vc47/bn47 (§158; the desktop's flown v1.48.0 twin)

**Goal:** the §157 lane — the four real mirrors of the desktop's correction round (its DECISIONS §177, flown v1.48.0): the avatar-as-trigger, the un-bold check, the delete rule, the emoji tofu + the picker close; the five N/A asks stay recorded with reasons; the v0.41.0/vc47/bn47 flight per the D52/§129 ritual.

**Status: BUILT AND FLOWN — run 51936270260 ALL GREEN** (auto-fired on the arming push 12823da; created 10:42:42Z, completed 10:56:17Z). **LANDED AND VERIFIED:** the annotated tag v0.41.0 (tag object 2951f3e) at 12823da; Release 498312512 live with the notes + the app-release.apk asset (30,786,629 bytes, sha256 36ad696d…dd7af9, byte-verified against GitHub's own digest on an independent re-download); releases/latest → v0.41.0. The build (b4a480d): the audit (docs/audits/2026-12-26-ux-round-15-phone.md) → the four mirrors — the editor's own header EntryTile IS the picker trigger (the §139 A10 switcher + trigger row retire; the one-mark invariant moves to the picker levels' commits), the un-bold N/A-checked pin (the disclosure already reads regular), the delete rule (every toast's leading close ✕ + 5 s; DeleteCategory joins the undo ring — the VALUE-copy snapshot + the collateral lists, UndoDelete restores exactly; TreeList rides it; the purge seats close-only — the recorded boundary), the tofu probe (the PUA baseline through RN's onTextLayout, one pass per mount; the pure rule at the desktop's 0.5 px tolerance; the honest fallback filters nothing; the emptied-tab sweep) + both pickers' trailing ✕. Suite **798/798** (+18 pins; 6 stale pins re-aimed per §138); the six gates green on the mirror tree + the exact stamped tree. The flight (12823da): the D52 five-place stamp + the guards SAYING 47/0.41.0 + release-v0.41.0.yml armed (the v0.40.0 copy's trigger retired the same push) + the paste-ready notes; the arming push AUTO-FIRED run 51936270260.

**Known boundaries (honest):** the device-side eyeball rides the notes' checklist (the avatar tap, the folder undo, the tofu grid, the pickers' ✕).

**Next session:** the owner's next round from their report; the standing candidates stay queued (the §147 Add Login companion, the §148/§149/§151 deferred mirrors).

---

## Session 2026-12-26 — ROUND 15'S PHONE AUDIT: four real mirrors queued; the desktop's round is BUILT + PUSHED in its own repo

**Goal:** the owner's correction round ("take effect for both mobile (if applicable) and desktop") — audit the nine asks against the phone's seats before any build.

**Status: the AUDIT is DONE (DECISIONS §157); the phone's mirrors are QUEUED on their own lane.** The desktop's round landed in five pushed milestones (its repo's §177): the heading cleanup, the context-menu fixes (the desktop's Remove was a silent no-op — the wiring never reached the list), the delete-with-undo rule (Go side included), the tofu probe + picker close, the 280px detail floor + dynamic resizer maxes, the un-bold, the bare note pill, the compact Plain/Rich pair. The phone's four real mirrors (§157): the avatar-as-trigger, the un-bold check, the delete-undo rule, the emoji tofu + close; five asks N/A with reasons.

**Known boundaries (honest):** the phone's four mirrors did NOT build this session — the desktop's round consumed the window; they open their own lane (v0.41.0/vc47/bn47, the six gates + the §129 conductor ritual) per the §147-151 convention. The desktop's release flight (v1.48.0) also awaits its own session.

**Next session:** the phone's round-15 mirror lane — read AGENTS.md + this file + DECISIONS §157 first; build the four real mirrors (the avatar-trigger, the un-bold seat check, the delete-undo toasts, the emoji probe + close), record the N/A set, then the v0.41.0 flight if the owner orders it.

---

## Session 2026-12-26 — the v0.40.0 release flight: UX Round 14's phone mirrors FLOWN (§156; the §154/§155 build's own release session; the desktop's flown v1.47.0 twin)

**Goal (written before pushing):** fly the phone v0.40.0 flight per the D52/§129 ritual on the §154/§155 built tree — the five-place stamp 0.40.0/vc46/bn46, build-all.sh's aapt guards SAYING the pair, release-v0.40.0.yml armed with the v0.39.0 copy's push trigger retired the same push, the paste-ready notes, the six gates on the exact stamped tree, then the arming push → workflow → byte-verify → releases/latest ritual, then the ledger close at §156.

**Status: LANDED AND RELEASED — v0.40.0/vc46/bn46 is live** (Release 497868821; the annotated tag v0.40.0, tag object 3a4126de8e2d135075030a354da61c1b656daa0e, at the arming commit 0d28f62; releases/latest → v0.40.0; the APK **30,782,145 bytes, sha256 59a3969db3e09bbb4ef73ff246402a9cbc66f340a08400a744344b35808e43bb** — byte-verified against GitHub's own asset digest on an independent re-download). The arming push AUTO-FIRED the workflow first try: **run 51869818004 ALL GREEN** (created 00:18:37Z, completed 00:27:20Z; the ritual's six gates + the prebuild + the §40 memory guards + the APK + the aapt/apksigner verification at versionCode 46/versionName 0.40.0, then the deploy: the annotated tag, the Release with the notes + the app-release.apk asset, releases/latest). The gates re-run green on the stamped tree locally BEFORE the push: typecheck ×4, vitest 780/780, ESLint, token lint, AA 34/34, check:version 0.40.0/46. **The trigger retirement, critical this lane:** the build session's ux14-driver pushes had re-fired the v0.39.0 workflow three times (runs 51845556823 success / 51846142059 cancelled / 51846455701 success — the idempotence held every completed firing, nothing moved); the v0.39.0 copy's push trigger retired at the arming push (workflow_dispatch-only, the §125/§129/§137 convention) — the arming push fired release-v0.40.0.yml ALONE, and no later code push can re-fire the v0.39.0 lane.

**Known boundaries (honest):** the device-side eyeball (the pale shadow on a real screen, the pencil beside the revealed value, the note chip on a noting item, the folder chevron honesty in the tree) rides the release notes' minute-long checklist; the APK was NOT built locally (the runner's ritual built + verified it); the §147/§148/§149/§151 deferred mirrors stay queued on their own lanes.

**Next session:** the owner's next round from their report.

---

## Session 2026-12-25 (the build window) — UX Round 14's phone mirrors BUILT (§154/§155; the desktop's flown v1.47.0 twin; NO release this session — the release is its own session per the owner's working order)

**Goal (written before pushing):** mirror the desktop's UX Round 14 (its spec docs/specs/ux-round-14.md — THE contract; its DECISIONS §175–§176) in the phone's own shapes per this repo's own audit-first convention: the audit → the spec → three build checkpoints (the shapes → the editors → the additive seats), each with the full gates + the pins + the VLM captures both themes + a push; the ledger close; NO version stamp, NO tag, NO release.

**Status: DONE — the mirrors are BUILT and CLOSED (DECISIONS §154 + §155), three checkpoints pushed.** M1 (48be207): the `actionShadow`/`actionShadowDark` tokens + the parsed `ui/shadow.ts` recipe, the copy family's prominence (the three row seats + CompactCopyButton, glyph → large, 44dp unchanged), the header identity tile (A2). M2 (e0d1f96): the value card's Edit pencil (A3 — revealed-only, the same onEdit route; the reveal already in-place unmasking), the note pill's label (A4, zero new strings), the note chip (A5). M3 (72a1e6e): the custom-fields wrapper (A10), the chevron honesty (A11 — the tree's folder rows read the derived expandable; the sheet's drillsHasContent), the artist README mirror (A9), the A6/A7/A8 N/A pins. Suite **780/780** (+28 pins, uxRound14.test.ts; two stale source pins re-aimed per §138); the six gates green at every checkpoint (typecheck ×4, ESLint, token lint, AA 34/34, check:version 0.39.0/45 — the version UNTOUCHED by design); the BEFORE/AFTER captures + the VLM reviews both themes under `docs/assets/2026-12-25-ux14-*` (the drivers `scripts/ux14-phone-capture.mjs`, `ux14-m2-capture.mjs`, `ux14-m3-capture.mjs`; the harness fixtures updated — fake-item-4 note-bearing, fake-item-0 masked).

**Known boundaries (honest):** the phone's A2 ladder is its own 40dp (the desktop's 48/34 is its 36px-row rhythm — the recorded divergence); A5's chip is a signal not a control (the phone's detail is a read surface); A7's per-verb glyphs stay the phone's text-led card idiom. The device-side eyeball on the pale shadow rides the release's device checklist. **NOT this session (the owner's own working order): the version stamp, the tag, the release — the phone v0.40.0 flight is the release session's own** (the D52 five-place stamp + build-all.sh guards + release-v0.40.0.yml + the notes; the v0.39.0 trigger retires at the arming push per the §125/§129 convention).

**Next session:** the phone v0.40.0 release flight per the D52/§129 ritual on this built tree, then the owner's next round from their report.

---

## Session 2026-12-25 (the build window) — the icon-library gap-fill round BUILT AND FLOWN (v0.39.0/vc45/bn45; the desktop's 543392e twin)

**Goal (written before pushing):** the owner's audit→gap-fill→prioritize directive — audit the flown 43-pack against the 62-service approved list, source every missing service's OFFICIAL mark from the internet (no fabricated/improvised assets; verify first — VLM QA in both themes), re-tier the whole pack by practical importance (Gmail first, deterministic), raise the pins, fly v0.39.0/vc45/bn45 per the D52 ritual, close the ledger at §153.

**Status: DONE — the round is BUILT, FLOWN, and CLOSED (DECISIONS §153).** The audit: 62 genuinely missing, zero alias-duplicates (the Google ecosystem = one icon; CommSec≠CommBank both present; no Medicare/ATO). The sourcing (two sessions, the sandbox recycled between; round 1's artifacts rode `docs/assets/pack-entries.json` + the pushed `gap-manifest.json`): 14 via simple-icons@16.41.0, the rest through the badge-model potrace pipeline — and the round-1's ten honest exclusions (commsec, australiansuper, awaresuper, flybuys, kayo, ing, restsuper, everydayrewards, tenplay, optus) ALL RESOLVED in round 2 (b4ada22: the official CommSec lockup diamond, the Optus yes-app favicon via the gstatic mirror — optus.com.au is Akamai-blocked, the PD en-wiki Network-10 vector, the ING favicon's orange lion alone, the Kayo 400px App Store icon, the official favicons for the rest; the traps caught: Commons "File:ING logo.svg" is a Japanese CATV network, the Aware Super SVG is fair-use, the VLM's brand recall is noise vs the source-vs-trace sheet; the pipeline's three potrace bugs fixed — the y-flip transform, the PBM polarity, the fit padding + denoise). The desktop (543392e): the generator grafted with the 105-entry CURATION + the 47-trace VENDORED_GAP table (per-entry provenance), window 60–110, budget 260KB (209.7KB actual, 105 icons: 40 si + 13 multicolor + 5 archived + 47 gap-traces); desktop gates green (tsc, vitest 728/728, token lint, string lint, vite build). The phone (550a39b: the re-graft, 212,756 bytes VERBATIM; f8817c0: the stamp): no seat changes needed — the same render chain carries the 105; the pins raised (105 entries, the 60–110 window, the CI literal 105-slug list, the byte-parity line count 105, the NEW priority-order pin, ten AU alias probes); suite **752/752**, gates typecheck ×4, ESLint, token lint, AA 34/34, check:version 0.39.0/45. The flight: release-v0.39.0.yml (the v0.38.0 trigger retired the same push) + the notes; **run 51789468397** (the conductor unchanged: six gates + prebuild + APK + the annotated tag + the Release).

**Known boundaries:** the Add Login companion (§147) + the §148/§149/§151 deferred mirrors stay queued on their own lanes. The next curation change rides a fresh generator run + graft (never a hand-edit of brand-pack.ts); the byte-parity pin answers any desktop drift.

**Next session:** verify this release flight's landing (the tag v0.39.0 object, the Release + the APK asset byte-verified against GitHub's own digest, releases/latest → v0.39.0) if the window closed before the run finished, then the owner's next round from their report.

---

## Session 2026-12-24 (the build window) — the phone's OWN brand icon pack round BUILT AND FLOWN (v0.38.0/vc44/bn44; the desktop's §173 twin)

**Goal (written before pushing):** build the spec (`docs/specs/brand-icon-pack.md`) end to end — M1 the pack module (the desktop's shipped 43 VERBATIM, `#`-less fills), M2 `BrandGlyph` + the brand branch at ALL THREE seats (EntryTile, the editor trigger, the picker cells), M3 the Brands tab + the alias search + `catBrands` en/fa, M4 the node-pure pins + the six gates + the BEFORE/AFTER captures with the VLM family review, then the **v0.38.0/vc44/bn44** flight per the D52/§129 ritual (carrying §145's unflown Search mirror — the notes name both) + the ledger close at **§152**.

**Status: DONE — the round is BUILT, FLOWN, and CLOSED (DECISIONS §152).** M1 the pack (2bb4cb0: the desktop's 43 VERBATIM via `scripts/graft-brand-pack.mjs`; `#`-less fills; the pure `resolveBrandIcon` + `brandSearch`) · M2+M3 (c0211cd: `BrandGlyph` with the dark flip as the ink token through `useColorScheme`; the brand branch FIRST at all three seats; the Brands tab LAST; the both-pack alias search committing `brand:<slug>` through the existing seam; `catBrands` en/fa) · M4 (fc50763: 16 node-pure pins, suite **751/751**, incl. the byte-parity pin against the desktop's table; the VLM family review CAUGHT the harness's dark-flip defect — RNW's Appearance is a read-only matchMedia stub — fixed by `harness/src/theme-media.ts`, the FIRST import patching the media query the DEVICE never needs; the dark captures retaken with the truthful flip; the FOURTH seat closed mid-flight: DetailShell's header renders the BrandGlyph). The flight: the D52 five-place stamp 0.38.0/44 + build-all guards + `release-v0.38.0.yml` (the v0.37.0 trigger retired the same push) + the notes (e6f0c3b); the workflow's sed-carried §144 copy fixed before the queued run reached it (9445679, the mis-copy run cancelled). **Run 51659688489 ALL GREEN** — the annotated tag v0.38.0 (object 55c83cd) at 9445679; **Release 496581241** live with the notes + the APK asset (30,613,937 bytes, sha256 f314fa03…f19b8ee0, byte-verified against GitHub's own digest on an independent re-download); `releases/latest → v0.38.0`. The arming race resolved harmlessly (the stray v0.37.0 run completed success on the already-correct 0.37.0/43 tree — the idempotence path). The owner's round-open message: "I accept the truth and your judgement, push commit release new version."

**Known boundaries:** the Add Login companion (the desktop's live-preview Name row + Brands-first seeding) rides §147's deferred round; the §148/§149/§151 deferred mirrors stay queued on their own lanes. §145's Search mirror FLEW on this lane (the notes named both).

**Next session:** the deferred queues are the lanes — §147's Add Login companion (the picker is already in place for it), §151's two real mirrors (the document-secret verdict removal + the meta/stats trim), §148's four; read `AGENTS.md` (the desktop's, the shared discipline) + this file + `DECISIONS.md` tail + the relevant audit first. The brand pack's byte-parity pin answers any future desktop curation change with a fresh graft (`scripts/graft-brand-pack.mjs`).

---

## Session 2026-12-24 — the phone's OWN brand icon pack round SPEC'D (audit + spec, no code; the desktop's flown §173 is the map; the lane is v0.38.0/vc44/bn44)

---

## Session 2026-12-23 — the UX Round 6 phone half BUILT AND FLOWN (v0.37.0/vc43/bn43; the desktop's v1.37.0 twin)

**Goal (written before pushing):** open the phone half of UX Round 6 per docs/specs/2026-12-22-owner-round-ux6.md — its own audit, the applicable mirrors, the six gates, its own lane.

**Status: DONE — the applicable set built (07d0223), the lane armed and flown.** A5 the richHint sentence dies (4 string files + both render seats); A9 Value→Content/«محتوا»; A6 the filled labeled buttons gain the border-line hairline (14 files); A8 the 300-char capped document preview. The N/A set recorded with reasons (A1/A2/A3/A7/A10) — no silent skips. The harness repaired (3983c43 — the capture-group aliases for the deep imports outside root) + 10+10 BEFORE/AFTER captures both themes. Gates: typecheck ×4, vitest 735/735 (the §139 A9 source-scan pin reworked per §138), ESLint, token lint, AA 34/34. The lane: D52 stamp 0.37.0/43 + build-all guards + release-v0.37.0.yml + notes (a346d5e) — the arming push AUTO-FIRED (run 51357806539); the workflow's create-release stamps the annotated tag v0.37.0 and publishes the Release.

**Known issues / boundaries (honest):** the sandbox recycled mid-session — the phone's local work was rebuilt from GitHub; the desktop's pushed commits were untouched.

**Next session:** verify the release flight's landing (the APK byte-verification + releases/latest) if this window closed before the workflow finished, then the owner's next round from their report.

---
## Session 2026-12-22 (evening) — the owner's ten-ask round SPECCED (the phone companion; no code; the full round spec rides the desktop repo)

**Goal:** the owner's ten asks (five screenshots, kept OUT of git) were specced as the desktop's UX Round 6; this repo carries the same spec with the phone's applicability section — `docs/specs/2026-12-22-owner-round-ux6.md` (7eecd8a; the full round spec is the desktop repo's `docs/specs/ux-round-6.md`, its 288612d).

**Status: DONE — spec only, no phone code.** The phone's applicability per the spec's mobile section: **A5 applies** (the richHint sentence — the phone carries the same string at `packages/strings/src/index.ts:74` + `packages/app/src/strings.ts:907`; remove it wherever it renders under the doc editor, same scope default); **A9 applies** (every user-facing "Value" → "Content"/"محتوا" — the EditorSheet's field label, the strings sweep); **A1/A3/A4/A6/A7/A8 are audit-first mirrors** (the copy-glyph family on the phone's scale, any wrapping options row, the panel principles — never a pixel-paste, the button-border rule within the phone's tokens + AA gate, the note container, the long-document view); **A2 and A10 default unchanged** (the phone's rows carry no chars meta; the phone's placeholder is already the plain "Search Clavis…", not the "@ #" wording the owner quoted — a two-line change if the owner wants it plain "Search" too).

**NOT done this session (honest):** nothing was due — this was the spec window; the phone half opens with its own audit per the standing convention.

**Next session:** open the phone half of UX Round 6 — read the spec + DECISIONS + this file first; build ONLY what the phone's audit marks applicable (A5 + A9 certain, the rest per audit); anything N/A gets recorded as such — no silent skips. If phone code changes, the flight rides the next lane after v0.36.0/vc42/bn42 (v0.37.0/vc43/bn43) with the six gates + the §129 conductor ritual. The standing candidates stay queued (the zip import/export successors, the block-screenshots toggle, the §121 tail's v2 list, the rich-notes rendering follow-up).

---
## Session 2026-12-22 (afternoon, later) — §142 the eleven-asks round CLOSED: A9 + A7 built and flown in v0.36.0/vc42/bn42 (the parallel-window session)

**Goal:** the prompt's two-ask channel — A9 the Farsi-numerals preference (M4's second half) + A7 the vault-remove repair with the real Delete vault (M5), then the release flight. The channel's premise said v0.35.0/vc41/bn41; that lane was flown by the parallel §143 session mid-task (the green mirror alone, the remainders re-declared) — this round rode the clear lane **v0.36.0/vc42/bn42**, exactly what §143's ledger re-declared.

**Status: DONE AND RELEASED — v0.36.0 is live** (Release 492917678; the annotated tag v0.36.0 at the stamp commit 84fb0d2; releases/latest → v0.36.0; the APK **30,568,381 bytes, sha256 afe642461832f66aff0bd5346b43074a5540a00eb03899b36ed98e6e14f77604**, byte-verified against GitHub's own asset digest on an independent re-download). The arming push AUTO-FIRED first try: **run 51071002350 ALL GREEN** (the ritual's six gates, the prebuild, the §40 memory guards, the APK, the aapt/apksigner verification at versionCode 42/versionName 0.36.0, then the deploy). The gates on the stamped tree: typecheck ×4, vitest **735/735** (grown from 703 with the round's 32 new pins — 25 for A9 in elevenAsksM4b, 7 for A7 across vaults/vaultSwitcherModel), ESLint, token lint, AA 34/34, check:version 0.36.0/42.

- **A9 (8d6f450):** the fa-only Settings toggle (default ON) — the SecureStore item `clavis.mobile.faNumerals` beside `clavis.mobile.locale` with its own pure mirror (locale.ts's own structure); `mapTypedDigits` at the content inputs (EditorSheet value/env/doc/field + DocumentEditorSheet draft — the A8 seats; the rune rule: pure-Latin secrets keep their digits), `shapeDigits` at the content renders (EntryDetail value/note/fields/document, EntryRow preview + snippet, QuickSheet snippet, SharedView masked line; the chrome's ISO dates/counts stay Latin); the matcher's Latin↔Farsi digit equivalence BOTH directions (core search.ts `foldDigits` at ParseQuery/wordTier/tag-cat filters + searchMatch's per-rune fold at the accents/snippets); stored bytes never rewritten (the map never rides a controlled input's value — the negative-scan pin). Live-harness probes: the fa row renders + the toggle flips the real mirror; typing "کد 123" in the value input yields "کد ۱۲۳"; "ghp_12345" survives. Captures: docs/assets/2026-12-22-a9-settings-fa-*.
- **A7 (f395886):** the M5 red line honored — the harness's new `?stage=vaults` (the REAL VaultSwitcher over a fake two-entry registry, the ACTIVE booted; the expo-file-system/legacy vite alias for the settings stage's graph) reproduced the owner's wordless refusal FIRST (`2026-12-22-a7-before-*`: refusalRendered false, dialog open, both themes); the fix renders the routed sentence INSIDE the remove ConfirmDialog (writeRefusal's one table unchanged, the dialog stays open); `deleteVaultEntry(id, activeId)` (active + last refusals in the remove's own order, else the folder AND registry entry go — unrecoverable, folder first + registry LAST); the manage row's Delete affordance; the delete confirm's own permanence-naming copy en+fa (distinct from the remove's "nothing is deleted"); the delete surface's back → Manage. AFTER captures: `2026-12-22-a7-after-*` (the sentence on both dialogs, both themes).

**NOT done this session (honest):** the device-side checks ride the release notes' minute-long checklist (the fa row, the numeral typing, the digit search probes, the remove sentence, the delete flow); no desktop parity claimed for the delete verb (mobile-shaped; the desktop repo's own call).

**Next session:** the eleven-asks round is CLOSED (all eleven shipped across v0.34.0/v0.35.0/v0.36.0) — the next round opens with its own audit + spec per the standing convention; the standing candidates stay (the zip import/export successors, the block-screenshots toggle, the §121 tail's v2 list, the rich-notes rendering follow-up).

---

## Session 2026-12-22 (afternoon) — §143 the v0.35.0/vc41/bn41 release flight: the green mirror reaches the owner's phone (the owner's "commit push deploy release new versions" ask; the desktop twin's v1.36.0 flew the same window in ITS repo)

**Goal:** the owner's release ask — §141's colour mirror was landed and pushed on main (six gates green at the landing, re-verified fresh this window); this session stamps v0.35.0/vc41/bn41 in the D52 five + build-all.sh's guards + the APK copy name, arms release-v0.35.0.yml (its own path the trigger), retires the v0.34.0 copy's push trigger, writes the paste-ready notes, re-runs the six gates on the stamped tree, and flies the arming push → workflow → byte-verify → releases/latest ritual, then closes the ledgers.

**Status: LANDED AND RELEASED — v0.35.0/vc41/bn41 is live** (Release 492882992; releases/latest → v0.35.0; the APK **30,561,417 bytes, sha256 45b429a5…ff20dc**, byte-verified against GitHub's own asset digest on an independent re-download — Android package confirmed on the re-downloaded file; the annotated tag v0.35.0 at the arming commit 1a5d718, stamped by create-release.py in the flight). The arming push AUTO-FIRED the workflow first try: **run 51066831198 ALL GREEN** (the ritual's six gates — typecheck ×4, vitest 703/703, ESLint, token lint, AA 34/34, check:version 0.35.0/41 with the tag stamped in CI — the prebuild, the §40 memory guards, the APK, the aapt/apksigner verification at versionCode 41/versionName 0.35.0, then the deploy: the annotated tag, Release 492882992 with the notes + the app-release.apk asset, releases/latest → v0.35.0). The arming commit itself: the D52 five-place stamp (root package.json, core version.ts, app.config.ts version + versionCode 41/buildNumber 41) + build-all.sh's aapt guards (the messages now SAY the expected pair 41/0.35.0 — the §130 class) + the APK copy name Clavis-v0.35.0.apk; release-v0.35.0.yml armed; the v0.34.0 copy's push trigger RETIRED the same push (workflow_dispatch-only, the §125/§129/§137 house convention); the notes paste-ready at docs/releases/v0.35.0-release-notes.md. The six gates re-run on the stamped tree BEFORE the push, all green locally.

**The honest re-declaration, amended mid-window:** A9 (the numeral preference) + A7 (the vault-remove repair) were slated for this lane and were UNBUILT when the flight was cut — this release ships the colour mirror alone, at the owner's release ask (the notes + the tag message both say so). While the workflow flew, the parallel session landed A9 on main (8d6f450, suite 728/728) — AFTER the release's tree was cut at 1a5d718, so it rides the NEXT lane (v0.36.0/vc42/bn42) together with the still-unbuilt A7.

**NOT done this session (honest):** the device-side visual check (the greens on the owner's phone) rides the release's device checklist (§141's Switch ceiling stands — the toggle tracks are token-pinned, the visual check rides the device); the APK was NOT built locally (the runner's ritual built and verified it).

**Next session:** A9 landed (8d6f450 — its round's own ledgers follow in ITS session) → A7 (the vaults stage + the refusal render fix + the real deleteVaultEntry verb) → the v0.36.0/vc42/bn42 flight per docs/specs/eleven-asks.md. The suite's build gates now stand at 728/728.

---

## Session 2026-12-22 (night) — §141 the green rebrand mirror: the phone follows the desktop's new greens (colours only; no release)

**Goal:** the owner's colour ask, phone half: green600 → **#00873C**, green700 → **#00732F**, colorSuccessText → **#00732F** (small green text/icons on light backgrounds — #00873C is slightly too light on the grey canvas: it measures 4.27:1 on #F3F6F9, below AA), switchOn → **#00873C**; the dark-theme greens (#6BF178 and related) UNTOUCHED; colours only — every touch target keeps its size; then the case-insensitive sweep for hard-coded 0C8018/08510F outside the history files.

**Status: LANDED (committed + pushed; no release — v0.34.0 stays latest, the change rides the v0.35.0/vc41/bn41 lane with A9/A7).** The six gates green on the change tree: typecheck ×4, vitest **703/703**, ESLint, token lint, AA **34/34** (the light success pair now #00732F on #FFFFFF = 6.01:1; knob-on-green 4.63:1 ≥ 3:1 non-text; every dark pair unchanged), check:version 0.34.0/40. The diff: `packages/tokens/src/tokens.ts` (green600/green700/colorSuccessText/switchOn; the dark values byte-identical), `harness/tailwind.config.cjs` (the inlined tailwind mirror, regenerated per its own header rule), `packages/app/src/core/m3Mirrors.test.ts` (the switchOn re-pin + the new green-family/success-text mirror pins; the AA-34 count and the variant wiring stand). Live-harness verified at 390×844: the recent sheet's copied ✓ probes rgb(0,115,47) (light, was rgb(12,128,24)) and rgb(107,241,120) (dark, unchanged); the §138 Switch ceiling stands for the toggle tracks (the device checklist carries them). Captures: docs/assets/2026-12-22-greenrebrand-*. DECISIONS **§141** is the record; the desktop twin landed the same window (its DECISIONS §161).

**NOT done this session (honest):** the device-side visual check (the greens on the owner's phone) rides the next release's device checklist; the APK build was NOT run (no release this round; zero native/gradle-graph changes — the diff is token/JS-side only, build-all.sh's graph untouched).

**Next session:** A9 (the SecureStore seam beside clavis.mobile.locale, locale.ts's shape) → A7 (the vaults stage + the refusal render fix + the real deleteVaultEntry verb) → the v0.35.0/vc41/bn41 flight per docs/specs/eleven-asks.md. The suite's build gates stand at 703/703.

---

## Session 2026-12-22 (evening) — §139 M3 the A4 flip + M4's A8 BUILT (the rebuilt sandbox; A9/A7/M6 follow)

**Goal:** continue the eleven-asks round from the prompt — but the sandbox was RECYCLED: the repo was re-cloned fresh from origin (the prompt's premise HEAD 4424b02 was already two commits behind; upstream had ca8bbe3 the harness library-stage fix + 9a92a64 the M2 landing, both verified present and green on the fresh clone — suite 679/679 baseline). This session built from there.

**Status: the round's v0.34.0/vc40/bn40 FLOWN — M3 (A4 the flip) 2c6aaa3 + A8 (the Vazirmatn rule) 3bb7451 LANDED, then the M6 flight: the stamp cd87af6, run 51051333715 ALL GREEN, Release 492776215 live, releases/latest → v0.34.0, the APK 30,561,413 bytes sha256 c9020d931821c7d5d3cc62d0a8e0e23e28741bbb1a4f7b5ad745d7d1b373dc9f byte-verified against GitHub's server digest (an independent API re-download). A9 and A7 are the round's honest remainders — they ride the NEXT release (v0.35.0/vc41/bn41), NOT this one (the lane is stamped and flown).**

- **M3/A4 (2c6aaa3):** absent visibility reads FULL on the phone (service.ts uiItem — the value crosses the envelope; "by default nothing is secret"); the spelled `"masked"` level (VisibilityMasked, NormalizeVisibility keeps it) is the way back to today's redacted read; partial keeps the gated hint. THE TRAP FIXED: EditorSheet's save writes the SPELLED "masked" (the pre-flip "" write would read FULL and silently display a Masked save in the open); editorGuard's edit mapping re-aimed READ-PRESERVING (an absent row seeds "full" — the level the phone READS — so an untouched edit-save never silently redacts an open item; the reverse mapping was the trap's mirror); createDraft's default is "full". The render sites flipped with the read (EntryRow's ladder, EntryDetail's isFull + member rows, QuickSheet's rowPreview, searchMatch's displayable gate — an absent item's content hit carries the snippet). The vault bytes NEVER change (no migration; the store keeps absent). The desktop divergence verified read-only against the desktop repo's model.go:64: the desktop coerces the spelled "masked" away, so a phone-authored masked item reads masked on BOTH clients; a phone-authored absent item reads full on the phone / masked on the desktop — §139's flagged asymmetry. The control's notes re-voice en+fa (MaskedNote "Dots — hide the value"; FullNote "(default)"). +13 pins (elevenAsksM3.test.ts), 18 pre-flip pins re-aimed (every redaction fixture spells the masked level; the flip has its own absent-read pins). **Suite 695/695; six gates green.** Live-harness verified: the absent GitHub token's value renders open with NO Reveal button (detail), the library rows carry values, the editor control seeds "· Full" for absent rows, the Masked pick round-trips through the control. Captures under docs/assets/2026-12-22-m3-* (light+dark).
- **M4/A8 (3bb7451):** core/farsiText.ts — hasFarsiScript (the Arabic-script blocks; Farsi digits count; ZWNJ alone doesn't) + contentFontStyle (Vazirmatn the moment Farsi script rides the LIVE text, monospace otherwise — the secret/key Latin voice survives). Wired at every content seat: EditorSheet's value/env/doc/field-value, DocumentEditorSheet's draft, EnvPastePreview's key chips, SharedView's masked line; the dead MONO_STYLE consts retire. +8 pins (elevenAsksM4.test.ts). **Suite 703/703; six gates green.**

**NOT in v0.34.0 (honest — the round's remainders, pre-declared in the release notes):**
- **A9 the numeral preference** (the fa-only Settings toggle default ON, the typed-digit mapping at input, the display shaping, the matcher's Latin↔Farsi digit equivalence) — unstarted; the next release's first build item.
- **A7 the vault-remove repair** — the M5 discipline (reproduce FIRST: the harness ?stage=vaults driving the ACTIVE-vault remove path, the wordless-refusal BEFORE capture at VaultSwitcher.tsx:472-496) — unstarted; rides beside A9.

**The v0.34.0 flight's own record:** the D52 five-place stamp + build-all.sh's guards (the §130-class stale ':152 versionCode != 38' message FIXED — the guards' messages now say the expected pair 40/0.34.0) + the APK copy name Clavis-v0.34.0.apk; release-v0.34.0.yml armed (its own path the trigger) + the v0.33.0 copy's push trigger RETIRED the same push; the notes paste-ready at docs/releases/v0.34.0-release-notes.md (the pre-declared A9/A7 remainders named in the tag message); the arming push AUTO-FIRED the workflow on the first try — run 51051333715 all green (the six gates + the prebuild + the §40 memory guards + the APK + the aapt/apksigner verification at 40/0.34.0 + the deploy); create-release.py stamped the annotated tag v0.34.0 at cd87af6 and published Release 492776215 with the notes + the app-release.apk asset; the APK re-downloaded through the API and byte-verified against GitHub's own server-served digest; releases/latest → v0.34.0.

**Next session:** A9 (the SecureStore seam beside clavis.mobile.locale, locale.ts's shape) → A7 (the vaults stage + the refusal render fix + the real deleteVaultEntry verb) → the v0.35.0/vc41/bn41 flight. The suite's build gates stand at 703/703.

---

## Session 2026-12-22 (later) — §139 the eleven asks round OPENS + M1 BUILT

**Goal:** open the round (audit + spec + DECISIONS §139, docs-only) then build M1 — A1 the collapse-all, A2 the scope retirement, A6 the search-match snippet rows.

**Status: the round is OPEN and M1 is LANDED (committed, pushed).** The round-opening docs commit (b08b714): `docs/audits/2026-12-22-eleven-asks.md` (every seam of the eleven asks at file:line on the tree at ab31768 — the A4 trap and the A7 silent-refusal bug both confirmed LIVE), `docs/specs/eleven-asks.md` (M1–M6 closing in v0.34.0/vc40/bn40 — the lane is clear, v0.33.0 HAS FLOWN), DECISIONS §139 (the visibility-default divergence absent=full mobile-only flagged to the owner, the W2 content-render amendment displayable-only snippets, the numeral-pref mechanism + default, the version target). The M1 commit: A1 (the lift + the two-tap verb + the trigger with the live a11y pair en+fa), A2 (both surfaces + the paired key removal en/fa), A6 (the pure searchMatch derivation + EntryRow/SheetRow two-line rows + matchInfoForRows + the neutral label en+fa). **Suite 664/664** (634 + the 30 new elevenAsksM1 pins); the six gates green (typecheck ×4, vitest, ESLint, token lint, AA 34/34, check:version 0.33.0/39 — the M6 stamp moves it).

**NOT done this session (honest):**
- **The M1 harness captures:** the new `?stage=library` (mounting LibraryHome) broke the harness's module graph — even the `recent` stage went blank; the edit is REVERTED (the harness is whole — verified: recent renders again). The captures need the stage's own debugging window (likely a missing stub for one of LibraryHome's transitive imports). The seam pins + the wiring scans carry M1's verification until then.
- **A7's reproduction** (the harness `?stage=vaults`) — M5's discipline (reproduce BEFORE the fix) is unchanged.
- M2 (A3 export toggle + A5 icons + A10 switcher + A11 placeholder), M3 (A4 the visibility flip + the Masked-save trap), M4 (A8 Vazirmatn + A9 numerals), M6 (the v0.34.0/vc40/bn40 flight) — all unstarted; the spec at docs/specs/eleven-asks.md carries every seam.

**Next session:** fix the harness library stage (a stub/debugging window — start from `git log -1` on this commit and re-apply the stage with the missing stub found), take the M1 captures (light+dark), then M2 → M5 → the M6 flight per the spec.

---

## Session 2026-12-22 — §137 the clean-slate + keep-my-edit round BUILT + v0.33.0 FLOWN — the round is CLOSED

**Goal:** build the owner's five phone-side asks (the clean slate, the keep-my-edit, the three mirrors of the desktop's UX Round 4) and fly v0.33.0/vc39/bn39.

**Status: DONE AND RELEASED — v0.33.0 is live** (Release 492038416; releases/latest → v0.33.0; the APK re-downloaded and byte-verified against GitHub's own digest — 30,549,321 bytes, sha256 26a47a0d…952f01; the annotated tag v0.33.0 on the flight's fix commit abc068a). M1 f605dd5 · M2 a828ef1 · M3 4b38e35 · the M4 stamp+arming 6463977 · the guard fix abc068a. Suite **634/634**; the six gates green on the exact stamped tree (typecheck ×4, vitest, ESLint, token lint, AA **34/34** — grown from 30, never weakened — check:version 0.33.0/39). The round's records: DECISIONS §137 (the round's defaults) + §138 (the build session's decisions + the flight's honest post-mortem: the transient foojay-resolver failure, the versionName guard's mis-stamped GREP — the §130 facts-drift class biting the stamper itself — and the green re-flight); CHANGELOG 2026-12-22; BUILD_LOG's session close.

**The round's landed shape (the owner's five asks, all live in v0.33.0):**
- **16 — the clean slate:** a new vault begins truly EMPTY (zero categories/items/groups on every create path); the §22 desktop-parity pin superseded for new-vault content (the divergence recorded both sides — the desktop keeps its seeding; its one-line follow-up is the owner's call, flagged in the desktop round's report).
- **17 — the keep-my-edit:** jump to another app and back — the edit is exactly where it was (the mask overlays the still-mounted tree; the 5-minute background grace keeps D18 as a bound; the secure-store snapshot restores the edit after a process death — same-vault only; cleared on save/discard/close).
- **12 — the toggles:** green when on; the Secret toggle's light red — the desktop's U45 hexes verbatim, one language across both clients; the AA gate grew to 34 pairs.
- **13 — the per-field copy:** every custom field row (detail card + editor) carries its own copy button; a secret field copies WITHOUT the reveal (the value never displays — verified live in the harness); no useCount bump.
- **15 — the heading copy:** a copy button beside every item's title on the detail.

**Known issues / standing items:**
- No device-side run this round: the Release notes' minute-long checklist carries the app-switch/restore check, the clean-slate check, the OS-switcher-mask check (the recents-snapshot privacy — the FLAG_SECURE fallback stays NOT taken, decided on evidence per §137), the toggle colors, and the no-reveal field copy.
- The harness's Switch ceiling (DECISIONS §138): react-native-web renders the RN Switch as a native checkbox — the toggle colors are token-pin verified, the visual check rides the device.
- The desktop's own starter seeding (the D22 divergence's other half): cleaning it is the owner's one-line desktop follow-up.
- The draft-privacy filter (excluding secret values from the snapshot) is §137's recorded revisit line — a one-line filter if the owner asks.
- The old queued candidates stand (the zip import/export successors D58, the block-screenshots toggle, the §121 tail's v2 candidates, the rich-notes rendering follow-up §130).

**Nothing is queued in this repo: the next round starts its own audit + spec session when the owner asks.**

## Session 2026-12-20 (later) — §135 the iconName catch-up round BUILT: the rebuild after the recycle, the v0.32.0/vc38 arming

**Goal:** complete the §135 round's flight — the desktop's v1.32.0 icon language mirrored on the phone and shipped as the phone's own v0.32.0.

**Status: DONE and RELEASED — v0.32.0 is live (Release 490063902). The §135 FLIGHT (2026-12-20, the arming push itself): FLOWN — v0.32.0 RELEASED. The arming push (ecd563f) AUTO-FIRED release-v0.32.0 exactly as designed (run 50632090060, event: push, head ecd563f — the M1-remaining/M2/M3 commits riding one push, the M3 arming files LAST in the paths filter) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.32.0/vc38, the badging-derived facts pair) → create-release GREEN → Release 490063902 live (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.32.0), the APK (app-release.apk, asset 910883134) re-downloaded and byte-verified — 30538085 bytes, sha256 24b9eb6677102001c001c55dc217006096a5db11e17c9c31604f3fd6d98bbb5e (GitHub's own asset digest matches the re-download) — releases/latest → v0.32.0, the annotated tag v0.32.0 riding create-release.py's own flight; the retired v0.31.1 copy stayed silent (its trigger retired this same push). The desktop's "iconName mobile limitation" known-issue line retires in its own next touch.** The prior window built the round (three local commits, 590/590 local gates) but the sandbox recycled before anything past M1's first landing pushed — the built tree died with it. This session REBUILT the remaining round from the spec + audit on a fresh clone (the §129 precedent): **M1-remaining** (pushed first — the store verbs, the service envelope + all eight dispatch seams, the seven-test store twin pinning the FILE BYTES at the Go struct's own position, and the queued model.ts header-comment repair — b09ea72's push had dropped the backticks from the `"key":null` line); **M2** (the generated 142-name pack — the session's find: lucide-react-native 0.525.0 renamed the desktop's `Home`/`IceCream` files, the generator's file-list validation caught it and the FILE_RENAMES map follows the installed file while the stored name stays the desktop's; the EntryTile chain iconName → emoji → glyph through the ONE cssInterop bridge; every row consumer; the IconPickerLevel with the desktop's search box; the editor's second trigger + all seven save paths; the seeded 19-key en+fa strings; the 12-test app pin suite); **M3** (the v0.32.0/vc38/bn38 stamp in the D52 five + build-all.sh's guards and the APK copy name; release-v0.32.0.yml armed; the v0.31.1 copy's push trigger retired per the §129 convention; the notes paste-ready; the ledger grafts riding). **The six gates green on the stamped tree: typecheck ×4, vitest 583/583 (558 + the round's 25 new pins), ESLint, token lint, AA 30/30, check:version 0.32.0/38.** The pushes: M1-remaining → M2 → the M3 arming push LAST (its landing auto-fires release-v0.32.0 per the standing ritual). The round's decisions are DECISIONS §136.

**Known issues:**
- **`keys/release.jks` + `keys/keystore.properties` are git-tracked in a PUBLIC repo** (public since the §123 lift; README's §73 line still says "private repo" — the premise broke). Nothing was read, printed or moved this session (the safety rule). The fix is owner-side: rotate the signing key (or formally accept the exposure) and re-point §73. Standing until the owner answers.
- The harness captures + VLM verification were NOT re-run this session (the original round's captures died with the recycle; the seam pins + the Release-notes device checklist carry the visual verification — DECISIONS §136 records the call; revisit if the owner wants them).
- The vendored fa dictionary's inert sections stay script-owned (the §134 note stands).
- The rich-notes rendering follow-up (§130's recorded line) stays its own round.

**Next session:** the next round opens with its own audit + spec per AGENTS §3 (the standing candidates: the rich-notes rendering round §130's recorded line, the shared scan/merge home, the zip import/export successors). The desktop's own ledger retires its "iconName mobile limitation" line in its next touch.

## Session 2026-12-20 — §135 the iconName catch-up round OPENS: the audit + the spec (the owner's choice B; no code, by design)

**Goal:** open the phone's own round for the desktop's v1.32.0 icon pack — iconName support + its own version bump — audit + spec first (the round-opening convention); the build session follows.

**Status: DONE (the planning half) — pushed.** The audit at `docs/audits/2026-12-20-iconname-catchup.md` locates every seam with file:line on this tree (c2f4c83): the core's model/normalize/store verbs/service envelope + dispatch, the app's EntryTile + every row consumer + the editor's §88 affordance, the strings seam, and the D52/§129 release ritual — against the desktop's re-verified v1.32.0 contract (model.go's `IconName` position and rules, the 142-name ten-category pack, the EntryTile order **iconName → emoji → type glyph**, the 19-key en+fa iconPicker block). The audit's headline findings: (1) the phone's `NormalizeVault` rebuilds Items/Groups field-by-field, so a desktop-authored vault loaded AND re-saved by v0.31.1 **silently strips every iconName** — the §116.2 lockstep warning state, live; (2) the phone renders and picks nothing from the field. The spec at `docs/specs/iconname-catchup.md`: **M1** the core field (byte-compatible key position, every write verb, the envelope, the round-trip pins) → **M2** the render (the generated deep-import pack, the EntryTile chain, every row) + the in-sheet picker + the seeded strings → **M3** the **v0.32.0/vc38/bn38** flight per the standing ritual. The round's defaults are DECISIONS §135. The desktop side this window: its v1.33.0 flight was verified complete (tag → Release → both artifacts byte-verified → releases/latest); its ledger retires the "iconName mobile limitation" line in its own next touch.

**Known issues:**
- **`keys/release.jks` + `keys/keystore.properties` are git-tracked in a PUBLIC repo** (public since the §123 lift; README's §73 line still says "private repo" — the premise broke). Nothing was read, printed or moved this session (the safety rule). The fix is owner-side: rotate the signing key (or formally accept the exposure) and re-point §73. Standing until the owner answers.
- The vendored fa dictionary's inert sections stay script-owned (the §134 note stands).
- The rich-notes rendering follow-up (§130's recorded line) stays its own round.

**Next session:** the catch-up round's BUILD session — M1 (the core field + its pin suite) → M2 (the pack + EntryTile + rows + the picker + the strings + pins) → M3 (the v0.32.0/vc38 stamp + the arming-push flight + the ledger close). The copy-ready prompt is at the end of this session's report.

## Session 2026-12-19 — §134 S10 the program's final sweep: the unused-key retirement + the 0.31.1/vc37 stamp (the arming push flies the release)

**Goal:** the desktop S10 session's M1 mobile half — the program's standing cleanup list: `customFieldsHint`/`customFieldsEmpty` (the two verbose custom-fields strings S9 orphaned) removed from the app seam, stamped and flown as v0.31.1 per this repo's release convention.

**Status: DONE and RELEASED — v0.31.1 is live (Release 488273716). The flight:** the arming push (6058a05) AUTO-FIRED release-v0.31.1 (run 50352576629) — the ritual GREEN (the six gates, the APK at 0.31.1/vc37) → create-release GREEN → **Release 488273716 live**, the APK re-downloaded and byte-verified — **30,452,733 bytes, sha256 66b06f8d…a2dc** (GitHub's own asset digest matches) — releases/latest → v0.31.1; the retired v0.31.0 copy stayed silent.** The sweep: both keys removed from `packages/app/src/strings.ts` + `strings-fa.ts` (en+fa; zero remaining references verified across every package; the fa-seam completeness walk green — the screens are byte-identical to v0.31.0, nothing user-visible changes). The vendored desktop-dictionary snapshot (`fa-vendored.ts`, script-generated at v1.22.0) carries the same keys in its unimported `editorFields` section — left as generated (the vendor is script-owned; its next regeneration inherits the desktop's post-sweep fa.ts). The stamp: **v0.31.1/vc37/bn37 in the D52 five + build-all.sh's guards and the APK copy name**; release-v0.31.1.yml armed (the plain `branches: main` spelling; the v0.31.0 copy's push trigger retired per the §129 convention); the notes paste-ready at `docs/releases/v0.31.1-release-notes.md`. **The six gates green on the stamped tree: typecheck ×4, vitest 558/558, ESLint, token lint, AA 30/30, check:version 0.31.1/37.** This push is the arming push — it auto-fires release-v0.31.1 (the ritual → create-release → the Release, the annotated tag, the byte-verified APK, releases/latest → v0.31.1). The lockstep pair with the desktop's v1.31.0 closes the UI/UX refinement program: S1–S10, both repos, all flown. **The flight record rides the follow-up docs commit** (the §133 pattern).

---

## Session 2026-12-18/19 — §133 S9 the UI/UX refinement round's mobile half: the mirrored §134 search repair + the conservative editor polish — v0.31.0/vc36 RELEASED (the arming push itself flew the release)

**Goal:** Session 9 of 10 of the desktop's UI/UX refinement program (`Clavis-UIUX-Refinement` in the desktop repo; this session runs per the desktop's mandated reading order and its MASTER-SPEC "Android — conservative polish only" — the phone's identity, navigation, layouts, gestures preserved; the Android compared to its OWN baseline only). M1 the pre-change baseline (the mobile-shaped dev capture harness + 12 captures); M2 the mirrored §134 search-semantics repair in `packages/core/src/search/search.ts` with parity pins; M3 the conservative component polish (copy audit → visibility disclosure → custom-fields text cleanup); M4 the gates, the release ritual, the ledgers.

**Status: DONE and RELEASED — v0.31.0 is live (Release 488221576). The flight:** the arming push (fa6ddb8) AUTO-FIRED release-v0.31.0 (run 50344656068, event: push) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.31.0/vc36, the badging-derived facts pair) → create-release GREEN → **Release 488221576 live** (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.31.0), the APK (app-release.apk) re-downloaded and byte-verified — **30,452,929 bytes, sha256 1afef580a2ae1004ed10ec091c22e5b79dc0500d2810badfbbf31319d8dce031** (GitHub's own asset digest matches the re-download) — releases/latest → v0.31.0, the annotated tag riding create-release.py's own flight; the retired v0.30.3 copy stayed silent (its last run remains 2026-12-16's 49866047298).** The code M1–M3: M1 — `harness/`: react-native-web at 390×844 renders the REAL packages/app components against a FAKE-only vault booted through the REAL core Store+Service over an in-memory persist port (the QuickSheet's search runs the real engine); 12 baseline captures (recent/search-graf/detail/group/editor × light/dark, `docs/assets/2026-12-18-s9-baseline-*.png`) — the search-graf capture demonstrated the §134 defect LIVE on the phone before the fix. M2 — the mirrored fix: `SHORT_WORD_MAX=2` / `SUBSEQ_COVER_DIVISOR=4` (`subsequenceAllowed`) / `tokenMatch` (the content token rule verbatim, the 1–2-rune content-token-prefix asymmetry documented in the header); the wordTier re-aim (content rides the token rule at tier 1); 9 new parity pins in `search-s9.test.ts` + the four pre-S9 pins re-aimed — suite 558/558 (was 549); the live after-captures verify graf 4 rows → 1 row and 'o' one content-token-prefix row instead of the flood. M3 — the copy audit found NO genuinely identical duplicate pair on any single mobile surface (every surface carries exactly ONE prominent copy — nothing removed; `docs/audits/2026-12-18-s9-copy-audit.md`); the Masked/Partial/Full radiogroup rides behind a compact disclosure naming the current mode (min-h-11 the 44dp floor, three radios never a toggle, zero new strings, the save patch's visibility path untouched); the custom-fields hint line retires for one muted "No custom fields" line (`customFieldsNone` en+fa, the session's only new string); 5 VLM captures verify every changed state in both themes (`docs/assets/2026-12-18-s9-editor-after-*.png`). M4 — **the gates on the stamped tree, all green: typecheck ×4, vitest 558/558, ESLint, token lint clean, AA 30/30, check:version 0.31.0/36**; the D52 stamp 0.31.0/vc36/bn36 (package.json, version.ts, app.config ×3 + build-all.sh's guards and the APK copy name); release-v0.31.0.yml armed (the plain `branches: main` spelling — the §131 precedent; the v0.30.3 copy's push trigger retired per the §129 convention); the notes paste-ready at `docs/releases/v0.31.0-release-notes.md` (the Release body carries them: what's-new + the six-gates verification + the minute-long device checklist — the graf/single-letter/ghtk search probes, the folded visibility row, the compact empty state, the فارسی check).

**Next session:** S10 (the desktop's own repo — nothing is queued in THIS repo): the final acceptance + the lockstep release (the desktop's v1.31.0 closes the pair with this v0.31.0) + the unused-key sweep (the desktop's `savedNoChanges`/`noChangesYet`/`containsValue` + the mobile's `customFieldsHint`/`customFieldsEmpty` + the desktop's unused `--text-faint` token). The copy-ready prompt is at the end of this session's report.

---

## Session 2026-12-16 — §132 the persistence round's mobile half: 0.30.3/vc35 — the arming push flown, the runner's window this session's closeout

**Goal:** the desktop's v1.30.3 persistence round (the tray ghost finished — the broadcast-reachable watch window, its real-broadcast test, the whole rebuild on the main thread — plus the build hand-over that lets a new download take over and the startup entry follow it; all desktop-side) riding its lockstep twin: the verify-only 0.30.3/vc35/bn35 stamp.

**Status: DONE and RELEASED — v0.30.3 is live (Release 485247294). The flight:** the arming push (5ac4cc6) AUTO-FIRED release-v0.30.3 (run 49866047298) — the ritual GREEN (the six gates, the APK at 0.30.3/vc35, the badging-derived facts pair) → create-release GREEN → the APK re-downloaded and byte-verified (30,451,273 bytes, sha256 3b339a0e…272f), releases/latest → v0.30.3. The W9 lockstep pair is CLOSED with the desktop's v1.30.3 (Release 485227728).** The stamp: the D52 five (package.json, version.ts, app.config ×3) + build-all.sh's versionCode/versionName guards + the APK copy name; the facts pair stays badging-derived (§130's drift fix). The workflow: **release-v0.30.3.yml** the current copy (the §131 honest trigger spelling carried forward), the v0.30.2 copy's push trigger retired per the §129 convention (its idempotent no-op path proven by §130's re-flight). The desktop half is RELEASED (v1.30.3, Release 485227728, both artifacts byte-verified — the desktop repo's §132 record).

---

## Session 2026-12-16 — §131 the boot round's mobile half: 0.30.2/vc34 RELEASED (the W8 lockstep pair CLOSED with the desktop's v1.30.2)

**Goal:** the desktop's v1.30.2 boot round (the autostart tray ghost, fixed with a no-debounce TaskbarCreated watch + a serialized tray rebuild + a 30 s quiet-boot self-check — all desktop-side, the phone has no tray) riding its lockstep twin: the verify-only 0.30.2/vc34/bn34 stamp.

**Status: DONE and RELEASED — v0.30.2 is live (Release 484787761; the W8 pair CLOSED with the desktop's v1.30.2, Release 484767280). The flight:** the arming push (27a8970) AUTO-FIRED the workflow (run 49797840115, event: push — the trigger was always correct; the §130 no-fire was the display layer's ghost, not the file's bytes), the ritual GREEN at 0.30.2/vc34 with the badging-derived facts pair, create-release GREEN, the APK re-downloaded and byte-verified three ways (30,451,257 bytes, sha256 0827a96a…f95e8), releases/latest → v0.30.2; the retired v0.30.1 copy stayed silent. The stamp: the D52 five (package.json, version.ts, app.config ×3) + build-all.sh's versionCode/versionName guards + the APK copy name; the facts pair stays badging-derived (§130's drift fix). The workflow: **release-v0.30.2.yml** with the honest trigger comment — §130's "stray-bracket filter" was the shell display layer eating the list spelling; hex-verified this round, the pushed bytes were `[main]` all along — and the v0.30.1 copy's push trigger retired per the §129 convention (its idempotent no-op path proven by §130's re-flight, so its one last firing on this push exits 0 after the build). The desktop half is RELEASED (v1.30.2, Release 484767280, both artifacts byte-verified — the desktop repo's §131 record).

## Session 2026-12-16 — §130 the owner's two-bug round's mobile half: 0.30.1/vc33 RELEASED (the W7 lockstep pair CLOSED with the desktop's v1.30.1)

**Goal:** the owner's report on flying v1.30.0 — the dead New menu after a create; the missing full-screen + rich-text affordances on single new items. The mobile half: verify the phone clean against both, stamp 0.30.1/vc33/bn33, arm the release, record the follow-up.

**Status: DONE and RELEASED — v0.30.1 is live (Release 484233642; the W7 pair CLOSED with the desktop's v1.30.1, Release 484224418). The flight:** the arming pushes stayed silent (the stray-bracket branch filter failed open for §129's pushes but not this round's — the reliability fix rides the graft, the plain main spelling); the Run-button dispatch flew it (run 49711391049 ALL GREEN), the APK 30,451,265 bytes sha256 de37a04c…8713 three-way verified, releases/latest → v0.30.1, the title + body from the paste-ready notes. The facts-drift fix proven in flight (the runner's apk-facts carries the badging-derived pair). The graft's push auto-fired the workflow — the plain main spelling's first push-triggered flight (run 49713712862); its deploy step exposed the no-op path's latent crash (create-release.py died writing build/release-facts.json after the correct already-released detection) — mkdir fixed in the same window; a re-flight after a success now exits 0. The verification: the phone has no menu component riding its sheets (the §122 sticky-note prose field, the direct buttons) — the desktop's Menu defect cannot exist here; its note field reads the stored string, and the desktop's plain-stays-plain rule keeps every unformatted note byte-exact plain on both platforms. The stamp: 0.30.1/vc33/bn33 in the D52 five (root package.json, core version.ts, app.config.ts ×3 — the fifth is the v0.30.1 tag) + build-all.sh's three guards + the APK copy name. The one code-side change — **the facts-drift fix**: apk-facts.json's versionName/versionCode pair now DERIVES from the aapt badging line, never hardcoded again (the §129 re-derived stamp missed the pair — the shipped v0.30.0 facts said versionCode 31 against a correctly-built vc32 APK; the guards caught the build, the facts file misreported it). The recorded follow-up: a FORMATTED note (the clavis-rich sentinel + HTML) renders on the phone as the raw stored string until its own rich-notes round — the sentinel convention is already implemented here for documents (core richdoc.ts + RichDocEditor.tsx); wiring the note display is a contained change for a future round, recorded in DECISIONS §130 so it cannot be lost. release-v0.30.1.yml armed (this file's landing IS the trigger; the v0.30.0 copy's push trigger retired per the convention); the notes paste-ready at docs/releases/v0.30.1-release-notes.md.

## Session 2026-12-15 — §129 W6 the PC polish round's mobile half: 0.30.0/vc32 RELEASED (the lockstep twin of the desktop's v1.30.0 — the W6 pair CLOSED)

**Goal:** the desktop's five-finding PC polish audit (toasts, footers, fonts, header row, tree) — the mobile half: verify the phone clean against the same audit, stamp 0.30.0/vc32/bn32, arm the release, record the QuickSheet note finding.

**Status: DONE and RELEASED — v0.30.0/vc32 is live (Release 484168616).** The verification: typecheck ×4, vitest **549/549**, ESLint, token lint, AA 30/30, D52 — all green (originally verified at the clean tree; re-verified on the rebuilt, stamped tree on 2026-12-16: typecheck ×4, 549/549, ESLint, token lint clean, AA 30/30, check:version OK at v0.30.0/vc32); the audit's one mobile-side note recorded: the QuickSheet's in-sheet secret-note toast is the pattern the desktop popup now mirrors (dismiss-on-hide on its live-but-hidden webview — the phone's sheet-state toast can never linger), and the desktop's editors collapsed to the mobile's one-voice rule; no mobile change was needed. The stamp: 0.30.0/vc32/bn32 in the D52 five (root package.json, version.ts, app.config.ts ×3 — the fifth is the v0.30.0 tag) + build-all.sh's three guards + the APK copy name; release-v0.30.0.yml armed (its own path the trigger, the notes paste-ready at docs/releases/v0.30.0-release-notes.md); the v0.29.0 copy's push trigger retired per the convention. **The flight (2026-12-16, the third token's window — the two before it authenticated but carried Contents:read only):** main pushed c3ec91a..f71cd8d (the §129 stamp), then the release flew in three attempts — the arming run 49695679975 red on a transient Gradle Plugin Portal miss (foojay-resolver unresolvable; the same tree flew v0.29.0 green the day before), the Run-button re-fly 49697647974 red on the stamp's one missed guard (build-all.sh's aapt pin still said versionCode='31' against the correctly-built vc32 APK; fixed 85b400d, the scripts/** push re-arming the flight), then run 49699635209 ALL GREEN: the annotated tag v0.30.0 at 85b400d, **Release 484168616 live**, the APK 30,451,265 bytes sha256 1542b5be…c5f2 byte-verified three ways, releases/latest → v0.30.0. **The §129 rebuild (2026-12-16):** the sandbox recycled between turns and stripped both repos' local trees — nothing had been pushed (the PAT was dead on every attempt); this half was rebuilt by re-running the session's saved byte-safe stamp + ledger scripts against a fresh anonymous clone (every assert held), and the six gates re-flown green on the stamped tree. With a fresh token: push main (the workflow's own path arms it) → the runner flies build-all.sh + create-release.py → the annotated tag v0.30.0, Release, the byte-verified APK digest, releases/latest → v0.30.0.

**The pair CLOSED:** the desktop's v1.30.0 flew the same window (its main pushed, CI green, the annotated tag → Release 484143050 live with both artifacts byte-verified against GitHub's own digests, releases/latest → v1.30.0, the title + notes patched via the API) — the W6 lockstep pair, v1.30.0 + v0.30.0, CLOSED. The next round starts where the owner's next audit points.

# Handoff — Clavis Mobile (Build Session 50 + the lift's window — §128 W5: v0.29.0/vc31/bn31 RELEASED — the billing wall crossed at the owner's word, the runner flight flown in three free attempts, the W5 lockstep pair CLOSED)

## §128, SHIPPED (2026-12-15) — the §127 package in full: the twelve verbs wired, rich text both-platform, the desktop renders the icons — v0.29.0 RELEASED

**The W5 round is code-complete in both repos** (the REPLAY of the lost flight — the frozen designs re-flown; every gate green; the w5-replay insurance branches squashed into the single main commits 8871fc3 + 464efde and deleted at close). The mobile: the shared scan/merge home, folder rename/delete, per-entry/group export (the read-only `exportEntry`), the env/doc paste-box creates, the SharedEditSheet/SharedDeleteSheet (the split keeps isSecret/shared/pinned only — **G3: the shared original's value never rewritten**, pinned in parityW5.test.ts), Duplicate, open-in-browser, the banner's X, the Markdown/TXT import (the conflict dialog with per-file reuse/keep-both), and the RichDocEditor (B/I/U/S, lists, align, clear — sanitized to the desktop's keeplist on save, byte-compatible; plain docs keep today's editor). **parityW5.test.ts: 11 cases — vitest 549/549.** Stamps 0.29.0/vc31/bn31 (D52 ×5 + build-all.sh's guards); **release-v0.29.0.yml armed** (v0.28.0's push trigger retired). The desktop: EntryTile `icon?` + **the 12 row sites** + both editors' pickers (the drafts ride every save path), the v1.17.0 "renders nothing from it" rescind, 1.29.0 in the five places, +10 tests (324/324), its DECISIONS §72 + ledgers. **The lockstep state: BOTH twins flown — the desktop's v1.29.0 (its own repo's record) and the mobile's v0.29.0: the owner lifted the §123 wall (the repo made public, 2026-12-15) and the runner flew in three free attempts — (1) the dispatch 49554643112 exposed the lineage's oldest latent defect (`oven/setup-bun` never existed; the correct oven-sh spelling threaded through all eight copies, 0a9456b), (2) the push-run 49555603906 ran the ritual's first full green on a runner (the six gates + BUILD SUCCESSFUL in 8m 46s) but died at the tag's missing committer identity (the one-shot -c fix + report-status.py's unset-GRAFT class, 3fec152), (3) the push-run 49558372213 flew it all — the annotated tag v0.29.0 at 3fec152, Release 483338889, the APK 30,451,269 bytes sha256 f211cdf8c5a254cc79fbbc7259152677e2a47538fcb3e443775028db56292e42 byte-verified three ways, releases/latest → v0.29.0. The §123 count froze at FOURTEEN; post-lift runs fly free. The owner names the final shape (stair-step or the fresh shared series). The §127 gap list is EMPTY on both sides — the desktop's clipboard auto-clear, the audit's last open line, SHIPPED inside its own tagged v1.29.0 commit (internal/clipboard/autoclear.go + its Windows/stub builds + 9 tests, armed on every successful WriteText, in 464efde — re-verified by direct tree grep this window; the earlier 'its own round' sentence here and in the desktop's own ledgers misread the commit's contents, both now corrected). The two apps stand at FULL §127 parity.** The PAT crossed the chat again (the lift's fresh token); rotation remains the standing fix.

## §127, AUDITED (2026-12-14) — the owner's 1:1 check: the verdict is NOT YET, the design is on the table

The owner's mandate: if the apps are 1:1 in features and settings, make their version numbers the same (each new version built for both) — **only if mobile really has all the desktop's features**. The audit (both trees live, every gap re-verified by direct grep): the engines are near-twins — both dispatch surfaces enumerate **43 verbs**, differing by exactly one each way (desktop `contentMatches` vs mobile `applyTreeOrder`; the "40-action" citation undercounts, `backupNow` is the 43rd) — but **the mobile UI wires only 30 of 43**: twelve desktop features ship engine-side on mobile with no screen (the shared scan/merge home, folder rename/delete, .md/.txt multi-file import, duplicate, split-for-group, the env-paste/doc-paste group creates, copy-all-as-markdown, openUrl, the recovery banner's dismiss, per-entry/group file export), and **rich-text documents are desktop-only to edit** (mobile shows the honest "Edit it in Clavis on your computer"). The desktop owes two back: it renders no icons, and it has no clipboard auto-clear. The full matrix with both-sides evidence: **docs/06-VERSION-UNIFICATION-AUDIT.md** (DECISIONS §127 the decision record). **The proposal on the table: the stair-step** — one round = one shared trailing number, mobile 0.29.0/vc31 → 0.30.0 → 0.31.0 beside desktop 1.29.0 → 1.30.0 → 1.31.0, meeting at the round where the gap list closes (the owner names the final shape: keep the stair-step tags or land a fresh shared series). **The recommended W5 package** (the shipped-engine UI gaps in one round): the shared scan/merge home + folder rename/delete + duplicate/split/copy-markdown/openUrl/dismiss wiring → **v0.29.0/vc31 + the desktop's v1.29.0**. The audit burned zero signatures (docs-only push); the §123 count stays TWELVE. The owner's three gates stand (§2 of the opener: the billing wall, the device checklist, the PAT rotation — the eleventh crossing recorded, rotation still the fix).

## W4, SHIPPED (2026-12-14) — the mobile half of the pair CLOSED — and with it the whole §126 round

**v0.28.0 / versionCode 30 / buildNumber 30 is RELEASED.** The code (91d72cb — the owner's fourth report answered in full: the `BackupNow` manual verb in the core store, writing a `manual`-kind backup through the same `backupLocked` path with the `-manual` name shape `clavis-data-YYYYMMDD-HHMMSS-manual.json` (the same-second 1s collision bump kept, no vault write, the generation counter bumps so the memoized state serves the fresh list, read-only refuses); the retention three-split `applyRetentionLocked` — newest 10 daily + newest 20 manual = the owner's "up to 30" (`ManualKeep`, the desktop twin's model.go:21), the pre-* kinds' `PreKeepDays` rule untouched; `ListBackups`/`RestoreBackup` accept the `-manual` shape; the service's 40th action `backupNow` carrying the fresh list beside the state; the Settings Backups section — a "Back up now" row above the list (hidden on read-only), the 3 most recent shown, "Show all backups (N)" / "Show recent only" disclosure, the "Backup made." toast; five new keys en+fa (G5: fa walked — «همین حالا پشتیبان بگیر», «پشتیبان ساخته شد.», «نمایش همهٔ پشتیبان‌ها (N)», «فقط نمایش تازه‌ها»); the vault format / schemaVersion / every snapshot rule untouched — G3, the round-trip suites the proof), the gates re-run at the flying tree (typecheck ×4, vitest **501/501** — 483 + 18 new W4 tests: the store suite `backups-w4.test.ts` mirroring the twin's `backups_w4_test.go` + `backupnow_test.go`, the app suite `backupsW4.test.ts` pinning the dispatch seam + the wiring + the G5 en/fa key parity — ESLint, token lint, AA 30/30, D52 ×5 at 0.28.0/30/30), the release-workflow set (release-v0.28.0.yml armed per the §125 conductor; the v0.27.0 copy's push trigger retired per convention; **the W2-era release-v0.26.0.yml defect retired the same way** — its orphaned paths list under `workflow_dispatch:` made GitHub's default push fallback fire it on EVERY push to main, burning four §123 signatures; the retirement (a `workflow_dispatch:`-only `on:` block) is the fix: zero triggers now and forever, the copy stays re-flyable from the Run button), and the release half (create-release.py from the flight tree: the D52 guard green with --require-tag, **Release 481870692 live** with `app-release.apk` as asset 880361035, the APK 30,382,637 bytes, sha256 d1fa162ce58fac18c47ce014b5e6f867b08a099d34ae46879e196bcfbe97dd14, the server-served digest byte-identical — GitHub's own asset digest answers the same sha256 — releases/latest → v0.28.0, the annotated tag v0.28.0 at 91d72cb). The runner's billing wall stands (the arming push's run 49315083720: ZERO steps in 3 s, the TWELFTH §123 signature — owner-liftable in Settings → Billing and plans; release-v0.28.0.yml stays armed and re-flyable; its deploy step is idempotent, a re-flight is a no-op after a success). The owner's copy: `download/Clavis-v0.28.0.apk`. The desktop twin SHIPPED as v1.28.0 (Release 481023559, main 7a46ba2, both artifacts byte-verified — read-only) — **the W4 pair is CLOSED; both twins fly; and with it the §71/§126 four-round lockstep plan is CLOSED in full: W1 (v0.25.0/v1.25.0), W2 (v0.26.0/v1.26.0), W3 (v0.27.0/v1.27.0), W4 (v0.28.0/v1.28.0) — eight halves, all flown, all verified live.**

## The owner's device checklist (rides the v0.28.0 Release notes)

Install v0.28.0 over v0.27.0 (same signing key — no uninstall, data stays) and open Settings → Backups; **tap "Back up now"** — "Backup made." appears and the list grows by one, its name ending in `-manual`; **tap it twice quickly** — two land, one second apart in their names; with more than 3 backups the list shows only the **3 most recent** — tap **Show all backups (N)** to expand the full set inline, **Show recent only** to fold it back; **Restore one row** — any kind, `-manual` included — one tap, the toast confirms, the vault rolls back as before; toggle زبان to فارسی and check the five new sentences («همین حالا پشتیبان بگیر», «پشتیبان ساخته شد.», «نمایش همهٔ پشتیبان‌ها (N)», «فقط نمایش تازه‌ها»). Nothing about the data changes — no migration, no format change (the untouched round-trip suites are the proof).

## The §71/§126 round is CLOSED — the queue's head is now the §127 W5 decision

The four lockstep pairs all shipped and verified live: the desktop's v1.25.0–v1.28.0 (its DECISIONS §71, four sessions) + the mobile's v0.25.0–v0.28.0 (this repo's §126, four sessions) — the owner's four reports (the placeholder bug, the drag roughness, the search gap, the backups) all answered, both apps, both languages. **The §127 audit (above) is now the queue's head: the owner names the W5 round** — the recommended package (the stair-step's first step: the shared scan/merge home + folder rename/delete + the small wiring → 0.29.0/vc31 + 1.29.0), or a different mix, or a fresh ask. The rest of the standing candidates remain: the zip import/export successors (D58 — folds into the exchange round), the block-screenshots toggle (§6.4, Android FLAG_SECURE), plus the §121 tail's documented v2 candidates (open-any-folder-as-vault, vault-to-vault entry copy) — each opens with the same discipline (the ledgers first, the spec grafted, the six gates, the §78 ritual, D52's five places, §7's PAT discipline). The desktop's own two gaps (icon render, clipboard auto-clear) fly in the desktop repo's own sessions. The runner's billing wall remains the owner's lift (Settings → Billing and plans); release-v0.28.0.yml stays armed and re-flyable from the Run button after.

## The flight (the honest record — BUILD_LOG Session 48's entry)

Path A, the honest first try: the arming push of release-v0.28.0.yml fired run 49315083720 — completed-failure at ZERO steps in 3 s, the TWELFTH identical §123 signature (the wall's shape unchanged since the first). One dispatch only, per the repo's rule; no further attempts. Path B, from zero (the recycle had eaten every box-side asset — the JDK, the SDK, ~/.gradle, the prior flights' recipes; the repo's own durable scripts + the ledgers' descriptions rebuilt it all): the Temurin 21 user-space JDK (javac verified — the [JAVA_COMPILER] trap cleared), the SDK (platform-37.0 + build-tools 37.0.0 + NDK 27.1 + cmake 3.22.1, every install verified at the file level), the aliyun mirror script in the GLOBAL ~/.gradle/init.d (add-time `configureEach` rewrites — the S46 four-leg shape), the kotlin in-process + -Xmx1152m + parallel=false + workers-1 guards GLOBAL before any compile (the round-20/S42 lessons). Round 1 died at 4m20s — the init script was never passed (the -I miss; the ledger records it honestly). Round 2: **BUILD SUCCESSFUL in 21m52s (1312 s)** — zero 429s, the disk war rode along (df hit 99% mid-flight; the dd probe stayed the only honest meter; the bun cache freed live, the NDK freed at the strip window as S46 prescribes — 2.0G under R8's feet), the copy-out fired the moment the APK existed and re-verified against the FINAL bytes after apksigner. The aapt guards: package app.clavis.mobile / versionCode 30 / 0.28.0 / minSdk 33 / arm64-v8a / INTERNET absent (D9); apksigner V2 cert 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359 (the §73 lineage — installs over every prior release).

## W3, SHIPPED (2026-12-13) — the mobile half of the pair CLOSED

**v0.27.0 / versionCode 29 / buildNumber 29 is RELEASED.** The code (a6ad2cf — the five-point engine: content-relative hit-testing, the drag preview, memoized TreeRowItem rows, the 250 ms arm, smooth autoscroll at ~20 dp/60 ms; the §122/tri-zone drop semantics preserved; no new strings), the gates re-run at the flying tree (typecheck ×4, vitest 483/483, ESLint, token lint, AA 30/30, D52 ×5 at 0.27.0/29/29), the ledgers (this commit), the box-local flight (from ZERO — the recycle had eaten every box-side asset including the clone and the on-disk handoff; two rounds: round 20's OOM find — the included builds spawn orphaned KotlinCompileDaemons unless the kotlin guards ride the GLOBAL ~/.gradle/gradle.properties; round 21 converged in 16m26s with the NDK freed at the strip window and the dd probe as the only honest space-meter — df lies on this box), and the release half (create-release.py: the D52 guard green with --require-tag, **Release 480719932 live** with `app-release.apk` as asset 875980226, the APK 30,380,045 bytes, sha256 b6713d3cd1bd815246a1b8d85cebfb419dda12c6843f08a822f9e9fad5e94281, the server-served digest byte-identical, releases/latest → v0.27.0). The runner's billing wall stands (run 49146800174: ZERO steps in 4 s, the ninth §123 signature — owner-liftable in Settings → Billing and plans; release-v0.27.0.yml stays armed and re-flyable; its deploy step is idempotent, a re-flight is a no-op after a success). The owner's copy: `download/Clavis-v0.27.0.apk`. The desktop twin SHIPPED as v1.27.0 (Release 480045555, main e1a1ad2 — the four-ledger record, read-only) — **the W3 pair is CLOSED; both twins fly.**

## The owner's device checklist (rides the v0.27.0 Release notes)

Install v0.27.0 over v0.26.0 (same signing key — no uninstall, data stays); **press-and-hold a folder's grip** (~a quarter second — it arms faster now), drag it onto another folder and release — the "Into" pill docks into the folder as you hover, and the move lands; **drag an entry to the edge of a long list** — the list scrolls smoothly under your finger (no hops) and the rows stay accurate: drop mid-scroll and the landing is where the pill said; **drag between two rows** — the insertion line under your finger highlights and the drop reorders exactly there; **rest the drag on a closed folder** for about half a second — it expands and you can drop inside; toggle زبان to فارسی and repeat the two or three moves — the pills («پیش از …», «پس از …», «درون …») and toasts read clean. Nothing about the data changes — no migration, no format change (the untouched 483-test suite is the proof).

## The W4 round after W3 (historical — W4 has since SHIPPED above)

The §126 spec's W4 section was the plan of record (the BackupNow manual verb, retention cap 30, the 3-recent + Show-all UI; the desktop twin's v1.28.0 in its repo). W4 flew 2026-12-14 per the record above; the §71/§126 round is CLOSED.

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
