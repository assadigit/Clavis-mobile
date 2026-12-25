# Spec — Multiple vaults (the vault switcher), BOTH platforms — the vault round

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DRAFT — DECIDED to build, details below. The owner's ask (§121)
is the mandate; the open questions at the end go to the owner before
implementation if any answer would change the architecture (the §120
pattern: recommendations stand unless overridden).** Target release:
desktop **v1.23.0**, mobile **v0.22.0 / versionCode 24** (the lockstep
pair). Roadmap placement: **Phase 2.9** (after the bilingual 2.8 — see
"The order"). Sequencing note: the mobile's bilingual v0.21.0 is IN
FLIGHT (its HANDOFF resume point); it lands FIRST — never stop a
migration halfway to start a feature.

## Goal

One setup of Clavis, **many vaults** — a vault for credentials, one for
notes, one for reminders, whatever the owner wants — **switchable in one
tap from a dropdown**, and **each one independently back-up-able**.

## What the owner asked (verbatim, §121)

- "I want to add a new option to clavis mobile and desktop, which is
  being able to have different Vaults. Go search Obsidian and how a user
  can have different vaults in a single setup of obsidian, they're easily
  clickable and able to swap by a drop down menu or something like that.
  For example, you can have a vault for notes, a vault for credentials,
  a vault for reminders, a vault for mobile, a vault for desktop, any of
  them are easily back-up able as well."

Three commitments fall out of those words: (1) multiple vaults inside
ONE installed app (no separate installs, no profiles); (2) switching is
a first-class, one-tap surface — not a settings trek; (3) every vault
backs up and exports on its own, exactly like today's single vault.

## The Obsidian model (what we borrow — and what we deliberately don't)

Audited against Obsidian's own help docs (the public mirror of
help.obsidian.md, checked this session):

