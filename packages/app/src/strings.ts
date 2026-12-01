/**
 * The strings seam (SPEC §8.1/§8.2, D47): every user-facing string comes from
 * `@clavis/strings` — components import from here, never from literals.
 *
 * §79 CANDIDATES — the owner's v0.1.0 device report redefined the first-run
 * UX (the landing; labels reworded by the owner on the v0.4.0 report, §82). §8.2 predates
 * all of it, so the new copy lives here under the same rule, with the
 * upstream keys named for the move: `landing.*`, `settings.title`,
 * `importFlow.*`. The two landing button labels are the owner's exact
 * words and must never be reworded. These are the only strings in this app
 * outside @clavis/strings.
 *
 * §80: the §74/§79 lock surfaces (the no-biometrics copy, the lock toggle
 * labels, the lock-screen strings) are REMOVED from Phase 1 entirely — they
 * return with the later security phase, against a working MVP.
 */

import { strings } from "@clavis/strings";

export { strings };

/** The app's display name (§8.2 has no key — a proper noun, but kept here
 *  so screens stay literal-free). */
export const appName = "Clavis";

/**
 * The first-run landing (§79 candidate; §82 rewording). Proposed §8.2 keys:
 * `landing.createNew` / `landing.importBackup` / `landing.importHint`.
 * The two button labels are the owner's exact instruction words — reworded
 * once, by the owner, on the v0.4.0 device report ("the landing should be
 * 'create a new vault' 'import from backup'"): the v0.2.0 labels ("Create
 * new Clavis" / "Import from Backup") are retired.
 */
export const landing = {
  createNew: "Create a new vault",
  importBackup: "Import from backup",
  importHint: "From a backup file exported from Clavis on your computer.",
} as const;

/**
 * The settings surfaces (§79 candidate; §80 removed the lock copy — only
 * the screen chrome remains). Proposed §8.2 keys:
 * `settings.title`.
 */
export const settingsLock = {
  title: "Settings",
  back: "Back",
} as const;

/**
 * The import flow's own failures (§79 candidate) — picking/reading problems.
 * Backup CONTENT errors are NOT here: those are the core's parity constants
 * (§8.1, D38) and surface verbatim from ImportBackupPreview.
 * Proposed §8.2 keys: `importFlow.pickerFailed` / `importFlow.readFailed`.
 */
export const importFlow = {
  pickerFailed: "Could not open the file picker. Try again.",
  readFailed: "Could not read that file. Try again.",
} as const;

/**
 * The Library home v2 (§85 candidate, Build Session 9 — the v0.7.0 device
 * report: the list, its chips and the detail screens). Proposed §8.2 keys:
 * `library.all`, `library.uncategorized`, `library.imported`,
 * `library.memberCount`, `library.kindDocument`, `library.noResultsPlain`,
 * `detail.*`.
 *
 * `noResultsPlain` is a temporary mobile variant: the canonical
 * `search.noResults` says "Tap Add to create …" and the create flow is not
 * built yet (the editor slice is next) — an honest "Nothing found." until
 * then. Same story as the §8.2 `welcome.emptyHint`'s "Tap Add" (kept as-is:
 * the landing's empty vault is the create flow's own surface, pre-§85).
 */
export const library = {
  all: "All",
  uncategorized: "Uncategorized",
  imported: (n: number) => `Imported ${n} ${n === 1 ? "entry" : "entries"}.`,
  memberCount: (n: number) => `${n} ${n === 1 ? "member" : "members"}`,
  kindDocument: "Document",
  noResultsPlain: "Nothing found.",
} as const;

/** The entry detail screens (§85 candidate). Proposed §8.2 keys: `detail.*`. */
export const detail = {
  back: "Back",
  value: "Value",
  reveal: "Reveal",
  hide: "Hide",
  copyAction: "Copy",
  copyValue: "Copy value",
  copyDocument: "Copy document",
  copyAllMarkdown: "Copy all as markdown",
  note: "Note",
  key: "Key",
  members: "Members",
  used: (n: number) => `Used ${n} ${n === 1 ? "time" : "times"}`,
  neverUsed: "Not used yet",
} as const;
