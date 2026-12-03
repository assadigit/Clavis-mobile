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
  /* §88: the share row — the OS sheet plus the two explicit intents the
   * owner asked for ("share option (usual android share option) + email,
   * messaging"). */
  share: "Share",
  shareItem: "Share this item",
  shareGroup: "Share this group",
  shareEmail: "Email",
  shareMessage: "Messaging",
  note: "Note",
  key: "Key",
  members: "Members",
  used: (n: number) => `Used ${n} ${n === 1 ? "time" : "times"}`,
  neverUsed: "Not used yet",
  edit: "Edit",
  deleteAction: "Delete",
  addMember: "Add member",
  deleteConfirmTitle: (name: string) => `Delete “${name}”?`,
  /* §88: the share share-sheet title (what Android shows above the targets). */
  shareSheetTitleItem: "Share item",
  shareSheetTitleGroup: "Share group",
  shareFailed: "Could not share. Try again.",
  emailNoApp: "No email app found.",
  messageNoApp: "No messaging app found.",
} as const;

/**
 * The + New menu and the editor suite (§86 candidate, Build Session 10 —
 * the v0.8.0 device report: "there is no + button to add new items" and
 * "make option to build on top of an import, for example creating new
 * folders, new items"). Proposed §8.2 keys: `new.*`, `editor.*` (the
 * canonical `editor.save`/`editor.cancel` in @clavis/strings are reused;
 * these are the mobile surfaces' own words).
 */
export const newMenu = {
  title: "New",
  item: "New item",
  group: "New group",
  folder: "New folder",
} as const;

/** The editor sheet's field labels (desktop item-editor.tsx parity). */
export const editorFields = {
  newItem: "New item",
  editItem: "Edit item",
  newGroup: "New group",
  editGroup: "Edit group",
  newFolder: "New folder",
  name: "Name",
  namePlaceholder: "GitHub token",
  /* §88: the icon field (one emoji per entry — the picker sheet below). */
  icon: "Icon",
  iconNone: "None",
  iconChangeHint: "Tap to pick an emoji",
  key: "Key",
  keyHint: "Used as NAME=value when the group is copied.",
  keyPlaceholder: "GITHUB_TOKEN",
  value: "Value",
  valuePlaceholder: "Token, key, password or URL",
  note: "Note",
  notePlaceholder: "Optional note…",
  category: "Category",
  noneCategory: "None",
  newFolderInline: "New folder…",
  tags: "Tags",
  tagsPlaceholder: "Comma-separated",
  secret: "Secret",
  pinned: "Pinned",
  nameRequired: "Name is required.",
  valueRequired: "Value is required.",
  saving: "Saving…",
  pickCategory: "Pick a category",
  addFolder: "Add folder",
} as const;

/** The editor's result toasts (desktop messages parity, mobile-voiced). */
export const editorToasts = {
  added: (name: string) => `Added “${name}”.`,
  saved: (name: string) => `Saved “${name}”.`,
  folderAdded: (name: string) => `Folder “${name}” added.`,
  restored: (name: string) => `Restored “${name}”.`,
  deleted: (name: string) => `Deleted “${name}”.`,
  undo: "Undo",
  deleteFailed: "Could not delete. Try again.",
} as const;

/** The emoji picker sheet (§88 — one emoji per item/group, the full
 *  Unicode set the platform font carries). Proposed §8.2 keys: `emoji.*`. */
export const emojiPicker = {
  title: "Pick an icon",
  none: "No icon",
  noneHint: "Keep the type glyph",
} as const;

/**
 * The Settings surfaces beyond the screen chrome (§86 candidate — the
 * v0.8.0 device report: "settings options is empty"). Phase-1-safe: the
 * Appearance choice, the vault's showLast4 (the desktop's setting, already
 * carried by the core), Data tools (the D7 mobile→desktop export half), and
 * About. Proposed §8.2 keys: `settings.appearance`, `settings.theme.*`,
 * `settings.export*`.
 */
