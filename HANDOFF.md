# Handoff — Clavis Mobile (Build Session 24 — the Phase 2.5 mobile slice: the 1:1 core port + the app UI, v0.14.0, 2026-12-03 night)

> **Session 24's goal (AGENTS §2.6, written before coding):** implement the
> mobile half of Phase 2.5 — custom fields + per-item visibility — from the
> desktop's tag `v1.17.0` (commit `02b1d0a`, released and verified — the
> parity reference per §116.7), releasing as **v0.14.0 / versionCode 15**
> (the lockstep pair). Milestones: M1 the core model/normalize port
> (CustomField, Item.fields/visibility, byte-identity + round-trip tests) →
> M2 the redaction envelope + getValue's grown read + dispatch wiring → M3
> copy/markdown (FieldKey, the field-bearing copy block, `field.<name>:`
> .md lines) → M4 search (field names match, values never) → M5 the app UI
> (EditorSheet's Custom fields section + the three-way visibility control,
> strings first; row/detail/Quick-sheet/group-member consumers; the guard's
> fields comparison) → M6 the six gates → M7 the version stamp (five D52
> places), docs, tag `v0.14.0`, release, push.

Read this first, then DECISIONS.md §115–§116 (the design record, then the
answers record), then the two collapsed specs (`docs/specs/custom-fields.md`,
`docs/specs/per-item-visibility.md`) and the audit under them
(`docs/audits/2026-12-03-phase-2.5-vault-models.md`), then `docs/04-ROADMAP.md`
(Phase 2.5's STATUS line + Phase 3's gate).

**Where the project stands: Phase 2 is CLOSED and released (v0.13.0 /
versionCode 14); Phase 2.5's design half is DONE and its owner questions are
ANSWERED (§116 — all five as recommended) — the implementation is OPEN.** The
sequencing (§116.7): **the desktop sessions run in the Clavis repo first under
its own AGENTS.md** (its HANDOFF carries the direction at `c77cf3b` plus the
answers-landed block this session added; its v1.17.0 learns `fields` +
`visibility` + the §88 `icon`), **then the mobile port + UI follow here**
(v0.14.0 / versionCode 15). A lockstep pair: both releases ship before any
fields-carrying vault crosses devices.

## What Session 23 did (both halves; the next sessions build FROM this)

- **Half 1 — the empty prompt, dispositioned:** the implementation-opening
  prompt arrived with its answers paste slot holding the literal
  `<PASTE ANSWERS HERE>` placeholder; per §115's lock it was treated as
  answers-not-given (stop and ask, never assume the recommendations); state
  was re-verified on fresh re-clones and the disposition recorded (commit
  `46c7c2d`).
- **Half 2 — the answers, minutes later in the same conversation:** the owner
  answered **Q1 A · Q2 A · Q3 A · Q4 A · Q5 A** (all as recommended).
  Recorded as **DECISIONS §116** with the letter-for-letter mapping (note:
  the presented Q4-A folds custom-fields Decision 4 A + Decision 5 **C** +
  visibility Decision 2 A; Q5-A folds custom-fields Decision 3 A + visibility
  Decision 3 A + the copy-semantics rider, markdown settled as one
  `field.<name>: <value>` line per field).
- **Both specs collapsed** to one option per decision (status lines →
  DECIDED; rejected options kept as one-line notes; first checklist items
  checked). **The roadmap's Phase 2.5 STATUS updated + the version numbers
  named (§116.6): desktop v1.17.0 / mobile v0.14.0+versionCode 15, and the
  later phases re-labelled +1** (Phase 3 → v0.15.0/16 … Phase 8 →
  v0.20.0/21).
- **The desktop repo's HANDOFF** gained an answers-landed block (a docs-only
  commit there, this session; nothing else changed in that repo — v1.16.0
  stands until its implementation session lands).
- Docs only — no code, no version stamps, no release anywhere; v0.13.0
  stands. The six gates stand green on Session 21's record (nothing
  code-side has moved since).

## For the next sessions (the desktop build first, then the mobile slice here)

1. **The desktop implementation session runs FIRST, in the Clavis repo under
   its own AGENTS.md** — the start prompt is below (prompt A). It reads its
   own HANDOFF (the answers-landed block), the mobile repo's §115–§116 + the
   two collapsed specs + the audit (re-clone the mobile repo with the PAT,
   read-only), writes its own spec per its AGENTS §3 if anything new surfaces,
   and builds toward its v1.17.0 (fields + visibility + the §88 `icon`).