- **A vault is a folder.** Notes, attachments and the per-vault
  `.obsidian` config folder all live inside it — "a vault is a folder on
  your file system which contains your notes, attachments, and the
  configuration folder" (Manage vaults, obsidian-help `en/Files and
  folders/Manage vaults.md`).
- **The vault LIST lives outside any vault** — in the app's own
  user-data area (`obsidian.json`), never inside the vault folder. It
  records each vault's path and last-opened time; the app reopens the
  last vault (data-storage: app-wide data sits in the OS user-data
  directory, not in the vault).
- **The vault switcher** is always reachable (the vault-profile icon in
  the sidebar / "Open another vault"), and **Manage vaults** offers
  create / open-folder-as-vault / rename / move / **remove from list**
  ("only removes it from the vault list," never the files).
- **Per-vault settings** (plugins, themes, workspace) ride inside the
  vault's `.obsidian` folder, so they travel with it; app-level state
  (the vault list itself) stays app-level.

**What Clavis borrows:** the folder-per-vault (each vault fully
self-contained: its data file + its backups + its rotation, all inside
its own folder — Clavis is ALREADY laid out this way per data folder);
the device-local registry with last-opened; the switcher's
create/rename/remove shape; "remove from list ≠ delete the data".

**What Clavis does NOT borrow in v1:** "open ANY folder on disk as a
vault" (the registry keeps a reserved `path` field so this is a purely
additive v2 — the same way Obsidian's model works, but our create flow
is one-click, no folder picker); vault templates; Obsidian Sync's
remote vaults; the workspace/layout concept. And one deliberate
difference: Clavis vaults are SEALED on mobile (each with its own key)
— Obsidian's folders are plain files.

## The inventory (what exists today — audited 2026-12-08, desktop at v1.22.0 / mobile at the B1 boundary 34e3286)

| Surface | Desktop (v1.22.0) | Mobile (v0.20.1+) |
|---|---|---|
| Data location | `%APPDATA%\Clavis` (`main.go dataDir()`) — one folder | `vault/` in the app sandbox — one folder |
| The vault file | `clavis-data.json` (plain JSON, `schemaVersion`, atomic write) | `clavis-mobile-envelope` — SEALED (persistPort wraps the same file names) |
| Backups | `backups/` INSIDE the data folder (`clavis-data-*.json` + `index.json`, retention 10 daily + 30-day pre-*) | `backups/` INSIDE `vault/` (sealed index) |
| The key | none (desktop stores per-user, unsealed) | ONE SecureStore item `clavis.envelope.key` (keyPort) seals the whole family |
| Store wiring | `store.New(dataDir(), AppVersion)` ONCE at boot (`main.go:96`) — the store is already **path-parameterized** | `session.ts` opens the one vault at boot |
| Lock | the data-folder exclusive lock (`errDataFolderInUse`) — one store per folder, survives double-launch | n/a (one process) |
| Settings | INSIDE the vault file (the `Settings` struct: shortcut, startWithWindows, solidMode, showLast4, managerBounds) | device-level prefs in SecureStore (`clavis.mobile.theme/treeSort/locale`) + the vault's own settings in the sealed file |
| Language/theme | per-device (localStorage `clavis.locale` / `html.solid`), §120 | per-device (SecureStore), §120 |

The key insight the audit gives: **both apps already keep each vault's
whole life (data + backups + rotation) inside one folder, and the
desktop's store already takes a folder path.** Multi-vault is therefore
a registry + a switch + a migration — not a storage rewrite.

## The architecture

### 1. The vaults root + one folder per vault

- **Desktop:** `%APPDATA%\Clavis` becomes the vaults ROOT. Each vault is
  `%APPDATA%\Clavis\vaults\<id>\` containing exactly today's layout:
  `clavis-data.json` + `backups/`. The root itself keeps only the
  registry (below). The exclusive lock follows the vault folder — two
  Clavis installs on one machine still can't share a vault (same rule
  as today, now per vault).
- **Mobile:** the sandbox's `vault/` becomes `vaults/<id>/` — each
  holding `clavis-mobile-envelope` + `deletions.json` + `backups/`.
- The `id` is a short random slug (the core's NewUUID shape, lowercase
  hex, never user-typed — a rename never moves files).

### 2. The registry — device-local, never synced

`vaults.json` beside the vault folders (desktop: the data root; mobile:
next to `vaults/`) — **plain JSON, NOT SecureStore** (it must survive a
key loss; it holds no secrets): `[{ id, name, createdAt, lastOpenedAt,
path?: reserved-for-v2 }]`. The ACTIVE vault pointer: desktop reads the
registry's `lastOpenedAt` at boot (the Obsidian rule — reopen the last
vault); mobile persists `clavis.mobile.vault` in SecureStore (the
theme/locale per-device rule). The registry is never exported, never
backed up, never crosses devices.

### 3. Vault names (v1: registry-only)

The name is a registry field — rename is instant (no file move), the
vault FILE format is untouched (every existing vault and backup stays
loadable everywhere, `schemaVersion` unchanged). A backup restored into
a fresh setup asks for a name at restore time (Q2 at the tail offers
stamping the name into the file later — additive, not v1).

### 4. The per-vault key (mobile)

`clavis.envelope.key` becomes **one key per vault**:
`clavis.envelope.key.<vaultId>`. Key loss, biometric invalidation and
the key-loss screen become per-vault ("Clavis can't unlock
«<vault>» on this device") — one vault's invalidated key never locks
the others. Migration renames the single existing key to the first
vault's item (write-new, verify, delete-old).

### 5. Switching — the one-tap surface

- **Desktop:** a vault row at the top of the sidebar (the Obsidian
  vault-profile position): the active vault's name + a chevron; the
  dropdown lists every vault plus **New vault…** and **Manage
  vaults…** (rename / remove from list / delete data with the
  reset-data double-confirm). Switching runs the §53 dirty-close guard,
  then the Go side closes the store (lock released), reopens on the new
  folder, and `GetState` re-seeds the UI. Tray, global shortcut,
  single-instance and window state stay app-level.
- **Mobile:** a vault chip in the Library home header + the Settings
  row (the Appearance picker pattern). Switching drops the session (the
  key zeroes — the D18 mask machine) and boots the chosen vault through
  the existing state machine (welcome / ready / key-loss as it comes).
- Both: the popup/quick search/favorites/recents/trash always and only
  reflect the ACTIVE vault.

### 6. Migration — one-time, byte-preserving

On first boot of the new version, if the OLD layout exists (desktop: a
root `clavis-data.json`; mobile: the single `vault/` family) and
`vaults/` does not: make the pre-migration backup (the store's own
convention), create `vaults/<id>`, MOVE the whole family in (data file,
deletions, backups — byte-identical, pinned by tests), register the
vault as **"Main"** (renamable), set it active. Idempotent: a second
boot with `vaults/` present never re-migrates. A vault created by the
new version is just a folder — nothing to migrate.

### 7. Backups & exports — per vault, by construction

Every existing flow (daily rotation, pre-* backups, the backup export,
markdown/text export, the import/merge/replace preview) operates on the
ACTIVE vault — the mechanics don't change because backups already live
inside each vault folder. One addition: the exported backup FILENAME
gains the vault's slug (`Clavis-backup-<date>-<vaultslug>.json`) so two
vaults' backups never collide in a Downloads folder.

### 8. What never crosses vaults

Search, the quick sheet, recents, favorites, the trash, undo, shared
credentials, categories, the vault's `Settings` — each vault is a
sealed world. Staying device-level (never in a vault): language
(§120), theme, tree sort, the vault choice itself. Core error strings
(§8.1) unchanged.

### 9. Where the code goes

- **Desktop (Go):** a new `internal/vaults` package (the registry:
  read/write/parse-defensively, migration, per-vault paths) + app.go
  verbs `listVaults / createVault / renameVault / switchVault /
  removeVault` (dispatch, like every other verb); `main.go` boots
  through the registry (migrate → resolve active → `store.New` on that
  folder). The store itself: UNCHANGED (it already takes a dir).
- **Mobile (TS):** `packages/app/src/core/vaults.ts` (the registry,
  same shape) + the session machine boots through it; keyPort gains the
  per-vault item name. The shared `packages/core` is untouched — the
  registry is device-local UI state, not vault content.
- **Strings:** every new surface string rides the §120 dictionaries
  (en + fa) from day one — the vault switcher, the create/rename
  dialogs, the migration notice. The fa-mode gates already in CI cover
  them.

### 10. Limits & honesty

No vault-count limit (it's a list). Creating a vault = naming it (no
folder picker in v1 — Q3). "Remove from list" keeps the data on disk
(the Obsidian wording); deleting data entirely uses the reset-data
double-confirm. No vault-to-vault copy/move of entries in v1 (a
documented v2 candidate alongside open-folder-as-vault). The drag
engine and the parity suites are untouched.

## The verification (the gates)

- **Migration tests (both sides):** old layout → new layout with the
  moved files byte-identical, backups intact, the registry written,
  idempotent on second boot; a pre-migration backup exists.
- **Registry tests:** defensive parse, last-opened updates, rename,
  remove-from-list-keeps-data, the reserved path field round-trips.
- **Switch tests:** the dirty guard fires before a switch; the desktop
  service reopens (state re-seeds, the lock follows); the mobile
  session drops and boots (node-pure model test).
- **Per-vault key tests (mobile):** seal/open per vault; key loss wipes
  ONLY the active vault's key item.
- **The parity suites stay green untouched** (the vault file format is
  unchanged — the strongest gate in this spec).
- **The device checklist (the honest gate, rides the Release notes):**
  create a second vault, switch back and forth, per-vault backups, and
  the real existing vault migrated on first launch.

## The order (the §118 lockstep pattern)

1. **The mobile bilingual v0.21.0 lands FIRST** — it is in flight (the
   HANDOFF resume point at 34e3286); this phase does not cut in line.
2. **Desktop v1.23.0** — the reference release (the Go registry +
   migration + verbs + the sidebar switcher + the gates).
3. **Mobile v0.22.0 / versionCode 24** — its own repo's ritual (D52
   five places, §78 build, the Release carrying the vault-round device
   checklist).

## Open questions (the tail — none blocks; each recommendation stands unless the owner overrides)

1. **Where does the switcher live?** — **A (recommended):** the
   one-tap dropdown on the home surface of BOTH apps (desktop: the
   sidebar's top row; mobile: the Library header chip) + a Manage
   vaults page — the Obsidian feel the owner described. B: Settings
   only (two taps deeper, but zero home-screen chrome). C: a dedicated
   vault-manager screen as the app's landing (the Obsidian first-run
   profile) — heavier, not needed with one or two vaults.
2. **Do vault names travel inside the vault file?** — **A
   (recommended, v1):** registry-only names — zero format change, every
   existing backup loads everywhere, rename is instant. B: also stamp
   `vaultName` into the file (additive `omitempty`, like `sortOrder`)
   so a backup restored on a fresh device remembers its name — costs a
   migration + a bump in one place.
3. **Where can a desktop vault live?** — **A (recommended, v1):**
   subfolders of the data root only — one-click create, migration is a
   move, backups stay inside. B: the full Obsidian model — any folder
   on disk can be opened as a vault (folder picker, per-vault paths in
   the registry, backups still inside each vault). The registry's
   reserved `path` field makes B a purely additive v2.