export const settingsContent = {
  appearance: "Appearance",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  vault: "Vault",
  dataTools: "Data tools",
  exportBackup: "Export backup",
  about: "About",
  entries: (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`,
  groups: (n: number) => `${n} ${n === 1 ? "group" : "groups"}`,
  folders: (n: number) => `${n} ${n === 1 ? "folder" : "folders"}`,
  exportShared: "Backup shared.",
  exportFailed: "The export was not saved.",
} as const;

/**
 * The Quick sheet (§16 candidate, Roadmap Phase 1 — the desktop popup's
 * mobile heir, SPEC §3.3; DECISIONS §103). Proposed §8.2 keys: `quick.*`.
 * Desktop-verbatim where the desktop has the words (section headers, the
 * copied labels ride @clavis/strings' copy.*); mobile-voiced where the
 * affordance differs (the footer, the long-press actions, the empty
 * states' no-keyboard voice).
 */
export const quick = {
  /** The header summon button's label (a11y — the glyph is decorative). */
  summon: "Quick sheet",
  /** The search field's label + placeholder (desktop: "Search Clavis…"). */
  searchLabel: "Search Clavis",
  searchPlaceholder: "Search Clavis…",
  /** The section headers (desktop popup.tsx topHeaders, verbatim). */
  recent: "Recent",
  pinnedFrequent: "Pinned & frequent",
  /** The footer's primary affordance — on mobile the Library is beneath
   * the sheet, so the desktop's "Open Clavis" is voiced as returning. */
  openLibrary: "Open Clavis",
  /** The footer's touch hints (the desktop's keycap bar, touch-voiced). */
  hintTap: "Tap to copy",
  hintDrill: "Tap folder or group to open",
  hintLongPress: "Long-press for actions",
  /** The copy affordance on group rows (SPEC §3.3: "Copy group"). */
  copyGroup: "Copy group",
  /** The long-press action card (§3.3's row actions). */
  actionsTitle: (name: string) => `${name}`,
  actionCopy: "Copy",
  actionPin: "Pin",
  actionUnpin: "Unpin",
  actionEdit: "Edit",
  actionDelete: "Delete",
  /** M-71's empty states — the desktop popup's three voices, mobile-voiced
   * (no Ctrl+N: the Library's + button is the create surface). */
  emptyNothingYet: "Nothing here yet.",
  emptyHint: "Add items in Clavis, then copy them from here.",
  emptyNotFound: "Nothing found.",
  /** The sheet's back affordance (the path header). */
  back: "Back",
  /** The sheet's close affordance. */
  close: "Close",
} as const;

/**
 * The tab shell (§112 candidate, Roadmap Phase 2 — SPEC §3.1's bottom bar,
 * X-04's owner-confirmed shape §95; the §99 key affordance summons the
 * sheet from any tab). Proposed §8.2 keys: `tabs.*`.
 */
export const tabs = {
  library: "Library",
  trash: "Trash",
  settings: "Settings",
} as const;

/**
 * The Trash view (§112 candidate, Roadmap Phase 2 — §5.7's soft-delete
 * home; the three result toasts ride @clavis/strings' `trash.*` verbatim —
 * Restored “{name}”. / Deleted “{name}” forever. / Trash emptied.).
 * Proposed §8.2 keys: `trashView.*`.
 */
export const trashView = {
  emptyHint: "Trash is empty.",
  restore: "Restore",
  deleteForever: "Delete forever",
  emptyTrash: "Empty trash",
  deletedOn: (date: string) => `Deleted ${date}`,
  kindItem: "Item",
  kindGroup: "Group",
  failed: "Could not update the trash. Try again.",
} as const;

/**
 * The D53 Diagnostics card (§100 candidate, Roadmap Phase 0 — the §3.5
 * measurement instrument's owner-facing surface, rendered in Settings ONLY
 * in builds compiled with the perf flag). Proposed §8.2 keys:
 * `perf.diagnostics`, `perf.appEntry`, `perf.bootVisible`,
 * `perf.listInteractive`, `perf.protocolHint`.
 */
export const perf = {
  diagnostics: "Diagnostics",
  appEntry: "App entry",
  bootVisible: "Screen visible",
  listInteractive: "List interactive",
  /** §16/§100: the Quick sheet's marks, wired with Phase 1 — the owner
   * reads the sheet budget (§3.5: first frame ≤ 350 ms) at the gate. */
  quickSheetOpen: "Quick sheet opened",
  quickFirstFrame: "Quick sheet first frame",
  protocolHint:
    "Cold-start timings for this launch. Force-stop Clavis, reopen it, and read the numbers here — five times; report the middle and the worst value.",
} as const;