2. **Then the mobile slice here (the 1:1 core port + the app UI)** — its
   prompt is below (prompt B). The parity reference stays the desktop's tag
   `v1.16.0` (commit `194648b`) until the desktop implementation session
   updates it; once the desktop's v1.17.0 lands, the port builds from that
   release tag (named in the desktop repo's own handoff then). The mobile
   release is the lockstep pair: v0.14.0 / versionCode 15, stamped in the
   five D52 places at release time.
3. **The v0.13.0 device report thread stays open** (items 8–9
   re-confirmations + the §3.5 numbers, median + worst of 5 — the build is
   instrumented, Settings → Diagnostics). A failed budget re-blocks Phase 3
   per §100/§110; Phase 2.5's implementation is NOT gated on it, but Phase
   3 is.
4. **The honest ledger, carried:** the §103-era notes stand (the Diagnostics
   card exists only in instrumented builds, D53; the desktop's
   shortcut/autostart settings ride the vault untouched — format parity).
   Session 23 adds nothing new reported-not-fixed (docs only — nothing was
   built, so nothing was run).
5. **PUSH AT THE END OF EVERY SESSION** (D48), after each verified milestone
   where possible. Never commit the PAT, the APK, or the android/ tree
   (gitignored CNG, D51).

### Prompt A — the desktop implementation session (runs FIRST, in the Clavis repo)

```
Read AGENTS.md in the repo root first and follow it for the whole session.
Clavis desktop — Phase 2.5 implementation, the desktop half: custom fields +
per-item visibility + learning the mobile's §88 icon field, per the collapsed
design. Read docs/HANDOFF.md first (the answers-landed block at the top), then
re-clone the Clavis-mobile repo with the PAT (github.com/assadigit/
Clavis-mobile — read-only reference; never print or commit the PAT) and read
its DECISIONS §115–§116, docs/specs/custom-fields.md and
docs/specs/per-item-visibility.md (both collapsed), and the audit
docs/audits/2026-12-03-phase-2.5-vault-models.md. The decisions: Item gains
additive omitempty `fields` ([]{name, value}) and `visibility`
("partial" | "full", absent = today's masked rules); schemaVersion stays 1;
untouched vaults stay byte-identical. v1.17.0 learns fields + visibility +
the §88 `icon` (Item + Group) in the same release — this repo stops
stripping the phone's icons. The redaction envelope: custom field VALUES are
secret-class (state carries fieldsCount + field NAMES only; the editor's
on-demand read returns the item's value + its fields); the one exception —
an item marked visibility-full carries its value in state (spell the
amendment into SPEC §0.9.4). The editor: a "Custom fields" section
(name/value/remove rows, "+ Add field") + the three-way visibility control
(masked/partial/full); showLast4 stays the master gate for hints. Search
matches field names, never values. Group dotenv copy gains FIELDNAME=value
lines (uppercase, _2 dedupe, empty name → FIELD); markdown export gains one
field.<name>: <value> header line per field (import tolerates absence); Item
Copy unchanged. Write this repo's own spec per AGENTS §3 if anything new
surfaces, then build in small verified steps (model → normalize → envelope →
editor → search → copy/markdown → tests); old vaults byte-identical, a
fields+visibility+icon vault round-trips; stamp all five version places at
release time (v1.17.0, the lockstep pair with mobile v0.14.0). Push at the
end of every session; never commit the PAT or secrets.
```

### Prompt B — the mobile slice (runs AFTER the desktop's v1.17.0 lands; this repo)

```
Read AGENTS.md in the repo root first and follow it for the whole session (the
Clavis desktop repo's AGENTS.md — it governs this project too).
Clavis Mobile — Phase 2.5, the mobile slice: the core port + the app UI. Read
HANDOFF.md first, then DECISIONS §115–§116, the collapsed specs
(docs/specs/custom-fields.md, docs/specs/per-item-visibility.md) and the
audit docs/audits/2026-12-03-phase-2.5-vault-models.md. Re-clone both repos
with the PAT (never print or commit it); the desktop reference is its
Phase-2.5 release tag (v1.17.0 unless its session updated the reference —
check the desktop repo's own handoff). Port the model/normalize/service
changes 1:1 (the parity fixtures grow fields + visibility cases), then the
app UI (EditorSheet's "Custom fields" section + the three-way control,
strings first; the row/detail/Quick-sheet/group-member consumers; the guard's
fields comparison in isDraftDirty), then the six gates; stamp v0.14.0 /
versionCode 15 in the five D52 places at release time — the lockstep pair
with the desktop's v1.17.0, both releases before any fields-carrying vault
crosses devices. Never commit the PAT, the APK, or the android/ tree.
```

## Repo state

- `main` at Session 23's docs commits: the disposition (`46c7c2d`), then this
  continued close (§116 in DECISIONS, both specs collapsed, the roadmap
  STATUS + the later-phase relabel, CHANGELOG, this HANDOFF). The tree was
  clean at `f637948` (Session 22's close) before this session; no code moved
  anywhere. The six gates stand green on Session 21's record (suite 311/311
  across 24 files) — not re-run this session (docs only). The tag `v0.13.0`
  and its Release (APK + the 14-item checklist notes) stand as Session 21
  left them.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only for a
  release build. The Android SDK stays uninstalled until the next release
  session (the Session-11 recipe in BUILD_LOG rebuilds it).
- **The sandbox's disk janitor** (~80-85%+ disk usage eats
  `node_modules`-shaped trees anywhere, mid-build or mid-idle, and truncates
  large tarballs — BUILD_LOG's Session-21 saga): keep usage below the
  trigger; free caches after builds; reinstall and resume if a tree is
  eaten — gradle's task outputs persist.
- The Clavis (desktop) repo: `main` at this session's answers-landed HANDOFF
  commit on top of `c77cf3b` (docs only; its working tree was at the v1.16.0
  codebase throughout). The parity reference stays tag `v1.16.0` (commit
  `194648b`) until the desktop implementation session updates it.
- Phase 2's §4 checkpoint runs on the v0.13.0 device report; the roadmap's
  STATUS lines record phase standing. The open inputs: the desktop
  implementation sessions (prompt A), then the mobile slice (prompt B), and
  the v0.13.0 device report (Phase 3's gate, not Phase 2.5's).
