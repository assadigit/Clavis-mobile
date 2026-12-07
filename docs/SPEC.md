# Clavis Mobile — SPEC (spec of record)

| | |
|---|---|
| **Version** | 1.0.0 |
| **Status** | **Complete** — all four authoring sessions done (see plan below) |
| **Sessions** | 1: product & UX body · 2: data & security architecture · 3: envelope, monorepo & toolchain (recovered) · 4: build, testing, roadmap & final assembly |
| **Parity baseline** | Desktop Clavis, tag `v1.16.0`, commit `194648bec8eb023ba5c6aa613f63a72cd11bc99d`, read-only at `/home/z/my-project/Clavis` and on GitHub (`assadigit/Clavis`) |
| **Recovery notice** | Sessions 1–2 were reconstructed once in Session 3 (*(rc)*) after an environment loss; the whole set (Sessions 1–3) was reconstructed a second time in Session 4 (*(rc2)*) after a **second** environment loss — grounded in the v1.16.0 sources and the citations embedded in the surviving session prompts (DECISIONS.md header). Treat content as fixed; flag contradictions if original transcripts resurface. From Session 4 on this spec set lives on GitHub (`assadigit/clavis-mobile`) and is pushed at the end of every session. |
| **Companions** | `docs/01-ANALYSIS.md` (parity baseline) · `docs/02-ARCHITECTURE.md` (system design) · `DECISIONS.md` (mobile D§1–§59; desktop D§1–§58 in the desktop repo) |

## Authoring plan — complete

| § | Section | Session | Status |
|---|---|---|---|
| 0 | Rules | 1 | ✅ |
| 1 | Product summary | 1 | ✅ |
| 2 | Platform & technology | 1 | ✅ |
| 3 | UX & performance (incl. §3.5 budgets) | 1–2 | ✅ |
| 4 | Vault & envelope (deviations 4-D1…4-D5) | 2–3 | ✅ |
| 5 | Feature parity (§5.1–§5.11; deviation tables in §5.6/§5.8/§5.10) | 1–2 | ✅ |
| 6 | Security (§6.5 T1–T8; deviations 6.7-D1…6.7-D6) | 2 | ✅ |
| 7 | Visual design | 1–2 | ✅ |
| 8 | Strings (§8.2 key table) | 3 | ✅ |
| 9 | Monorepo, ports & CI (§9.4 test naming) | 3 | ✅ |
| 10 | Build, packaging & deliverables | 4 | ✅ |
| 11 | Testing & acceptance | 4 | ✅ |
| 12 | Out of scope, roadmap & final assembly | 4 | ✅ |

**Assembly pass (Session 4, executed 2026-11-30):** numbering and cross-references
resolve; §0.9's four constraints verified in §4, §5.8, §5.10, §6 and §9; all 18 deviation
rows (5+2+3+2+6) mirrored one-to-one by §11.3; every canonical UI string in this spec is
accounted for in §8.2 (core error strings are parity constants, §8.1); all D-numbers used
in prose exist in DECISIONS.md (§1–§59); the dispatch count is stated as **39** everywhere
(D45). Full checklist result recorded in §12.4. — Plan complete.

---

## §0 Rules for the agent (read first)

Ported from the desktop's SPEC §0 with mobile amendments; where this section conflicts
with the desktop repo's AGENTS.md, that file wins for repo mechanics, this file for
product intent.

- **§0.1** The owner is a non-technical designer. Deliver a fully working app end to end
  with no manual steps. Anything the owner must do (install, unlock, move a vault) is
  written in plain words in the owner README (§10.7).
- **§0.2** Do not ask questions. Pick the safest option, log it in DECISIONS.md (one line:
  what was unclear, what you chose, why). Cheap reversible choices are decided, not asked.
- **§0.3 Deviation protocol.** Desktop parity is the default. Every deviation is called
  out inline where it happens **and** collected in that section's deviations table
  (§4, §5.6, §5.8, §5.10, §6.7). Each deviation row has: the desktop behavior, the mobile
  behavior, a one-line reason, and its decision citation. Every deviation row is mirrored
  by an acceptance row in §11.3 — no un-mirrored deviations, no un-audited tables.
- **§0.4** Never hard-code visual values: tokens only (§7), enforced by `lint:tokens`.
- **§0.5** Never log, toast, title, or screenshot a secret value. Redaction invariants:
  01-ANALYSIS §4.
- **§0.6** Keep a running `BUILD_LOG.md` (newest last) with verification results;
  performance gate results go there (§3.5).
- **§0.7** No secret values in examples, ever — placeholders (`<value>`, `…`) and masked
  strings only, in this spec and all code/docs.
- **§0.8** "Must" is mandatory. "Should" is do-unless-impossible, then logged.
- **§0.9 The four fixed constraints** (violating any of them is a spec breach, not a
  deviation):
  1. **D3** — strict `clavis-data.json` compatibility at every crossing: byte-exact
     serialization, `schemaVersion` 1, desktop↔phone round-trips with no conversion.
  2. **D6** — AES-256-GCM at rest with the OS-keystore/keychain-wrapped key (D20).
  3. **D7** — manual import/export is the only sync. No network transfer of vault data,
     ever.
  4. **D12** — the redaction envelope at the core boundary: values/documents never in
     state; three on-demand reads only.
  Verified at: §4 (1, 2), §5.8 (3), §5.10 (parity outcome of the merged core), §6 (all
  four), §9 (how CI enforces them).

## §1 Product summary

Clavis is the owner's single-credential-store: items (credentials, prompts, notes — one
shape), groups (ordered references or whole documents), categories, tags, search. The
desktop is a Windows tray app whose success metric is shortcut→copied in ~2 s and 3
keystrokes. **The mobile app is the same store in a pocket**: a lock screen, a Library
home with instant search, a Quick sheet for the fastest copies, and full editors — with
the same vault file, movable between phone and desktop by export/import.

**Mobile success metric:** a top-result copy in **≤ 3 taps** (unlock tap + search-shown
tap on the row + copy feedback), and a vault that round-trips to the desktop byte-exact.
Kill criteria: §11.5 / D57.

## §2 Platform & technology

- **Stack (fixed, D2):** Expo SDK (managed workflow, CNG — §10.3/D51) + React Native +
  TypeScript 5, React 19. The desktop Go core is ported as `packages/core` (pure TS,
  zero RN imports) — 01-ANALYSIS §5.
- **No network at runtime (D9):** zero requests from launch to quit — no analytics, no
  crash reporter, no update checks, no OTA (D50). Stores deliver updates. Proven by proxy
  capture (§11.4, D59).
- **Encryption:** AES-256-GCM via `@noble/ciphers` (D33); key wrapped by
  expo-secure-store with `requireAuthentication` (D20/D34).
- **One local native module:** `modules/clipboard-html` (D31/D41). Everything else is
  Expo SDK.
- **State:** one Zustand store; every mutation response replaces the whole redacted state
  (D40) — the desktop's snapshot model.

## §3 UX & performance

### §3.1 App shape (D5)

One stack: **Lock → Library home** (search bar, list, category drawer, bottom tabs
Library / Shared / Trash / Settings) with **Quick sheet** summonable from anywhere via
the header key button, and editors as pushed screens / bottom sheets. No tabs-in-tabs, no
drawer-in-drawer.

### §3.2 Navigation

