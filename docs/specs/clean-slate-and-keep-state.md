# Spec — the clean-slate + keep-my-edit round: the phone's own v0.33.0

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DECIDED to build (the owner's 2026-12-21 message; the defaults are recorded in DECISIONS §137).** Target release: **mobile v0.33.0 / versionCode 39 / buildNumber 39**. One to two build sessions, four milestones; the release flight rides the standing D52/§129 ritual. Companion audit: `docs/audits/2026-12-21-clean-slate-keep-state.md` (read it first — every seam below is located there with file:line).

## Goal

A new vault begins truly empty; an edit survives an app switch; the phone's toggles speak the desktop's new color language; every custom field and the item's own title carry their copy button. Five of the owner's seventeen 2026-12-21 asks are the phone's — the clean slate (ask 16), the keep-my-edit app-switch behavior (ask 17), and the three mirrors of the desktop's UX Round 4 asks (12, 13, 15). The other twelve are the desktop's own round (`Clavis-desktop/docs/specs/ux-round-4.md`, its v1.34.0); no desktop change rides this round.

## What the owner asked (verbatim, the five phone items)

> "In mobile, when user creates a new vault 'the credentials prompts and notes' are automatically created. This is dead wrong. User must begin with a clean slate for a new vault."
> "A user tried to jump from Clavis app to their note app, but then that edit page of Clavis disappeared so user had to start from scratch. Make the app become able in minimized mode, so when user checks it again it's in the last state."
> "Make the blue of toggle off and on (for example for secret) light red — it's too harsh to be pure blue. Also toggles should be green because it's conventional."
> (Custom fields) "After creating each field, a copy/paste button must appear for it, so it can be copy/pasted separately."
> "Next to heading title of each item I want to see copy/paste button."

## Scope — four milestones

### M1 — the clean slate (ask 16)

- `packages/core/src/store/model.ts:346-371` — `StarterVault()` seeds **zero categories** (the `categories` array goes empty; `items`/`groups` stay empty). Every write site rides it unchanged: the first vault (`store.ts:559`), the corrupt-recovery fresh start (`:676`), `ResetAllData` (`:2604`) — so every phone create path lands empty (Welcome "Create a new vault", the switcher's "New vault…", the fresh-start paths).
- **Verified-not-changed:** `firstRun` (`libraryModel.ts:479`) still holds (no items, no groups); the Welcome landing intact; the folder picker / editor's folder field renders gracefully with ZERO folders (the empty-picker state — verify in the harness capture; the CategoryPicker's own empty affordance).
- **The parity record:** §22 pinned "starter vault identical to desktop" — this round SUPERSEDES it for new-vault content (the owner's explicit instruction); the desktop keeps its identical seeding (flagged in its round's report; cleaning it there is the owner's one-line follow-up). Recorded in DECISIONS §137.
- **Pins:** `TestStarterVault` updated — zero categories, zero items, zero groups; the backup-on-fresh-store pin updated; a create-path pin (a new vault via the switcher opens empty); the corrupt-recovery path's fresh start pinned empty.

### M2 — the keep-my-edit (ask 17)

Three parts, one behavior: leave Clavis for the note app, come back, and the edit is exactly where it was.

1. **Mask without dropping.** `App.tsx:373-400` — on `background`, the mask shows but the session and the UI tree SURVIVE: no `dropSession()`, no `TabShell` unmount — the editor target (`TabShell.tsx:154`), the open sheet, the draft (`EditorSheet.tsx:149-264`) and the active tab all stay mounted under the mask; on `active`, the mask lifts and the last state is there untouched.
2. **The grace bound (D18 kept as a bound, not removed).** After `BACKGROUND_GRACE` (default **5 minutes**, a named constant) in background, the existing `dropSession()` + mask fires — returning after a drop is today's re-boot path (the passphrase, the Welcome). The quick switch is seamless; the exposure is finite. Recorded in §137.
3. **The process-death safety net.** On `background`, the editor state persists: the `EditorTarget` + the assembled draft (the `core/editorGuard.ts` `EditorDraft` shape, value and custom fields included) + the active tab, under a dedicated `expo-secure-store` key (a new `core/uiState.ts`, the theme/locale precedent), **cleared on save/discard/explicit close**; on the next cold boot, after the vault unlocks, if the persisted draft belongs to the CURRENT vault, the editor reopens with it (a stale draft from another vault never opens). PRIVACY: the draft may contain secret values; secure-store is Keystore-encrypted at rest, device-only — the same class of device-local exposure as the vault file itself; the tradeoff and its clearing semantics are recorded in §137 with a revisit line.
- **Pins (a new AppState suite):** background→active within grace = the tree intact (no unmount — assert the TabShell/editor identity survives, not a remount); beyond grace = masked + dropped (today's behavior); cold start with a persisted draft = restored after unlock, same-vault only; save/discard clears the persisted copy. The §114 `editorGuard` suite and its EditorSheet close-path source-scans stay green; the `perf.test.ts:150-155` mask-line pin updates to the new semantics honestly.
- **The recents-preview check:** masking without dropping means the OS recents snapshot must not show vault content — verify on the harness/device (the mask renders before the snapshot in the common case); if the race proves real, the fallback is `FLAG_SECURE` via the official `expo-screen-capture` package (a new dependency — justified only with that evidence; the decision belongs to the build session, recorded either way).

### M3 — the three mirrors (asks 12, 13, 15)

1. **The toggle colors (12 — mirroring the desktop's U45).** Two new tokens in `packages/tokens/src/tokens.ts`, BOTH themes: `switchOn` (a conventional green) and `switchSecret` (a LIGHT red — the SAME values the desktop's UX Round 4 lands; one language across both clients, the icon round's precedent). `TokenSwitch.tsx:1-34` grows a `variant` prop: default checked = `switchOn`; the secret variant (checked = `switchSecret`) wires the editor's secret toggle (`EditorSheet.tsx:974-986`); the pinned toggle (`:988-1000`) and the Settings switches (`SettingsScreen.tsx:393`/`:416`/`:713`) take the green. Off-states stay `controlTrack`. The AA gate grows the non-text pairs (3:1) for both tracks + the thumb (`tools/check-contrast.mjs`) — the count moves from 30/30, recorded, never weakened.
2. **The custom-fields copy (13 — mirroring U46).** The detail card's Custom fields (`EntryDetail.tsx:751-786`): a compact copy button per field row. A field's value copies WITHOUT requiring reveal for secret items — the fetch rides the existing `fetchValueAndFields` plumbing when unrevealed, the value never displays, and the QuickSheet secret-note toast pattern announces it (the privacy-positive path); a revealed row copies its visible value. **No useCount bump** (a field copy is not an item use — recorded). The `EditorSheet`'s field rows (`:898-970`) grow the same compact affordance (the current draft value). New strings en+fa (the per-field copy labels + the copied beat + the secret-note, the fa-seam completeness walk green). Pins: the per-field copy (mocked port) on both surfaces, the no-display path for secrets, the copied feedback.
3. **The heading copy (15 — mirroring U48).** The `DetailShell` header (`EntryDetail.tsx:150-159`): a compact copy button beside the title, copying the item's NAME (a11y labels en+fa). Pin: the copy called with the name.

### M4 — the release (the phone's own bump)

- The **v0.33.0 / vc39 / bn39** stamp in the D52 five + `build-all.sh`'s guards + the APK copy name.
- `release-v0.33.0.yml` armed (the §129 convention: copy the v0.32.0 conductor, bump the tag/title/notes-file/tag-message args; **retire the v0.32.0 copy's push trigger** the same push); the notes paste-ready at `docs/releases/v0.33.0-release-notes.md` — the what's-new (led by the two behavior changes: **new vaults begin empty** and **your edit survives an app switch**), the verified-this-round block, and a minute-long device checklist including the app-switch/restore check and the clean-slate check.
- The flight: the arming push AUTO-FIRES → the ritual GREEN (the six gates on the stamped tree, the production prebuild, the APK at 0.33.0/vc39, the badging-derived facts pair) → create-release GREEN → the Release live → the APK re-downloaded and byte-verified against GitHub's own digest → `releases/latest` → v0.33.0.
- The ledger close: CHANGELOG, BUILD_LOG, DECISIONS, HANDOFF.

## Out of scope

- The twelve desktop asks (the desktop's UX Round 4 — its own repo, its v1.34.0).
- The desktop's own starter seeding (flagged to the owner in the desktop round's report; a desktop follow-up if asked).
- "(optional)" wording on the phone's editor labels (not asked; the desktop's U41 is its own surface).
- A Settings screen for the background grace period (the named constant first; a setting if the owner asks).
- Biometric unlock; the rich-notes rendering follow-up (§130's recorded line — its own round); the zip import/export successors; any change to the vault format (no migration — the envelope and its key order are untouched).

## Risks

- **The draft-in-secure-store privacy tradeoff** — recorded with clearing semantics + a revisit line; the alternative (persisting non-secret fields only) loses exactly what the owner lost.
- **The recents-snapshot race** — harness/device-verified; the FLAG_SECURE fallback adds a dependency, decided on evidence only.
- **The D22 divergence** — the desktop keeps its seeding; both ledgers record it so no future parity sweep "fixes" it back.
- **The AA gate count moves** (new non-text pairs) — recorded, never weakened.
- **The AppState suite is new territory** — nothing exists to pattern on; the §114 source-scan discipline and the identity-survival assertion (a remount is a failure, not a pass) are the guards.

## Done-criteria

1. The six gates green on the stamped tree: typecheck ×4, vitest (583 + the round's new pins — the count recorded in the session log), ESLint, token lint, AA (30 + the new toggle pairs), check:version 0.33.0/39.
2. The clean-slate pins: every create path (first vault, switcher, fresh start, reset) opens EMPTY — zero categories, zero items, zero groups; the Welcome landing intact.
3. The keep-my-edit suite: background→active within grace = the edit sheet + draft intact (no remount); beyond grace = masked + relocked; cold start = the draft restored after unlock, same-vault only; save/discard clears it.
4. The three mirrors live: the green/light-red toggles (both themes, the AA gate green), the per-field copy (detail + editor, the no-display secret path), the heading copy.
5. v0.33.0/vc39 RELEASED, the APK re-downloaded and byte-verified against GitHub's own asset digest, `releases/latest` → v0.33.0, the annotated tag riding create-release.py's own flight.
6. The ledgers closed (CHANGELOG, BUILD_LOG, DECISIONS §137+, HANDOFF).
