# Handoff — Clavis Mobile (Build Session 22 — Phase 2.5 DESIGN SESSION: custom fields + per-item visibility, 2026-12-03 late)

**Goal (AGENTS §2.6):** the Phase 2.5 design session — audit both codebases'
vault models + the D12 redaction envelope, write the specs for (a) custom
fields (the postal-code case) and (b) per-item visibility, end with the
owner's questions in A/B/C/D form. NO implementation code before the owner
answers (the roadmap's own lock).

# Handoff — Clavis Mobile (Build Session 21 — Phase 2 CLOSED: reset + guard + release v0.13.0, 2026-12-03)

Read this first, then DECISIONS.md (§110–§114 are the live context: the
report, the six requests, the tab bar, sessions 1–2's builds, this
session's close), then `docs/04-ROADMAP.md` (Phase 2.5 is next — the
design gate; no code before it).

**Where the project stands: Phase 2 is CLOSED.** The tab bar + the Trash
view (§112), the in-Settings import + the backups list + the §111 polish
pack (§113), and Start from scratch + the dirty-close guard + the two
ledger decisions (§114, this session) are all built; the v0.13.0 /
versionCode 14 instrumented APK shipped under the §78 recipe; the
GitHub Release carries the 14-item owner checklist as its notes.

## What Session 21 built (§114 — the next session builds ON this)

- `ui/ConfirmDialog.tsx` — the small centered confirm, shared by the
  reset and the editor guard (transparent Modal; scrim + system back =
  Cancel; ghost cancel + danger confirm; the §87 carrier; no scroller).
- **Start from scratch** (the desktop D§47 card, mobile-shaped):
  Settings → the danger zone between Backups and About ("Erase all
  data…" → the bullets — every item/group/folder, the deletion memory,
  ALL N automatic backups — the "Also reset app settings (Show last 4
  characters)" switch, §8.2's exact warning → the core's `resetAllData`
  with keepSettings = NOT alsoReset; read-only hides the section; the
  desktop's toast; every surface re-reads). The read-only refusal
  surfaces the core's sentence verbatim (tested).
- **The dirty-close guard** (the desktop §53 guard): every close path
  of EditorSheet (Cancel + system back) funnels through one
  requestClose — dirty asks "Discard changes?" (§8.2's
  `editor.dirtyCloseTitle`, wired at last; Keep editing / Discard
  changes), clean closes directly. The machine is node-pure
  (`core/editorGuard.ts`) and tested. It exposed and fixed the editItem
  Pinned-seed bug (the switch was seeded only for editGroup — editing a
  pinned item silently unpinned it on save).
- **The two ledger decisions, built:** the read-only action card (both
  cards hide Pin/Edit/Delete, Copy stays) + the dead §88 strings
  retired. Suite **311/311** across 24 files; six gates green;
  v0.13.0 / versionCode 14 in the five D52 places.

## For the next session (Phase 2.5 — the cross-platform design session; NO CODE before it)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §110–§114, the roadmap's Phase 2.5 section.
   Re-clone both repos with the PAT (expect sandbox resets — every
   session this phase opened on a fresh one): mobile at
   github.com/assadigit/Clavis-mobile; the desktop reference at tag
   `v1.16.0` (commit 194648b) — read-only. Verify state, never assume;
   `main` should be at Session 21's release-verified commit.
2. **Phase 2.5 is a DESIGN SESSION (AGENTS §3, the Phase-8 lock
   pattern):** custom fields + per-item visibility, BOTH platforms.
   The deliverable is a SPEC + the owner's questions in A/B/C/D form —
   schema approach (additive fields vs a version bump, and what either
   means for D3 — old readers strip unknown fields on re-save), the
   migration + old-reader sequencing (the desktop must learn any new
   field before or lockstep with the mobile), where the visibility
   preference lives (vault-stored: syncs, schema work; app-local:
   neither), the editor UI for custom fields, and the D12 redaction
   envelope's treatment of them. The desktop direction is in the
   Clavis repo's HANDOFF/DECISIONS (2026-12-03). **No implementation
   code before the owner answers.**
3. **The v0.13.0 device report is the other open thread:** the 14-item
   checklist rides the Release notes. Items 8–9 re-confirm the two
   v0.12.0 uncertainties; item 10 re-requests the §3.5 numbers (the
   build is instrumented — Settings → Diagnostics; median + worst of 5
   runs). A failed budget re-blocks Phase 3 per §100/§110. Until the
   report lands, Phase 2.5's design session can still run (it produces
   no code), but Phase 3 does not open.
4. **The honest ledger, carried:** nothing new reported-not-fixed this
   session. The pre-existing §103-era notes that remain: the
   Diagnostics card exists only in instrumented builds (by design,
   D53); the desktop's shortcut/autostart settings ride the vault
   untouched (meaningless on mobile, format parity).
5. **PUSH AT THE END OF EVERY SESSION** (D48), after each verified
   milestone where possible. Never commit the PAT, the APK, or the
   android/ tree (gitignored CNG, D51).

## Repo state

- `main` at Session 21's commits — the three build slices, the
  docs+version commit, and this BUILD_LOG release-verified block; the
  suite **311/311** (24 files), six gates green at HEAD; the tag `v0.13.0`
  at the release commit; the GitHub Release `v0.13.0` live with the
  APK (`clavis-mobile-v0.13.0.apk`) and the 14-item checklist notes.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release — §73's channel); `packages/app/android/` is prebuild CNG,
  regenerate only for a release build. The Android SDK was freed after
  the v0.13.0 release to restore the host's disk margin — the
  Session-11 recipe in BUILD_LOG rebuilds it as ever.
- **The sandbox's disk janitor** (recorded in this session's BUILD_LOG
  saga + its post-release correction): at ~80-85%+ disk usage it eats
  `node_modules`-shaped trees ANYWHERE (mid-build, mid-idle —
  my-project's own included, three trees this session) and truncates
  large tarballs in place. The v0.13.0 build survived by keeping usage
  below the trigger (freeing the SDK + caches after the APK landed).
  A release-build session on a fresh sandbox: install the SDK, host
  sacrifice FIRST (stay under ~80%), and if a tree is eaten anyway,
  reinstall and resume — every gradle round's task outputs persist.
- Phase 2's own §4 checkpoint runs on the v0.13.0 device report; the
  roadmap's STATUS lines record phase standing.
- The Clavis (desktop) repo carries the Phase-2.5 direction in its
  HANDOFF/DECISIONS (2026-12-03); its implementation sessions run
  there under the desktop AGENTS.md after the design session.
- **2026-12-03, late — a stale re-send, dispositioned:** Session 21's
  own opening prompt re-arrived ~6 h after the close; its scope was
  already complete, so nothing was rebuilt or re-released. The state
  was re-verified on a fresh re-clone and everything held: six gates
  green 311/311 at HEAD (`709cfc5`), the tag + the Release + the
  asset re-read and re-downloaded digest-exact (BUILD_LOG's appended
  block has the evidence). The SDK stays uninstalled until the next
  release session needs it; Phase 2 stays CLOSED; the open inputs are
  unchanged (the v0.13.0 device report; Phase 2.5's design session).