System back = pop one level (the desktop's ←/Esc). Inside the Quick sheet, back pops the
drill-down stack; back on the root dismisses the sheet. Deep link `clavis://import`
(D51's scheme) opens Settings→Import with the picked file staged.

### §3.3 Quick sheet (the popup's heir, D10/D11)

- Summoned from the home header; opens over anything; **first frame ≤ 350 ms** (§3.5).
- Empty query = **Recent 10** (most recently used/copied items and groups), topped up to
  10 with pinned/most-used, plus pinned folders — desktop parity (`RECENT_LIMIT = 10`).
- Rows: single-line 28-pt-equivalent height, masked secrets (`maskFromLast4` — the hint
  when `showLast4` and ≥ 12 UTF-16 units, else nothing), shared chip, folder glyph.
- Keyboard-parity touch map: tap a row = copy (items) or drill (folders/groups, with a
  copy affordance on the row); chevron = drill; system back = pop; long-press = row
  actions (copy, pin, edit, delete). Group rows offer "Copy group".
- After a successful copy: row ✓ ~1.4 s, sheet auto-closes 500 ms later, success haptic
  (D11), and the secret note toast when `containsSecret`.
- Never shows full secrets in the sheet — full values appear only in editors
  (5.4-D1: the editor shows its value plaintext, owner-ratified).

### §3.4 Library home

- Instant search (no debounce, desktop parity), list of items + groups with the desktop's
  row anatomy (shared marker, instant copy, pin toggle), tags filter.
- **The tree (v0.15.0, DECISIONS §118 — the owner's Q1=A, the lockstep pair with the
  desktop's v1.18.0):** with an empty query, the list renders as the **tree** — the
  category chips are retired; folders are disclosure rows (tap toggles expand/collapse;
  the subtree count line; folder rows never open a detail), groups open to their member
  items in the group's own `itemIds` order, and an item appears under its folder AND under
  every group referencing it (reference semantics — the owner's sketch). Segment order
  per folder: subfolders (`sortOrder`, name) → groups → loose items (today's empty-query
  rank); root level: top folders → root groups → uncategorized loose entries. Expand
  state is session-only, starts fully expanded, nothing written to the vault. Any
  non-empty query keeps today's flat ranked list exactly — the query is the toggle.
  **Drag-and-drop (the owner's Q3=C):** every row (entries and folders) carries a drag
  grip; long-press to lift (PanResponder + Animated — no new dependency), the hovered
  drop target highlights, release moves through the existing verbs (item → folder/group,
  group → folder, folder → folder, any → the "move to top level" strip that renders
  while dragging) with confirm/no-op/refusal toasts (the store's exact messages);
  read-only hides the grips. A folder's long-press action card offers **"New subfolder
  here"** (`createCategory` with `parentId` — the nested-folder gap closed through the
  tree).
- Long lists virtualized (D29).

### §3.5 Performance budgets (D25; gates defined in §11.2)

| Gate | Budget | Measured from → to |
|---|---|---|
| Cold start | ≤ **800 ms** | process start (not resume) → lock screen visible |
| Unlock → interactive list | ≤ **350 ms** | unlock tap accepted → first row tappable & rendered |
| Quick sheet first frame | ≤ **350 ms** | sheet open triggered → first frame with Recent rows |

Device classes: a mid-range Android and a recent iPhone, **named by tier, not model**
(§11.2). A budget change is a spec change (§0.3 protocol applies; log a D-entry). Results
are recorded in `BUILD_LOG.md`, never silently re-budgeted.

## §4 Vault & envelope

The vault's plaintext is the desktop's file, byte for byte (D3): `VaultData` with
`schemaVersion: 1`, `appVersion`, `encryption`, `settings`, `categories`, `items`,
`groups` — serialization 2-space indent, no HTML escaping, no trailing newline;
`omitempty` discipline (`shared`, category `pinned`, `parentId`, `mode`, `document`,
group `isSecret` write no key when falsy). Full shapes, constants, and semantics:
01-ANALYSIS §1–§3 and §5.

**The v0.14.0 additive fields (Phase 2.5, desktop v1.17.0 DECISIONS §59 — the
lockstep pair):** Item gains `icon` (after `name` — this app's own §88 field, which
the desktop's v1.17.0 finally learns so it STOPS STRIPPING the phone's icons),
`fields` (after `shared`; ordered custom `name → value` pairs, `omitempty`,
duplicate names allowed — the dotenv dedupe applies at copy time, not storage time)
and `visibility` (after `fields`; `"partial"` or `"full"`, absent = today's masked
rules — the vault-stored per-item display level). All three are `omitempty`: vaults
written without them stay byte-identical through load+save, and older builds ignore
the unknown keys on load (§4.2 lenient loading) — but strip them on re-save, which
is why desktop v1.17.0 and mobile v0.14.0 ship as a lockstep pair: both apps learn
the fields before any fields-carrying vault crosses devices. `schemaVersion`
stays 1.

At rest, the plaintext never touches disk (D6/D32): the app seals it into
`vault/clavis-mobile-envelope` — `{format: "clavis-mobile-envelope", envelopeVersion: 1,
appVersion, nonce, ciphertext}` — AES-256-GCM over the byte-exact `clavis-data.json`,
fresh 96-bit nonce per seal, AAD `format|envelopeVersion|schemaVersion`. Key hierarchy,
backups, and the sandbox layout: ARCH §3 (D34/D35). Load path (tombstones → migration →
read-only → corrupt recovery) is desktop-identical (01-ANALYSIS rows 17–23) with the
desktop's exact banner strings (§8.2).

**Deviations (§0.3):**

| Row | Desktop | Mobile | Reason (one line) | Decision |
|---|---|---|---|---|
| 4-D1 | Plaintext `clavis-data.json` at rest (`encryption` hook unused) | AES-256-GCM envelope | Phones are carried, shared, lost; the desktop's unused hook finally pays off | D6, D32 |
| 4-D2 | `%APPDATA%\Clavis\clavis-data.json` + plaintext backups | app sandbox `vault/` + sealed envelope + sealed backups | D6 applied to the whole data set, not one file | D32, D35 |
| 4-D3 | Backups are plaintext JSON copies | Backups are sealed envelope snapshots (same naming, kinds, retention) | a plaintext backup would defeat D6 | D35 |
| 4-D4 | `appVersion` records the desktop version | `appVersion` records the **mobile** app version (independent lineage, correlated via release notes) | desktop gates on `schemaVersion`, never `appVersion`; any string is safe | D52 |
| 4-D5 | `clavis.lock` exclusive file lock (flock/LockFileEx) | no lock file | the OS app model is single-instance; atomic-rename + tmp-sweep crash safety remains | D4, D35 |

## §5 Features in detail

Desktop SPEC §5 is the reference for everything not restated here; the desktop's
DECISIONS D§32–D§58 (row actions, member well, editors, rich text, etc.) apply to the
equivalent mobile surfaces.

### §5.1 Search

Ported unchanged (D14): tiers exact-name → name-prefix → subsequence (rune-based) over
name/key/note/categoryName/tags; `#tag` / `@category` filters (containment, AND across
words); ranking pinned → useCount → lastUsedAt → name; folders searchable by name and
excluded by the filters; secret values never matched (they are not in the index);
empty query = Recent 10 + pinned top-up.

### §5.2 Copy & masking

Copy is a core operation that writes the clipboard through `ClipboardPort` and returns
metadata only (D12; 01-ANALYSIS §4.6): item → the value; items-group → the dotenv block
(`KEY=value` with the exact quoting/escaping rules); document group → the document
(plain text for rich docs via `DocumentPlainText`). `MarkUsed` only on clipboard success.
Masking: `valueLast4` hint per 01-ANALYSIS §4.2; non-secrets show **nothing** instead of
lying dots. Clipboard privacy + 60 s auto-clear: §6.3.

**The redaction envelope (amended v0.14.0 — desktop §59's letter, the mobile's
D12 form).** Values never cross to the app in the state snapshot — the UI receives
`""` plus the `valueLast4` hint under the rule above, and full values cross only
through the on-demand reads (`getValue` for the editor and the detail's reveal,
`getGroupDocument`, `getGroupCopyText`). Two owner-chosen amendments (§116.5) spell
the Phase 2.5 additions:
1. **Custom field values are secret-class:** the state view of an item's custom
   fields carries the field NAMES and a `fieldsCount` only, never the values; the
   editor's on-demand read (`getValue`) returns the item's value AND its fields in
   one round trip.
2. **The full-visibility exception:** an item the owner marked `visibility: "full"`
   carries its value in state — "values never cross in state, except items the owner
   marked full-visibility." Every in-app surface may render it directly; the OS
   clipboard stays governed by `isSecret` as always.

**The per-item visibility levels (v0.14.0 — desktop §59):** `masked` (absent —
today's rules: secrets show the gated masked preview, non-secrets show nothing) ·
`partial` (the masked preview with the last-4 hint, shown even for non-secrets —
the owner asked to see part of it) · `full` (the value itself). `showLast4` stays
the global master gate for every hint — off = no hints anywhere; it never gates the
full level's value (that is the exception above). The levels change only what is
SHOWN; they never change what is copied or the clipboard-privacy verdict.

**The group copy's field lines (v0.14.0):** a group COPY gains one `FIELDNAME=value`
line per member custom field, after the member's own line (the field name
uppercased through the key rules; an empty name becomes `FIELD`; the whole block —
member keys and field keys together — dedupes with `_2` suffixes). The group
`.md`/`.txt` file exports keep the plain member block — field lines ride the
interactive copy only (their importers would otherwise read field lines as
members).

### §5.3 List & rows

Mixed items+groups list, arrow-key-equivalent focus (keyboard attachments on tablets),
shared chip, instant copy, pin toggle, full-editor launch button (desktop D§55) —
all ≥ 44 dp targets (D28).

**The tree rows (v0.15.0, §118):** with an empty query the same rows render as the
tree (indented by depth — a leading inset per level, tokens only): folder disclosure
rows (chevron + name + subtree count, tap toggles), the existing entry rows under
their folder, group rows with their member item rows beneath in `itemIds` order, an
entry appearing once per referencing context. Each row carries a drag grip (a labeled
44 dp button on the row's leading edge); long-press lifts it for drag-and-drop
(§3.4's rules); read-only hides the grips. A search query renders the flat ranked
list — same rows, no indent, no grips.

### §5.4 Item editor

Inline create (from the list's Add) and full editor screen (desktop D§53 semantics:
manager-owned open state, dirty-close guard `Discard changes?`, focus on Name —
the secret value is VISIBLE in the editor field, per deviation 5.4-D1: fetched
once per editor mount via `getValue`, cleared on close/lock; rows, detail
previews, and the Quick sheet always mask). Enter saves / Ctrl+Enter newline
becomes keyboard-attachment behavior on devices with hardware keyboards; the
on-screen form has Save / Cancel / Copy / Duplicate / Delete in the anchored
action bar (desktop D§37 layout, stacked).

**Custom fields (v0.14.0 — desktop §59):** a "Custom fields" section under Note —
rows of (name input, value input, remove) with a "+ Add field" button; order is
the array order (drag-to-reorder later). The VALUES arrive through the
once-per-mount `getValue` read (secret-class in the state snapshot — names +
count only). Empty rows (no name AND no value) are dropped on save; duplicate
names are allowed.

**Value visibility (v0.14.0 — desktop §59):** a three-way control — **Masked**
(today's rules), **Partial** (the last-4 hint in rows and the Quick sheet, gated
by Settings' "Show last 4"), **Full** (the value shown in the open everywhere
in-app). The choice is vault-stored per item and syncs with the vault file; it
never changes copy behavior. The editor field stays plaintext regardless
(deviation 5.4-D1 — §96 unchanged).

**Deviations:**

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 5.4-D1 | Masked secret in the editor + eye reveal (reveal resets) | The fetched value shows plaintext in the editor field (once per mount via `getValue`, cleared on close); everything outside the editor masks | Owner decision 2026-12-02 (audit X-02): faster editing; the editor is a private full-screen surface | §96 |

### §5.5 Group editor & documents

Member well (desktop D§38), quick-add form using the atomic `createItemInGroup`, tolerant
paste box with live parse preview (desktop D§33/D§45 — the parser is
`packages/core`'s `exchange/dotenv.ts`, the one implementation), document groups
(desktop D§43) with verbatim storage, stats (`docChars`/`docLines`), Secret default on,
re-paste editor, and the rich-text editor (desktop D§57: sentinel `<!--clavis-rich-->`,
B/I/U/S, align, lists, emoji pack, sanitized canonical save, "Copy formatted" via the
module's `html` flavor, rich→plain asks `Remove formatting?`).

### §5.6 Shared items (Phase 1 scope, D8)

A shared item is a normal item with `shared: true`, editable once for every group; the
flag rides create/update/split/`createItemInGroup` and omitempty on disk. Shared chip on
rows; Shared tab lists shared items. Editing or deleting an item with ≥ 2 live group
memberships shows the desktop's three-choice modal with the exact strings:

- Edit: `Update everywhere ({n} groups)` / `Only for this group` / `Cancel`
- Delete: `Delete everywhere ({n} groups)` / `Only for this group` / `Cancel`

`Only for this group` = `splitItemForGroup` (new copy replaces the reference in that one
group only; stats reset). Delete-everywhere = soft delete + tombstone + undo token.

**Deviations:**

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 5.6-D1 | Centered modal | Bottom sheet (three buttons keep their exact strings) | thumb reach; platform convention | D13 |
| 5.6-D2 | Modal reachable in both windows | Sheet appears from group-context editors and the shared tab only | one window; same outcome (in-place split semantics) | D5, D13 |

### §5.7 Delete, undo, trash

Soft delete everywhere; toast with **Undo** (8000 ms), no are-you-sure except the §5.6
shared modals, Replace-everything imports, and the two-step inline delete confirm
(5.7-D1, owner-ratified); Trash with Restore / Delete forever / Empty trash; 30-day
purge; tombstones final (desktop D§42/D§46). **Mobile:** lock clears the undo ring
and any visible undo toast (D18).

**Deviations:**

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 5.7-D1 | No are-you-sure on delete (undo is the safety net) | Two-step inline confirm on every detail (§86's DeleteZone: Delete → Confirm delete) — undo still follows the confirmed delete | Owner decision 2026-12-02 (audit X-03): touch safety — an accidental tap has no Ctrl+Z, and the 8 s undo toast is less discoverable than a confirm | §97 |

### §5.8 Import / export (§5.8.1–§5.8.4)

**§5.8.1 What moves.** Full backup JSON (replace/merge, fragments auto-detected and
always merged), per-item/group `.md` and `.txt`, fragments, backup restore by name,
reset (keepSettings). Formats, front-matter, quoting, `SafeFilename`, and every error
string: 01-ANALYSIS §3 (actions 31–36) and the desktop SPEC §5.8. Item `.md` export
gains one `field.<name>: <value>` header line per custom field, after `secret:`, in
field order (v0.14.0 — desktop §59; values needing it are dotenv-quoted so they
round-trip); import reads them back in order with the name case preserved and
tolerates their absence (old exports keep working); field names containing `:` do not
round-trip through `.md` (the JSON backup does). Group `.md`/`.txt` exports keep the
plain member block — the field lines ride the group COPY only (§5.2).

**§5.8.2 How files move (D23).** Export → OS share sheet with the desktop's exact file
names (`clavis-backup-YYYYMMDD-HHMMSS.json`, `clavis-item|group-<safe>-YYYYMMDD-HHMM.json`,
`*.md`/`*.txt`). Import → document picker, single files, multi-select allowed; preview +
conflict resolution (`Reuse existing` / `Keep both`, apply-all) identical to desktop.

**§5.8.3 Moving a vault.** Phone→phone or phone↔desktop: export a full backup on the
source, import on the target. A desktop v1.16.0 backup **is** `clavis-data.json` — mobile
imports it directly and seals it into the envelope (mode replace). A mobile export
imports into desktop v1.16.0 unchanged (replace or merge). After any import, tombstones
are enforced in-action (desktop D§46) with the exact banner string (§8.2). The owner
walkthrough lives in the owner README (§10.7).

**§5.8.4 Plain-text warning.** Exports are plaintext by design — the share sheet shows
the desktop's warning wording before any export containing a secret.

**Deviations:**

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 5.8-D1 | Native save dialogs (`ExportSave`, `ExportAllMarkdown`) + folder picker (`PickImportFolder`) | share sheet + document picker (multi-select) | no file dialogs on mobile; the bytes are identical | D23 |
| 5.8-D2 | Folder import (≤ 200 files, ≤ 10 MB) | not in v1 — single files + multi-select; **zip import is the Phase 2 candidate** that replaces it | no folder-with-contents picker on both platforms; zip is the neutral batch carrier | D58 |
| 5.8-D3 | Self-update card in Settings→About | absent | D9/D50 — stores deliver updates; no network at runtime | D9, D50 |

### §5.9 Settings

Dark mode (follow OS + override), Show last 4, Data tools (import/export/backup
restore), Backups list, Reset ("Start from scratch", keepSettings checkbox, erase-
everything confirmation), About (version, where data lives, `clavis://` scheme note).
Desktop-only settings (shortcut capture, Start with Windows, manager bounds,
glassIntensity) are **ignored on write and preserved on round-trip** — a desktop vault's
settings block survives a phone visit byte-identically (D3; `updateSettings` tolerates
the fields, 01-ANALYSIS action 26).

### §5.10 Shared-credential scan & merge (Phase 2 UI, D8)

The engine (01-ANALYSIS rows 28–29) ships in `packages/core` from Phase 1. The Phase 2
UI is the Shared tab's home: cluster cards (`name`, `copies`, group names, `valueLast4`
hint), confirm modal, one atomic merge — with the desktop's exact refusal strings
(`select at least two identical items to merge`, `one of these items no longer exists —
scan again`, `these items no longer hold the same value — scan again`). Detection matrix:
trimmed-value equality only (`TrimSpace`); **case and quotes must match**; whitespace-only
never clusters; only live items in ≥ 2 distinct live items-mode groups; canonical =
already-shared → oldest → smallest id; the merge keeps the canonical value **byte-exact**
and re-points every group in place. Phase 1 shows the shared list without cluster cards.

**Deviations:**

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 5.10-D1 | Scan/merge home ships with the feature | Scan/merge home is **Phase 2**; Phase 1 ships shared flag, chips, tab, §5.6 modals | D8's scope split; engine lands with Phase 1 regardless | D8 |
| 5.10-D2 | Auto-runs scan on mount and after every mutation | same, Phase 2 | parity of behavior with the Phase 2 surface | D8 |

### §5.11 Empty & error states

"Welcome to Clavis" first-run (no keycap hint — mobile shows an Add affordance), calm
"Nothing selected" once entries exist, "Nothing found. Tap Add to create “{query}”.",
load-failure retry panel (`Try again`), read-only banner, recovered banner, key-loss
screen (D21 — never the recovered banner).

## §6 Security

### §6.1 The lock (D17/D18)

Every cold start opens locked. Unlock = biometric (Face ID / fingerprint,
`requireAuthentication`, D20) with device-passcode fallback. Re-lock immediately on
background — no grace. Lock clears: reveal state, editor drafts, undo ring, any value
held by an open editor. The Quick sheet closes. The app-switcher snapshot shows the mask
screen (logo, nothing else).

**Scheduling (§98):** the lock was removed from Phase 1 by owner instruction (§80) and
is SCHEDULED again by owner instruction — Roadmap Phase 8, **both platforms** (the
desktop gets its first lock in the same phase; opt-in, default off, per §79's design).
Until it lands, §80's no-lock posture governs: the app opens straight in.

### §6.2 The key (D20/D21/D34)

ARCH §3. The 32-byte envelope key is wrapped by the OS keystore/keychain; unwrap requires
a fresh auth event; unwrap failure = the **key-loss screen** (start a new vault / import
a backup), never a corruption banner — the envelope file stays on disk for later
attempts. Key rotation is not in v1 (a schema-stable re-seal flow is a Phase 2
candidate, D58).

### §6.3 The clipboard (D31/D41/D19)

All writes go through `modules/clipboard-html` (write-only; no read; no paste
observation). `sensitive` → Android: sensitivity flag (hides the Android 13+ preview,
excludes from history where honored); iOS: local-only pasteboard + expiration. **Every
copy is scheduled to clear after 60 s** (native side; D19 — JS timers die with
backgrounding). **Fail-closed**: a sensitive write that cannot set its privacy option
clears the pasteboard and reports `copied: false` (the desktop's SC-10 invariant, kept).

### §6.4 The screen

App-switcher mask (§6.1). Screenshots: iOS cannot be blocked (noted honestly); Android
`FLAG_SECURE` is the Phase 2 "block screenshots" toggle candidate (D58) — off by default
because it also blocks the owner's own screenshots of non-secret screens.

### §6.5 Trust boundaries T1–T8

| # | Boundary | Rule |
|---|---|---|
| T1 | OS sandbox | vault lives in the app sandbox; at rest it is only ever the sealed envelope (D6/D32); deleting the app deletes the vault — owner README says so |
| T2 | Keystore / keychain | the wrapped key never leaves the secure element; no auth event, no unwrap (D20) |
| T3 | Core boundary | the redaction envelope (D12; 01-ANALYSIS §4): state carries no values/documents; three on-demand reads; copy returns metadata only |
| T4 | Clipboard | write-only; sensitivity honored or the write fails closed; 60 s auto-clear (D19/D41) |
| T5 | Share / picker | the only data egress; user-initiated; plaintext by design with the warning (§5.8.4) |
| T6 | Network | none at runtime (D9); proven by proxy capture (§11.4, D59) |
| T7 | Store / update | no OTA (D50); updates only via App Store / Play |
| T8 | Screen | app-switcher mask; lock clears secrets from memory; screenshot policy honest per OS (§6.4) |

### §6.6 Export/import safety

Imports parse before anything is written; previews never write; pre-import backups
always; tombstones enforced in-action; `schemaVersion` gates (409s) exact per
01-ANALYSIS §3; reset erases backups first and aborts untouched on failure (desktop
D§47).

### §6.7 Deviations

| Row | Desktop | Mobile | Reason | Decision |
|---|---|---|---|---|
| 6.7-D1 | Plaintext at rest (owner's explicit choice, his machine) | AES-256-GCM envelope | pocket devices; D6 | D6, D32 |
| 6.7-D2 | No lock (no master password in v1) | Lock screen at cold start + on background; biometric/passcode | phones are shared/pocketed | D17, D18, D20 |
| 6.7-D3 | Win32 clipboard privacy formats (3 formats, fail-closed) | per-OS equivalents behind the module (Android sensitivity flag; iOS local-only + expiration) | the invariant (secret never unprotected; fail-closed) ports, the mechanism cannot | D31, D41 |
| 6.7-D4 | No clipboard auto-clear | 60 s auto-clear on every copy | mobile clipboards outlive apps and sync (iOS universal clipboard) | D19 |
| 6.7-D5 | Hide-to-tray; app always running | lock IS the hide: mask in switcher, clear on lock | no tray on mobile | D18 |
| 6.7-D6 | Crash reporting absent (asserted) | absent **and proven** by proxy capture | D9 deserves evidence, not assertion | D9, D59 |

## §7 Visual design

Tokens reused verbatim from desktop (desktop D§35 Bitwarden palette; D27): brand
`#175DDC`, canvas `--backdrop-base #F3F6F9`, white surfaces, `--gray-200 #D5DDE8`
borders, dark theme tokens, `--font-mono` (JetBrains Mono) for all values/keys/prompts,
`--radius-panel 12` / `--radius-row 8`, spacing 8-pt rhythm. No literal colors/sizes
outside the token file — `lint:tokens` (D26) enforces, `check:contrast` (D26) holds WCAG
AA on the same 15 pairs × 2 themes. Dark mode follows the OS with an in-app override.
`dir="auto"` on every value preview (RTL). Focus rings, `prefers-reduced-motion`
respected. Touch targets ≥ 44 dp (D28). The desktop's glass/solid *window* modes do not
port (§12.2).

## §8 Strings

### §8.1 Policy

Every user-facing string lives in `packages/strings` and is enforced by the ESLint rule
`clavis/no-literal-strings` (D47). **Core error strings are not UI strings**: they are
parity constants in `packages/core` (ported verbatim per 01-ANALYSIS §3, pinned by
`service.test.ts`) — they are never reworded, never localized, never wrapped. The table
below is the complete key set: every canonical string quoted anywhere in this spec
appears here. `Provenance`: **verbatim** (desktop byte-identical), **adapted** (touch
wording, same voice), **new** (mobile-only surface).

### §8.2 Key table

| Key | Value | Provenance |
|---|---|---|
| `welcome.title` | `Welcome to Clavis` | verbatim |
| `welcome.emptyHint` | `Nothing here yet. Tap Add to add your first item.` | adapted (desktop: `Press Ctrl+N…`) |
| `nothing.selected` | `Nothing selected` | verbatim |
| `nothing.selected.body` | `Pick an entry from the list to see it here.` | verbatim |
| `search.placeholder` | `Search Clavis…` | verbatim |
| `search.ariaLabel` | `Search Clavis` | verbatim |
| `search.noResults` | `Nothing found. Tap Add to create “{query}”.` | adapted (desktop: `Press Enter…`) |
| `copy.copied` | `Copied.` | verbatim |
| `copy.copiedLines` | `Copied {n} lines.` / `Copied 1 line.` | verbatim (pluralize) |
| `copy.copiedEntry` | `Copied {name}.` | verbatim |
| `copy.copiedEntryLines` | `Copied {name} ({n} lines).` | verbatim |
| `copy.failed` | `Could not copy that value. Try again.` | verbatim |
| `copy.copiedSecretNote` | `Copied — kept out of clipboard history.` | verbatim |
| `copy.label` | `Copied` | verbatim (in-row glyph) |
| `copy.labelLines` | `Copied ({n} lines)` | verbatim |
| `copy.formatted` | `Formatted copy ready — paste keeps the styling.` | verbatim |
| `copy.formattedFallback` | (manual-copy fallback hint, desktop `copyFormattedFallback`) | verbatim |
| `export.saved` | `Saved: {path}` | verbatim |
| `export.failed` | `The export was not saved.` | verbatim |
| `export.plaintextWarning` | (the desktop §5.8 plaintext warning sentence, shown pre-share) | verbatim |
| `doc.stats` | `{chars} chars · {lines} lines` | verbatim pattern |
| `doc.created` | `Group “{name}” added with the whole document.` | verbatim |
| `doc.saved` | `Document updated — “{name}”.` | verbatim |
| `doc.emptyWarning` | `The document is empty — paste the whole file first.` | verbatim |
| `doc.richHint` | (rich-mode hint, desktop `docRichHint`) | verbatim |
| `doc.stripTitle` | `Remove formatting?` | verbatim |
| `doc.stripBody` | (desktop `docStripBody(name)`) | verbatim |
| `doc.stripKeep` | `Keep rich text` | verbatim |
| `doc.stripConfirm` | `Remove formatting` | verbatim |
| `manualCopy.title` | `Copy manually` | verbatim |
| `manualCopy.hint` | (desktop `manualCopyHint`) | verbatim |
| `item.addedToGroup` | `Added “{name}” to this group.` | verbatim |
| `group.copyAllMarkdown` | `Copy all as markdown` | verbatim |
| `trash.restored` | `Restored “{name}”.` | verbatim |
| `trash.purged` | `Deleted “{name}” forever.` | verbatim |
| `trash.emptied` | `Trash emptied.` | verbatim |
| `undo.toast` | `Deleted “{name}”.` + action `Undo` | verbatim |
| `shared.edit.everywhere` | `Update everywhere ({n} groups)` | verbatim |
| `shared.edit.onlyThisGroup` | `Only for this group` | verbatim |
| `shared.delete.everywhere` | `Delete everywhere ({n} groups)` | verbatim |
| `shared.tab` | `Shared` | verbatim |
| `editor.dirtyCloseTitle` | `Discard changes?` | verbatim |
| `editor.save` / `editor.cancel` | `Save` / `Cancel` | verbatim |
| `load.failed` | `Clavis could not load your data` | verbatim |
| `load.failedShort` | `Couldn’t load your Clavis data` | verbatim (curly apostrophe) |
| `load.retry` | `Try again` | verbatim |
| `lock.title` | `Clavis is locked` | new |
| `lock.unlock` | `Unlock` | new |
| `keyloss.title` | `Clavis can’t unlock this vault on this device` | new |
| `keyloss.body` | `The key was invalidated (for example by re-enrolling biometrics). The encrypted vault is still on this device, but it can only be opened with a backup you exported earlier.` | new |
| `keyloss.newVault` | `Start a new vault` | new |
| `keyloss.import` | `Import a backup` | new |
| `settings.darkMode` / `settings.showLast4` | (desktop Settings labels, dark + last-4) | verbatim |
| `settings.dataTools` / `settings.backups` / `settings.about` | (desktop section labels) | verbatim |
| `settings.reset.title` | `Start from scratch` | verbatim (desktop D§47) |
| `settings.reset.confirm` | (desktop erase-everything confirmation sentence) | verbatim |
| `import.reuse` / `import.keepBoth` | `Reuse existing` / `Keep both` | verbatim |
| `banner.readOnly` | (the store's `readOnlyReason` string, passed through) | core constant |
| `import.conflictReasons` | (conflict list labels) | verbatim |
| `errors.generic` | (per-action `error` strings — never rewritten, passed through) | core constants |

*(Core error strings, banners, and refusal sentences — e.g. `This data was created by a
newer version of Clavis. Please update the app.`, the tombstone and recovery banners, the
merge refusals — are the parity constants of 01-ANALYSIS §3; they surface verbatim from
the core and are deliberately absent from this table.)*

## §9 Monorepo, ports & CI

### §9.1 Layout (D37)

```
clavis-mobile/
├── app.config.ts            # Expo config (CNG source, §10.2)
├── eas.json                 # build profiles (§10.1)
├── package.json             # Bun workspaces root
├── tsconfig.base.json       # strict, extended by every workspace (D39)
├── packages/
│   ├── core/                # the ported desktop core (pure TS) + parity tests
│   ├── app/                 # Expo app (the shell)
│   ├── strings/             # every UI string (§8.2)
│   └── tokens/              # design tokens + check-tokens/check-contrast (D26)
├── modules/
│   └── clipboard-html/      # the ONE local native module (D31/D41)
├── tools/                   # eslint rule, gen-assets, check-version (D47/D52/D54)
├── assets/                  # generated icons/splash (D54)
└── docs/                    # this spec set + store listings + owner README
```

### §9.2 The app↔core seam

`packages/app` talks to `packages/core` through exactly two functions —
`getState()` and `dispatch(action, payloadJSON)` — plus the ports (ARCH §4) it injects.
This is the desktop's `GetState`/`Dispatch` seam with the Wails transport replaced by a
function call. Nothing else crosses.

### §9.3 CI gates (D42)

Every push/PR must pass: `typecheck` (tsc --noEmit, all workspaces) · `test:core` (the
parity suite, §9.4 + `envelope.test.ts`) · `lint` (ESLint incl. `clavis/no-literal-strings`,
D47) · `lint:tokens` (D26) · `check:contrast` (D26). Release builds add
`tools/check-version.mjs` (D52, the five-place guard).

### §9.4 Parity test naming (D43)

One-to-one with the Go files; Go test names are kept **verbatim** (snake_case) as Vitest
case names:

| Go source (v1.16.0) | Vitest mirror (packages/core) |
|---|---|
| `internal/store/store_test.go` | `src/store/store.test.ts` |
| `internal/store/fragment_test.go` | `src/store/fragment.test.ts` |
| `internal/store/shared_test.go` | `src/store/shared.test.ts` |
| `internal/store/richdoc_test.go` | `src/store/richdoc.test.ts` |
| `internal/exchange/exchange_test.go` | `src/exchange/exchange.test.ts` |
| `internal/search/search_test.go` | `src/search/search.test.ts` |
| `internal/service/service_test.go` | `src/service/service.test.ts` |
| (Session-3 addition) | `src/envelope/envelope.test.ts` |

Fixtures: `tests/fixtures/desktop-v1.16.0-export.json` (D46) drives the desktop↔phone
round-trip pins. The full pin matrix per file is §11.1 of this spec.

---

## §10 Build, packaging & deliverables

EAS is the fixed build channel (D49). Everything in this section is concrete: the exact
profile fields, the exact config, the exact deliverables.

### §10.1 `eas.json` (committed at the repo root)

```json
{
  "cli": { "version": ">= 13.0.0", "appVersionSource": "local" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development",
      "android": { "buildType": "apk" },
      "ios": { "buildConfiguration": "Debug" },
      "env": { "CLAVIS_ENV": "development" }
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "android": { "buildType": "apk" },
      "env": { "CLAVIS_ENV": "preview" }
    },
    "production": {
      "distribution": "store",
      "channel": "production",
      "autoIncrement": false,
      "env": { "CLAVIS_ENV": "production" }
    }
  },
  "submit": { "production": {} }
}
```

- **development** — the dev client (Expo Dev Client) that carries `modules/clipboard-html`
  via autolinking; APK + Debug IPA installable straight on devices from the build QR/link.
- **preview** — release-mode internal builds for the owner's devices before stores open.
- **production** — store tracks only. `autoIncrement: false` **deliberately**: version
  bumps are repo-owned by the five-place guard (§10.5, D52), mirroring the desktop's
  release guard — alternative (EAS remote `autoIncrement` with `appVersionSource:
  "remote"`) noted and rejected: it moves the version out of the repo the guard protects.
- `CLAVIS_ENV` is the only environment variable; the app reads it to label
  Settings→About (`development` / `preview` builds carry a visible build badge — the
  desktop `-tags production` honesty pattern).

### §10.2 Expo config (`app.config.ts`)

```ts
export default {
  name: "Clavis",
  slug: "clavis-mobile",
  scheme: "clavis",                    // clavis:// deep link (import flow, §3.2)
  version: "1.0.0",                    // guarded, §10.5
  orientation: "portrait",
  userInterfaceStyle: "automatic",     // dark mode follows OS (D27)
  newArchEnabled: true,
  ios: {
    bundleIdentifier: "app.clavis.mobile",
    buildNumber: "1",                  // guarded, §10.5
    infoPlist: {
      NSFaceIDUsageDescription: "Clavis uses Face ID to unlock your vault."
    }
  },
  android: {
    package: "app.clavis.mobile",
    versionCode: 1,                    // guarded, §10.5
    permissions: ["android.permission.USE_BIOMETRIC"],
    allowBackup: false                 // no adb backup of the sandbox — secrets app rule
  },
  plugins: ["expo-secure-store", "expo-local-authentication",
            "expo-document-picker",
            ["expo-build-properties", { "android": { "usesCleartextTraffic": false } }]]
}
```

**Permissions — the clipboard statement (say it plainly):** writing to the clipboard
needs **no permission on either platform**. Android: apps write their own pasteboard
content freely; `READ_CLIPBOARD` (reading *others'*) is never requested. iOS:
`UIPasteboard` writes need no entitlement; the iOS 16 paste notification concerns reads.
The only permission the app requests is `USE_BIOMETRIC` (and Face ID via the usage
string above).

**The strongest form of D9 (Android):** production Android builds ship **without the
`INTERNET` permission** — `expo-build-properties` replaces the default permission list
with `["android.permission.USE_BIOMETRIC"]` only (dev/preview profiles keep INTERNET for
the dev client tooling). The production APK is then *incapable* of network requests, not
merely uninterested. iOS has no OS-level way to revoke network from an app, so the proxy
capture (§11.4, D59) is the proof there.

### §10.3 CNG & autolinking policy (D51)

- **No `ios/` or `android/` directories are committed** (both gitignored). `app.config.ts`
  + config plugins are the single source of native truth; `expo prebuild` regenerates the
  native projects inside EAS Build. Hand-edits to native projects are forbidden — they
  are silently regenerated away.
- Local dev loop: `bun expo prebuild --clean` (gitignored output) then
  `bun expo run:ios` / `run:android` — this is how the dev client gets
  `modules/clipboard-html` locally.
- **Module autolinking:** `modules/clipboard-html` is a workspace package; expo-modules'
  autolinking scans `modules/` during prebuild and wires the Podfile / Gradle entries
  automatically. No manual native registration, ever (that would violate CNG).

### §10.4 Icons & splash (D54)

Generated, not hand-drawn: `tools/gen-assets.mjs` renders from the desktop's key-glyph
SVG (`build/appicon.svg`, brand `#175DDC` = `--color-primary`) the full iOS icon set
(1024 + all required sizes) and Android adaptive icons (foreground glyph + background
`#175DDC`), and the splash: canvas `--backdrop-base` `#F3F6F9`, centered key glyph, **no
text**. Outputs are committed under `assets/` as generated artifacts (regenerable, never
edited). Dark splash variant uses `#121A27` (`--solid-surface`-family backdrop).

### §10.5 Versioning (D52)

- **Lineage:** the mobile `1.x` series is independent of the desktop's `1.16.x`; they are
  correlated by release notes ("mobile 1.1.0 ≈ desktop 1.16.x vault semantics"), never by
  a shared counter. `schemaVersion` — the thing compatibility actually depends on — stays
  `1` (D3).
- **The vault's `appVersion` records the mobile app version** verbatim (e.g. `1.0.0`);
  the desktop gates on `schemaVersion`, never `appVersion`, so this is safe by
  construction (4-D4).
- **Bump ritual — five places, one guard** (the desktop's ritual, adapted):
  1. `version` in `app.config.ts`
  2. `android.versionCode` / `ios.buildNumber` in `app.config.ts` (one bump per release;
     `versionCode` starts at 1, +1 every release, **never reset**; `buildNumber` mirrors it)
  3. `version` in root `package.json`
  4. `APP_VERSION` in `packages/core/src/version.ts` (the constant the store stamps into
     the vault — the desktop's `types.ts` mirror)
  5. the `vX.Y.Z` git tag
  `tools/check-version.mjs` greps all of them and refuses to build on mismatch — the
  mobile `release.yml` guard, copied from the desktop's release workflow.
- **What a format-compat break would mean:** raising `schemaVersion` to 2 would be a
  **major** version event (2.0.0): an import-only migration (old files read once and
  re-sealed after an explicit user action), and — critically — desktop v1.16.0 would open
  the new vault **read-only** (its newer-schema rule), so a schemaVersion 2 vault must
  never leave the phone until a desktop release understands it. This is why D3 pins
  `schemaVersion` at 1 and §12.3 lists format changes as a permanent non-goal.

### §10.6 The OTA question — decided: no OTA in v1 (D50)

`expo-updates` is **not installed**; `eas.json` defines no update channels; the app
updates only through the App Store / Play Store. Reason: D7/D9 — OTA is a runtime network
feature that bypasses store review and reintroduces exactly the surface the spec refuses.
Alternative noted in one line: EAS Update restricted to non-core JS would still be a
network path in a secrets app — rejected; revisit only with a new decision.

### §10.7 Store metadata & the owner README

**`docs/store-listings.md` (D55)** — the listings are a deliverable, not an afterthought:

- Name `Clavis`; subtitle `Your keys, one tap away.` (the desktop's
  `Clavis — your keys, one shortcut away.`, re-worded for touch); plain-word descriptions
  (short + long) emphasizing: local-only, encrypted at rest, no accounts, no cloud,
  manual export/import.
- **Privacy labels, both stores, truthful because of D9:** App Store — "Data Not
  Collected", no tracking; Play Data safety — no data collected, no data shared. There is
  no code that could collect (and the Android production build has no INTERNET
  permission, §10.2).
- **Screenshot matrix per device class:** two phone tiers at launch (a large iPhone set
  and a standard Android phone set), each showing: lock screen, Library with search, an
  item editor (masked value), the Quick sheet (Recent rows, masked), Settings→About. All
  screenshots use the starter vault with placeholder items — **no real values, ever**
  (§0.7). Tablet screenshots are Phase 2 (D58).

**`docs/owner-README.txt` (D56)** — the desktop's `dist/README.txt` pattern, plain
language, for a non-technical person:

1. What the app is (one paragraph, no jargon).
2. How to install: the dev-client build QR/link (scan / tap → install → trust the
   developer profile if asked) and later, the store listing.
3. How to unlock (Face ID / fingerprint / passcode).
4. **How to move a vault** — points at SPEC §5.8.3: export a full backup on the old
   device, import it on the new one; works phone↔phone and phone↔Windows-Clavis.
5. **Where data lives:** only inside the app's own storage on the device. **Deleting the
   app deletes the vault — keep an export somewhere safe.**
6. How to report a problem without leaking values: describe the screen and what you
   tapped; send the masked screenshot; **never paste a value**, never screenshot a
   revealed one.

### §10.8 Definition of "done" for the build track

1. `eas build --profile development` (Android APK + iOS) succeeds and the build QR/link
   installs a working dev client that **carries `modules/clipboard-html`** (autolinked),
   opens to the lock screen, creates the starter vault, and copies with the 60 s clear.
2. The dev client is installed on the owner's physical device(s) and the unlock→copy path
   is verified there by the owner (the desktop's "human smoke test is the final word").
3. One **production-profile store-track build** is validated end to end: `check-version`
   green, TestFlight internal / Play internal track install, lock/unlock/copy/export
   round-trip on that build.
4. `docs/store-listings.md` and `docs/owner-README.txt` are committed and current.
5. `BUILD_LOG.md` records the §11.2 performance measurements and the §11.4 audit results.

## §11 Testing & acceptance

Four layers. Layers 1–2 are automated and CI-gated; 3–4 are checklists executed per
release and recorded in `BUILD_LOG.md`.

### §11.1 Layer 1 — the core parity suite (CI: `test:core`)

Mirrors the Go tests one-to-one (§9.4); Go test names kept verbatim. What each file pins:

- **`store.test.ts`** ← `store_test.go` (~40 cases): starter vault (3 categories, no
  entries); CRUD + group references (references, not copies; `splitItemForGroup` swaps one
  group only); delete→undo→trash lifecycle (membership position restored; 30-day purge
  final); group delete keeps items; category lifecycle + `isSecret` derivation
  (Credentials ⇒ true); **atomic-write crash safety** (leftover truncated tmp never
  corrupts; tmp files unique + swept); **backups** (one daily per day, pre-import always,
  retention 12 days ⇒ 10 dailies, restore-by-name rolls back); **migration** (v0 → 1 with
  pre-migration backup; newer schema ⇒ read-only + file bytes untouched); **corrupt
  recovery** (newest valid backup restored; fresh-starter fallback; broken file kept;
  exact banner strings); copy payloads (item; group block `KEY=value` with
  quoting/escaping; document verbatim; lineCount; secret flags); `MarkUsed` edges
  (missing/deleted/read-only silent); **full backup round-trip** (export → replace-import
  → byte-identical re-export modulo `appVersion`); files preview/apply (name/key
  conflicts, reuse/keepBoth, `Name (2)` naming); settings patch (glassIntensity clamp,
  bounds round-trip); duplicate ` (copy)`; **undo ring cap 50** (oldest evicted ⇒
  `Nothing to undo`); version bumps on every write; hierarchical categories (depth 8 cap,
  re-parent refusals verbatim, delete promotes children, cycle/dangling sanitize, depth
  lift); **deletions-stick suite** (tombstones applied at load/import, cleared by
  restore/undo/restore-own-live, kept by empty-trash/purge); tolerant paste (comments,
  bullets, `Name: value`, dedupe; empty parse ⇒ loud refusal); shared-flag byte-parity
  (`"shared": true` / key omitted); reset suite (clean slate, kills resurrection paths,
  keepSettings, read-only refusal). `TestDataFolderLockExclusive` is mirrored as
  **lock-absence assertions** (deviation 4-D5: no `clavis.lock` is ever created);
  `TestTmpFilesUniqueAndSwept` ports fully.
- **`fragment.test.ts`** ← `fragment_test.go`: group/item export lossless (ItemIDs order,
  stats, referenced categories); soft-deleted members never leak; not-found; empty-vault
  round-trip; merge newer-local-wins / older-local-wins / reimport-skips; preview
  distinguishes fragment/backup/garbage; future `fragmentVersion` refused; pre-import
  backup taken (index kind `pre-import`).
- **`shared.test.ts`** ← `shared_test.go` (the detection matrix): one value in N groups =
  one cluster; the case-flipped near-miss is a different value; quoted copies never join;
  whitespace-only never clusters; trimmed (padded) copies join; canonical = shared →
  oldest → smallest id; single-group duplicates don't qualify; standalone twins; document
  groups/trash invisible; ordering (most copies, then name); merge happy path (in-place
  re-pointing, tombstoned absorbed copies, pinned survives, persists across reopen);
  two-copies-in-one-group collapse; padded merge keeps canonical value **byte-exact**;
  stale refusals leave the vault untouched; final-against-stale-rewrite; read-only
  refusal.
- **`richdoc.test.ts`** ← `richdoc_test.go`: sentinel prefix detection (mid-document
  doesn't flip); plain documents verbatim; the 12 conversion cases (div/br/li, entities,
  inline tags dropped, emoji, unknown tags); plain→rich→plain lossless round-trip.
- **`exchange.test.ts`** ← `exchange_test.go`: quoting table (incl. `سلام دنیا` needs no
  quotes; trailing-tab/CR do); `KEY=value` formatting; **round-trips with the desktop's
  exact fixtures** — `two\nlines`, `quotes "in" value`, `back\slash`, leading/trailing
  spaces, `سلام دنیا — Farsi`, empty, newline-leading; `DedupeKeys` (`A`, `A_2`, `A_3`
  collision probing); `AutoKey` (`سلام` → `KEY`); markdown item/group round-trips with
  exact front-matter; edge cases (`not a Clavis markdown file`, missing fence, unknown
  type, BOM+CRLF, missing name, secret defaults true); txt round-trips; `SafeFilename`
  (reserved device names, `سلام` preserved); tolerant paste line parsing (19-case table).
- **`search.test.ts`** ← `search_test.go` + the desktop frontend's `search.test.ts`
  cases: tiers (exact > prefix > subsequence); `#tag`/`@category` AND filters; ranking
  (pinned → used → recent); empty-query ordering; deleted excluded; **values never
  matched**; Farsi subsequence; folders indexed by name and excluded by filters; Recent
  limit 10.
- **`service.test.ts`** ← `service_test.go` + the **39-action dispatch matrix**: invalid
  payload / unknown action envelopes; passthrough create→update→delete→undo; **redaction
  pins** (state JSON contains no value; `valueLast4` rule incl. ≥ 12 units and
  showLast4-off; documents shadowed; copy response has no `text` key; group privacy from
  any-secret-member; detect clusters carry hint-on-trimmed-value only); copy paths
  (backend write via the port; `copied:false` on write failure with `ok:true`; MarkUsed
  only on success; unknown entry ⇒ no `state`); stateMap memoization (same reference
  until version changes); `setCategoryPinned needs 'pinned'`; shared flag through all
  create paths; reset hooks; detect/merge through dispatch incl. **trimmed comparison**
  and the three merge refusals verbatim; `clearRecoveredNotice`. The matrix block walks
  **all 39 actions** from 01-ANALYSIS §3 asserting payload shapes, result shapes, and
  every error string character-for-character (curly quotes, em dashes, ellipses).
- **`envelope.test.ts`** (Session 3): seal/open round-trip (byte-exact payload back);
  **AAD tamper** (flip `format`/`envelopeVersion`/`schemaVersion` ⇒ open fails, never
  wrong-key gibberish); **nonce freshness** (100 seals, all 96-bit nonces unique);
  **key-loss path** (unwrap refuses ⇒ key-loss state, envelope file untouched, not the
  corruption banner).
- **Fixtures:** `tests/fixtures/desktop-v1.16.0-export.json` (D46 — a real desktop export,
  values masked, structure byte-real) drives the desktop↔phone round-trip pins; its exact
  bytes are asserted against by the import/export cases.

### §11.2 Layer 2 — the §3.5 performance gates

- **Device classes (tier, not model):** (a) *mid-range Android* — a ~2-year-old mid-tier
  chipset (Snapdragon 6xx class), 4 GB RAM, Android 12+, 60 Hz; (b) *recent iPhone* — any
  of the last 3 years, current iOS.
- **Tool (D53, built — §100):** timestamp instrumentation — `perf.mark()`-equivalent
  lifecycle marks at `app-entry`, `boot-visible`, `list-interactive`,
  `quick-sheet-open`, `quick-first-frame`, enabled at bundle time by `CLAVIS_PERF=1`
  (carried through Expo's `EXPO_PUBLIC_CLAVIS_PERF` inline channel; the module reads
  either), first-wins per process (cold start, not resume), surfaced as the Settings →
  Diagnostics table (§100's mobile answer to "printed as a table" — the owner has no
  logcat). Platform profilers (Instruments / Perfetto) are for diagnosis only.
  Flipper's perf monitor rejected as primary (it measures the bridge, not first-frame
  reality). Mark semantics under the §80 no-lock posture (§100): `boot-visible` = the
  first content-screen commit; the "unlock → interactive list" budget is measured as
  boot-visible → list-interactive until Phase 8's lock lands, then reverts. The
  instrument measures from `app-entry`; the native prefix (process spawn → JS entry) is
  `am start -W` TotalTime's half, recorded alongside when available — never conflated.
- **Protocol:** cold start = process start (kill the app, relaunch) — not resume; each
  gate measured 5× per device class; the run records **median and worst**, both must be
  inside budget; results appended to `BUILD_LOG.md` with build number and device tier.
- **On failure:** optimize (the budgets are design targets, not aspirations). A budget
  change is a **spec change**: §3.5 edit + a DECISIONS entry, never a silent re-budget.

### §11.3 Layer 3 — the parity checklist

One acceptance row per deviation row (§0.3 protocol — 18 rows at the Session-4
pass; 20 after the Phase-0 amendments 5.4-D1/5.7-D1, §96/§97), each phrased
verifiable:

| Row | Acceptance statement (all must be true) |
|---|---|
| 4-D1 | Inspecting the app sandbox (adb run-as / Files app) finds `vault/clavis-mobile-envelope` and **no plaintext `clavis-data.json` anywhere**; a grep for `schemaVersion` across the sandbox matches only inside sealed blobs |
| 4-D2 | The sandbox layout is exactly `vault/clavis-mobile-envelope`, `vault/deletions.json`, `vault/backups/` (+ generated tmp names during writes, gone after) |
| 4-D3 | `vault/backups/` contains sealed envelopes named `clavis-mobile-envelope-YYYYMMDD-HHMMSS` + `index.json` with desktop kinds; retention holds (10 daily, 30-day pre-*) |
| 4-D4 | After any mobile edit, re-exporting the vault shows `appVersion` = the mobile app's version; that file imports into desktop v1.16.0 without warnings |
| 4-D5 | No `clavis.lock` ever appears; concurrent write attempts serialize via atomic rename; a killed process leaves only swept tmp files |
| 5.4-D1 | The item editor shows the fetched value plaintext in its field (fetched once per mount, cleared on close); rows, detail previews, and the Quick sheet still mask (`maskFromLast4`); no reveal toggle exists in the editor |
| 5.6-D1 | The shared edit and delete sheets show the exact three strings (`Update everywhere ({n} groups)` / `Only for this group` / `Cancel`; delete variant) |
| 5.6-D2 | `Only for this group` appears only from group-context editors / the Shared tab; applying it leaves every other group's reference untouched (verified by group copy text) |
| 5.7-D1 | Delete on every detail is a two-step inline confirm (Delete → Confirm delete); no other are-you-sure exists outside §5.6's sheets, Replace-everything imports, and this row |
| 5.8-D1 | An export shared from the phone arrives with the desktop's exact file name and, for the same vault, **byte-identical content** (modulo `appVersion`) to the desktop's own export |
| 5.8-D2 | Multi-select document-picker import of `.md`/`.txt` files runs the full preview → conflict → apply flow; no zip anywhere in v1 |
| 5.8-D3 | Settings→About has no update card; no code path reaches the network (proxy proof, 6.7-D6) |
| 5.10-D1 | Phase 1: the Shared tab lists shared items (chips, no cluster cards); `detectSharedDuplicates`/`mergeSharedDuplicates` exist in core and pass their mirrored tests |
| 5.10-D2 | Phase 2: the scan auto-runs on mount and after every mutation; the merge confirm modal and refusals match the desktop strings |
| 6.7-D1 | (= 4-D1, security view) plus: `keychain`/`keystore` inspection shows only the wrapped key, never the data key |
| 6.7-D2 | Cold start opens locked; backgrounding and returning re-locks; biometric and passcode fallback both unlock |
| 6.7-D3 | On Android 13+, copying a secret shows **no clipboard preview** and the copy is excluded from clipboard history; forcing the privacy-set failure in a debug build yields `copied:false` and an empty pasteboard (fail-closed) |
| 6.7-D4 | Copy any item → wait 60 s without pasting → paste yields nothing |
| 6.7-D5 | The app-switcher snapshot always shows the mask; after re-lock+unlock, no reveal state, no editor draft, no undo toast survives |
| 6.7-D6 | A scripted session (unlock → browse → search → copy → edit shared item → import → export) through mitmproxy/Charles shows **zero requests**; the production Android APK's manifest contains no `INTERNET` permission |

**The desktop §10 acceptance checklist, adapted** (added on top of the rows above):

- [ ] The Quick sheet copies a top result in ≤ 3 taps, and everything in it works by
  touch alone (the keyboard-alone row, retargeted).
- [ ] Items, groups, categories, tags and search all work as §5 specifies.
- [ ] **Shared items:** one edit updates every group, with the correct three-button sheet.
- [ ] **Trimmed-match scan:** copies differing only by leading/trailing spaces cluster;
  quotes and letter case don't (core-pinned in Phase 1, UI in Phase 2).
- [ ] **Byte-exact merge:** the merge re-points every group at one shared credential and
  the canonical's stored value is never re-trimmed.
- [ ] Undo works for every delete; Trash restores; nothing is lost by accident.
- [ ] **Import/export round-trips desktop↔phone with a real desktop v1.16.0 export as
  fixture** (D46): desktop backup → phone (replace) → phone export → desktop import →
  fields identical; merge-mode summary (`added/updated/skipped`) correct; fragment files
  auto-detected and merged.
- [ ] Data survives an app update: install build A, add data, install build B over it —
  data intact (the desktop's upgrade rule).
- [ ] Visual design matches §7, tokens only, contrast AA in both themes.
- [ ] The deliverables of §10.8 exist (builds, store listings, owner README).
- [ ] **No secret value appears in any log, console output, or screenshot.**

### §11.4 Layer 4 — the a11y + security audit

**Accessibility (both platforms, per release):**

- **VoiceOver (iOS) and TalkBack (Android) passes over the golden paths:** unlock,
  search, copy, edit a shared item, import. Every control announces its §8.2 string;
  focus order is logical (lock → content; sheets top-to-bottom); swipe navigation reaches
  every row action; no unlabeled icon buttons.
- **44 dp targets:** every tappable element ≥ 44 dp (verified with a debug overlay that
  outlines hit slops; nothing under the minimum ships).
- **Contrast gate:** `check:contrast` green in CI on the ported 15 pairs × 2 themes;
  spot-check on-device with OS magnification (OLED rendering differs from jsdom math).
- **Focus order:** hardware-keyboard pass (tablet/attachments): Tab/Shift-Tab cycles
  sensibly, sheets trap focus, Esc-equivalent closes topmost (the desktop's esc-stack).

**Security (on-device, manual, per release; results into BUILD_LOG.md):**

1. The `sensitive` flag hides the Android 13+ clipboard preview (copy a secret → the
   toast preview shows the app label, not the value).
2. The 60 s auto-clear fires (copy → wait → paste yields nothing) on both platforms.
3. The app-switcher shows only the mask — with an editor open, a revealed value, and the
   Quick sheet active (four states checked).
4. Lock clears reveal state, editor drafts, and the undo ring (reveal a value →
   background → return → unlock: all gone).
5. Key-loss simulation (delete the keystore entry with the debug tool) produces the
   **dedicated key-loss screen**, never the corruption banner; the envelope file is still
   on disk afterwards.
6. **Crash-reporter absence / no network at runtime, proven (D59):** the scripted session
   through mitmproxy/Charles shows zero requests from launch to quit (store-delivered
   builds only; dev clients may talk to the dev server — that's tooling, not the app).

### §11.5 The acceptance checklist & kill criteria

**Acceptance (all must be true — the release gate):** every §11.3 row verified, every
§11.4 check passed, CI green on all five gates (§9.3), the §3.5 measurements recorded and
inside budget on both device tiers, and the §10.8 deliverables exist.

**Kill criteria (the desktop's two-week rule, adapted to the 3-tap metric — D57):** if
after two weeks the owner still reaches for the desktop (or the old notes app) for a copy
the phone could have made, or a top-result copy takes more than 3 taps, the app has
failed its success metric and is re-scoped before it gains features.

## §12 Out of scope & phased roadmap

### §12.1 Phase 1 / Phase 2 board

| Feature | Phase 1 | Phase 2 | Notes |
|---|---|---|---|
| Shared-item edit/delete sheets (§5.6) | ✅ | — | D8 row one |
| Shared scan/merge home (§5.10 UI) | — | candidate→committed | D8; the engine ships in core from Phase 1 |
| Zip import (folder-import successor) | — | candidate | D58; replaces 5.8-D2 |
| Zip export (folder-export successor) | — | candidate | D58 |
| "Block screenshots" toggle (Android `FLAG_SECURE`) | — | candidate | off by default (§6.4); iOS impossible — noted honestly |
| Per-locale lazy string chunks | — | candidate | strings are EN-only in v1 (§8.2 is the canonical set) |
| Full RTL mirroring | — | candidate | v1 ships `dir="auto"` on value previews |
| Tablet polish (split layouts, keyboard focus) | — | candidate | v1 is phone-first; hardware-keyboard a11y still passes (§11.4) |
| Home-screen widget | — | study candidate | needs a T8 security design (value on screen outside the lock) before it can even be scheduled |
| Quick-settings tile (copy top item) | — | study candidate | same T8 prerequisite |

### §12.2 Deferred desktop features (each with its one-line reason)

- **Self-update networking** — stores deliver updates; the desktop's updater is a
  Windows-specific exception the mobile side refuses to inherit (D9/D50).
- **Folder export** (`ExportAllMarkdown`) — phones have no "write a folder of files"
  surface; the share sheet + a future zip export cover it (D58).
- **iOS folder import** — no folder-with-contents picker matches the desktop's 200-file
  flow; zip import is the Phase 2 successor (D58).
- **The desktop's glass/solid window modes** — no translucent windows on phones; the
  dark-mode toggle is the only survivor (D27).

### §12.3 Explicit non-goals (permanent unless a new decision says otherwise)

- **Cloud sync or any automatic transfer** (D7) — manual export/import is the only sync.
- **Accounts** — nothing to log into; no server exists.
- **Autofill** — the single largest new security surface (credential-provider APIs,
  accessibility access to the keyboard stream); it refuses to be a v2 checkbox and needs
  its own spec session with a threat model.
- **Browser extension** — desktop non-goal, inherited.
- **Wearables** — no surface small enough to be honest about secrets.
- **Multi-vault** — one vault, one envelope, one key (desktop model).
- **Changing the vault format** (D3) — `schemaVersion` stays 1; §10.5 spells out what a
  break would mean and why it is not on any roadmap.

### §12.4 Final assembly pass — executed 2026-11-30 (Session 4)

Result: **PASS — spec of record complete.**

- [x] Numbering and cross-references resolve: §0.3, §0.9, §3.5, §4, §5.6, §5.8 (incl.
  §5.8.3), §5.10, §5.11, §6 (incl. §6.5 T1–T8, §6.7), §8.2, §9 (incl. §9.4), §10, §11,
  §12 all exist and point at real targets; ARCH §2–§7 and 01-ANALYSIS §1–§5 exist and are
  cited consistently.
- [x] §0.9's four constraints are restated in §0.9 and **verified** in §4 (D3/D6),
  §5.8 (D7), §5.10 (merged-core parity), §6 (all four), §9 (CI enforcement).
- [x] Every deviation table is complete and mirrored: §4 five rows, §5.6 two, §5.8 three,
  §5.10 two, §6.7 six — 18 rows, and §11.3 carries exactly 18 mirrored acceptance rows.
  *(Later amendments, each with its DECISIONS citation: §5.4-D1 and §5.7-D1 added
  2026-12-02 by the Phase-0 owner decisions §96/§97 — the mirrored count is now 20.)*
- [x] Every canonical UI string quoted in this spec appears in the §8.2 key table; core
  error strings are governed by §8.1's parity-constant policy (01-ANALYSIS §3) and are
  deliberately excluded from the key table.
- [x] Decision citations are consistent: every "D§N" used in prose exists in DECISIONS.md
  §1–§59; every "desktop D§N" is ≤ §58 and matches the desktop log at v1.16.0.
- [x] The dispatch surface count is stated as **39** everywhere (01-ANALYSIS §1 row 39 and
  §3; SPEC §9.2, §11.1; DECISIONS D45 recounts 38→39).
- [x] The authoring plan is fully ✅ and the plan is marked complete; this header block
  records version 1.0.0, status Complete, and the session index.

— End of SPEC.md —
