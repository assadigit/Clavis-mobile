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
 * return with the later security phase, designed against a working MVP.
 */

import { createContext, useContext } from "react";
import { fa as stringsFa, strings, type Locale, type Widen } from "@clavis/strings";

export { strings };
export type { Locale };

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
  /* §126 W1: the error voice — one sentence, the recovery first, the
   * cause second (the checklist item 3 shape; every failure row in this
   * table reworded to it, fa mirrored). */
  pickerFailed: "Try again — the file picker did not open.",
  readFailed: "Try again — the file could not be read.",
} as const;

/**
 * The Library home v2 (§85 candidate, Build Session 9 — the v0.7.0 device
 * report: the list, its chips and the detail screens). Proposed §8.2 keys:
 * `library.all`, `library.uncategorized`, `library.imported`,
 * `library.memberCount`, `library.kindDocument`, `library.noResultsPlain`,
 * `detail.*`.
 *
 * `noResultsPlain` is the list/tree/members empty (the §126 W1 shape:
 * why-empty + what-next; the search path itself speaks the canonical
 * `search.noResults` — "Nothing found. Tap Add to create …". Same story
 * as the §8.2 `welcome.emptyHint`'s "Tap Add" (kept as-is:
 * the landing's empty vault is the create flow's own surface, pre-§85).
 */
export const library = {
  all: "All",
  uncategorized: "No folder",
  imported: (n: number) => `Imported ${n} ${n === 1 ? "entry" : "entries"}.`,
  memberCount: (n: number) => `${n} ${n === 1 ? "member" : "members"}`,
  kindDocument: "Document",
  noResultsPlain: "Nothing here yet — add an item.",
  /* §118 (v0.15.0): the drag engine's failure fallbacks (the dispatch
   * refused or threw — the resolveDrop toasts carry everything else). */
  moveFailed: "Try again — the move did not go through.",
  /* The recovery banner's X (W5 A7 — the desktop shell's dismiss
   * sentence, en.ts:538, verbatim). */
  dismissNotice: "Dismiss notice",
} as const;

/** The entry detail screens (§85 candidate). Proposed §8.2 keys: `detail.*`. */
export const detail = {
  back: "Back",
  value: "Content",
  reveal: "Reveal",
  hide: "Hide",
  copyAction: "Copy",
  /* §139 A3 (the owner's words): the detail's primary action is just "Copy" —
   * the value word retired ("change copy value to just copy"). */
  copyValue: "Copy",
  copyDocument: "Copy",
  copyAllMarkdown: "Copy",
  /* §88 → §111.1: ONE share affordance — the OS sheet (Android's native
   * share menu; every capable app is a target). The separate Email /
   * Messaging buttons are RETIRED (§111.1: "the redundant mailto/sms
   * buttons are the clutter") with their strings — Gmail, SMS, WhatsApp,
   * Telegram, Bluetooth all arrive as OS-provided targets.
   * §114 (the ledger tidy): detail.shareItem / detail.shareGroup — dead
   * §88 leftovers, unreferenced since §113 — RETIRED. */
  share: "Share",
  /* UX Round 16 A4 (§171): the one-paragraph rule's two buttons — the rest
   * of a multi-paragraph body sits behind View full; Show less collapses
   * it back (expand IN PLACE, the card never transforms). */
  viewFull: "View full",
  showLess: "Show less",
  note: "Note",
  key: "Key",
  members: "Members",
  /* §59 (Phase 2.5): the custom-fields card — the names are state metadata
   * (always visible); the values are secret-class and show only through
   * the detail's on-demand read (the same getValue that reveals the value). */
  fields: "Custom fields",
  /* The 2027-01-01 round (the owner's order): §137 M3's heading copy —
   * copyNameAria/copiedNameAria — RETIRES with its button (the freed
   * space feeds the bigger detail identity tile). The item's name still
   * copies from the row list and the editor. The pair is gone from BOTH
   * tables (en+fa) so the key-tree walk stays the truth. */
  used: (n: number) => `Used ${n} ${n === 1 ? "time" : "times"}`,
  neverUsed: "Not used yet",
  edit: "Edit",
  deleteAction: "Delete",
  addMember: "Add member",
  deleteConfirmTitle: (name: string) => `Delete “${name}”?`,
  /* §88: the share share-sheet title (what Android shows above the targets). */
  shareSheetTitleItem: "Share item",
  shareSheetTitleGroup: "Share group",
  /* The owner's 2027-01-02 ask: the per-field share seat's sheet title, and
   * its refusal when the row carries no value (the copy's own "There is
   * nothing to copy." voice, in the share's words). */
  shareSheetTitleField: "Share custom field",
  shareFieldEmpty: "There is nothing to share.",
  shareFailed: "Try again — the share did not go through.",
  /* The library-UX round: the whole-document editor's entry point on a
   * document group's detail (the §40 "later" promise, kept). */
  editDocument: "Edit",
  /* The favorite toggle's a11y/label voice (one star, both apps). */
  favorite: "Favorite",
  unfavorite: "Unfavorite",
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
  /* §180 ask 9 (the v0.46.3 device report): the fourth create — the
   * desktop's "New → Add Login" mirrored (LoginSheet.tsx). */
  login: "New login",
} as const;

/* §180 ask 9: the login sheet's words — the desktop's loginEditor block
 * mirrored (its frontend/src/lib/clavis/locales/en.ts), mobile-voiced where
 * the surface differs. The field names Username / Website / Authenticator
 * key are CONSTANTS in the sheet (data, every locale) so a login made on
 * either app reads the same on the other. */
export const loginEditor = {
  title: "New login",
  name: "Name",
  namePlaceholder: "e.g. Gmail",
  iconPick: "Pick an icon",
  folder: "Folder",
  noFolder: "No folder",
  credentials: "Login credentials",
  username: "Username",
  usernamePlaceholder: "you@example.com",
  password: "Password",
  passwordPlaceholder: "The password",
  authKey: "Authenticator key",
  authKeyPlaceholder: "The two-factor secret (optional)",
  authKeyNote: "Stored as a custom field — Clavis does not generate codes from it.",
  website: "Websites",
  websitePlaceholder: "https://example.com",
  addWebsite: "Add website",
  removeWebsite: "Remove this website",
  options: "Additional options",
  noteToggle: "Add a note",
  notePlaceholder: "The note",
  save: "Save login",
  saved: (name: string) => `Saved “${name}”.`,
  saveFailed: "Could not save the login — your draft is kept.",
  savesNote: "Opens as a regular credential after saving — one model, one editor.",
} as const;

/**
 * The Library tree (v0.15.0, DECISIONS §118 — the lockstep pair with the
 * desktop's v1.18.0). Proposed §8.2 keys: `tree.*`. The move toasts
 * themselves live in the pure `libraryTree.ts` (byte-parity with the
 * desktop's v1.18.0 strings); these are the surfaces' own words.
 */
export const tree = {
  /** The drag grip's a11y label (the row's name rides in). */
  dragGrip: (name: string) => `Drag ${name}`,
  expand: (name: string) => `Expand ${name}`,
  collapse: (name: string) => `Collapse ${name}`,
  /** The folder row's count line (the §41 subtree count). */
  folderCount: (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`,
  /** Redesign "Comfortable" (SPEC §4.2, the owner-nod 2 derivation): the
   *  Home row's line count — plain items never carried one; a pure
   *  derivation from the value (no vault data change) gives every row
   *  the same "line count + value preview" rhythm. */
  lineCount: (n: number) => `${n} ${n === 1 ? "line" : "lines"}`,
  /** The drag-only "move to top level" strip at the list's foot. */
  rootDrop: "Drop here to move to the top level",
  /** v0.19.0: the landing hint — the docked chip's label naming the
   *  final landing place ("visual confirmation about where the item
   *  will land"): "Before <row>" at a top gap, "After <row>" at a
   *  bottom gap (v0.20.0 — the reorder's other half), "Into <row>"
   *  over a folder/group body, the top level at the root strip. */
  landingBefore: (name: string) => `Before “${name}”`,
  landingAfter: (name: string) => `After “${name}”`,
  landingInto: (name: string) => `Into “${name}”`,
  landingRoot: "To the top level",
  /** §118: the nested-folder creation (the gap closed through the tree). */
  newSubfolderTitle: (name: string) => `New subfolder in “${name}”`,
  subfolderPlaceholder: "Folder name",
  subfolderCreate: "Create subfolder",
  subfolderCancel: "Cancel",
  subfolderCreated: (name: string, parent: string) => `Created “${name}” inside “${parent}”.`,
  subfolderFailed: "Try again — the subfolder was not created.",
  subfolderNameEmpty: "Name the subfolder first.",
} as const;

/** The editor sheet's field labels (desktop item-editor.tsx parity). */
export const editorFields = {
  newItem: "New item",
  editItem: "Edit item",
  newGroup: "New group",
  editGroup: "Edit group",
  newFolder: "New folder",
  /* UX Round 17 (§194 ask 4): the folder editor's edit-mode title. */
  editFolder: "Edit folder",
  name: "Name",
  /* §126 W1 (the owner's placeholder report): per-target placeholders —
   * one string served three editors before, so a NEW FOLDER's name field
   * rendered "GitHub token" (the desktop's item-editor heritage). Each
   * editor now carries its own; the item default rewords to an example.
   * §139 A11: the owner's wording — "e.g. Postal code", the everyday
   * example a regular person understands. */
  namePlaceholder: "e.g. Postal code",
  namePlaceholderFolder: "Folder name",
  namePlaceholderGroup: "e.g. Acme API keys",
  /* §122: the item form's primary field carries its own label; the
   * group/folder editors keep the bare "Name". */
  nameItem: "Item name",
  /* §88: the icon field (one emoji per entry — the picker sheet below). */
  icon: "Icon",
  iconNone: "None",
  iconChangeHint: "Tap to pick an emoji",
  /* §139 A10 (the icon/emoji switcher): the segmented control's two sides
   * (one mark per entry — picking a side clears the other), plus the
   * unified trigger's emoji-side a11y (the icon side reuses
   * iconPicker.pickTitle, the §135 voice). */
  iconKindIcon: "Icon",
  iconKindEmoji: "Emoji",
  iconTriggerEmoji: "Pick an emoji",
  /* UX Round 17 (§194 ask 8 — the owner: "add some visibility emphasis, so
   * user could actually get a hint that by clicking that container they can
   * access custom icon/emoji"): the words under the editor's avatar tile. */
  iconTapHint: "Tap the picture to pick an icon or emoji",
  /** §174 (ask 9): the per-field icon seat's a11y name — the field's own
   *  name when it has one, else its row number. */
  fieldIconAria: (name: string): string => `Field icon: ${name}`,
  /* §122: the Key field is retired from the item form (the owner's
   * simplification — the NAME=value group-copy is a group-side concept;
   * a stored key still rides the save verbatim, there is just no field
   * to change it through). */
  value: "Item content",
  /* §126 W1: the example shape (e.g.) + the not-just-postal-codes note
   * ("or anything") — the field takes any single value; fa keeps its
   * «مثال: کدپستی» (the spec's keep). */
  valuePlaceholder: "e.g. postal code — or anything",
  note: "Note",
  notePlaceholder: "Optional note…",
  /* §122: the Advanced section — icon, folder, tags live behind one
   * collapsed toggle; the primary form is Item name + Item content. */
  advanced: "Advanced options",
  category: "Folder",
  noneCategory: "No folder",
  newFolderInline: "New folder…",
  tags: "Tags",
  tagsPlaceholder: "Comma-separated",
  secret: "Secret",
  /* The library-UX round: the pinned switch speaks Favorites now — one
   * star, one concept, both apps (the flag itself is unchanged). §122:
   * the label became the full action phrase (the owner's wording). */
  pinned: "Add to favorites",
  /* §59 (Phase 2.5): the Custom fields section — desktop item-editor.tsx
   * verbatim where the desktop has the words (the header, the add/remove
   * affordances, the empty hint); the a11y labels mobile-voiced. */
  customFields: "Custom fields",
  /* S9 (2026-12-18, the desktop S7 §139 mirror — the session's only new
   * string): the compact empty state, one muted line. The old verbose
   * hint/empty keys were removed by S10's sweep (2026-12-19). */
  customFieldsNone: "No custom fields",
  fieldName: "Name",
  fieldNamePlaceholder: "Name — e.g. City",
  fieldValuePlaceholder: "Value",
  addField: "Add field",
  removeField: (name: string, index: number) => `Remove custom field ${name || `#${index + 1}`}`,
  /* §137 M3 (ask 13 — the desktop's UX Round 4 S4/U46 mirror, its wording
   * verbatim): the custom-field rows' own copy button — the aria key serves
   * the label, and the name falls back to the row number (removeField's
   * convention). Shared by the editor's rows and the detail's card (the
   * wording is one language). */
  copyFieldValueAria: (name: string) => `Copy ${name} value`,
  copiedFieldValueAria: (name: string) => `Copied ${name} value`,
  /* The owner's 2027-01-02 ask: the share seat BESIDE each field's copy
   * button on the item page — one field through Android's own sheet, no
   * trip to the primary Share above. The copy pair's wording, verbatim in
   * shape; the detail card is its one seat today. */
  shareFieldValueAria: (name: string) => `Share ${name} value`,
  /* §59: the three-way visibility control — the desktop's labels; §139 A4
   * re-voices the notes for the flip (absent now reads FULL on the phone,
   * so Masked is the explicit redaction choice, Full is the default). */
  visibility: "Value visibility in the app",
  visibilityMasked: "Masked",
  visibilityMaskedNote: "Dots — hide the value",
  visibilityPartial: "Partial",
  visibilityPartialNote: "Dots + last 4",
  visibilityFull: "Full",
  visibilityFullNote: "Shown in the open (default)",
  visibilityHintPartial:
    "The last-4 hint shows in lists and the popup (when “Show last 4” is on in Settings).",
  visibilityHintFull: "The value shows as-is in lists, the popup and member rows — your explicit choice.",
  nameRequired: "Name is required.",
  valueRequired: "Item content is required.",
  saving: "Saving…",
  pickCategory: "Pick a folder",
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
  deleteFailed: "Try again — the delete did not go through.",
} as const;

/**
 * The icon and emoji picker SHEET (docs/picker/SPEC.md — the one
 * `IconPickerSheet` that replaced the two in-sheet picker levels, §88's
 * emoji level and §135's icon level). The icon NAMES are lucide's own
 * export names — data, never localized: the search matches them and the
 * grid's a11y labels read them, in every locale (the desktop's own
 * discipline). Category labels come from this block (en+fa); the emoji
 * side's categories are the dataset's own names (data). The brand round
 * (v0.38.0) adds the ONE category label the Brands chip needs (catBrands).
 */
export const iconPicker = {
  /** The sheet's header title. */
  title: "Choose icon",
  /** The editor's avatar tile label (the icon side) — distinct from the
   *  emoji side's label (editorFields.iconTriggerEmoji) so the two
   *  trigger labels never collide for screen readers (the desktop's
   *  pickTitle discipline). */
  pickTitle: "Pick an icon",
  /** The sheet's own name (the search's enclosing surface). */
  pickerAria: "Icon picker",
  /** The segmented control (the Icons | Emoji switch) + its two tabs. */
  tabsAria: "Mark kind",
  tabIcons: "Icons",
  tabEmoji: "Emoji",
  /** The search box — one voice per tab (the spec: search on both tabs). */
  searchAria: "Search icons by name",
  searchPlaceholder: "Search icons…",
  searchEmojiAria: "Search emoji by name",
  searchEmojiPlaceholder: "Search emoji…",
  categoriesAria: "Icon categories",
  resultsAria: "Icon search results",
  /** The empty result (SPEC §5's copy). */
  noMatch: (query: string) => `No match for “${query}”.`,
  clearSearch: "Clear search",
  /** The Recently used row (SPEC §6) — hidden when the list is empty. */
  recent: "Recent",
  /** The Suggested row (SPEC §7) — from the name; hidden when nothing matches. */
  suggested: "Suggested",
  /** The header's plain-text Remove — shown only when a mark is set; it
   *  clears both the emoji and the icon name (SPEC §3). */
  clear: "Remove",
  catFood: "Food & drink",
  catTech: "Tech",
  catWork: "Work",
  catHome: "Home",
  catTravel: "Travel",
  catMoney: "Money",
  catPeople: "People",
  catNature: "Nature",
  catHealth: "Health",
  catSymbols: "Symbols",
  /** The brand round (v0.38.0): the Brands tab — LAST in the level. */
  catBrands: "Brands",
  /* The 2027-01-01 round (the owner's order): the "Iran Icons" division —
   * the Iranian banks + the named organizations — rides AFTER Brands in
   * the level (its own category chip; the labels are the pack's data). */
  catIran: "Iran Icons",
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
  /* The ui-scale round (docs/ui-scale/SPEC.md §3): the Interface size row
   * — the label, the helper line, and the three choices. The spec's own
   * Farsi label wording is «اندازهٔ نمایش». */
  uiSize: "Interface size",
  uiSizeHelper: "Makes everything smaller or larger.",
  uiSizeSmall: "Small",
  uiSizeNormal: "Normal",
  uiSizeLarge: "Large",
  vault: "Vault",
  dataTools: "Data tools",
  /* §111.2 (the §113 build): the export row is re-voiced as Share backup
   * (dataTools.shareBackup — the OS sheet carrying the backup FILE is the
   * mechanism, and the checklist asks for it by that name); the old
   * "Export backup" label and the never-wired "Backup shared." toast
   * retire with the rename. */
  about: "About",
  /* The ui-scale round (docs/ui-scale/SPEC.md §8, Fix E): the About card's
   * GitHub row — the label (the project's own name, same word in both
   * languages) and its a11y label (the honest sentence: it opens the
   * project's page in the browser). */
  aboutGithub: "GitHub",
  aboutGithubA11y: "Open the Clavis mobile project on GitHub",
  entries: (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`,
  groups: (n: number) => `${n} ${n === 1 ? "group" : "groups"}`,
  folders: (n: number) => `${n} ${n === 1 ? "folder" : "folders"}`,
  exportFailed: "Try again — the export was not saved.",
  /* The library-UX round: the Trash & recovery row — the recovery entry
   * point that replaced the navbar's Trash tab (the owner's ask). */
  trashRow: "Trash & recovery",
  /* §180 ask 4 (the v0.46.3 device report): the Shared-credentials module
   * switch — the section title, the switch's own label + one-sentence
   * note, and the row that opens the scan/merge page while the module is
   * on (the page left the bottom bar; Settings is its home now — the
   * trash row's own precedent). */
  sharedModuleTitle: "Shared credentials",
  sharedModule: "Show shared-credentials tools",
  sharedModuleNote:
    "The scan page and the shared marks on items. Off hides them; nothing in the vault changes.",
  sharedPageRow: "Shared credentials",
  /* §120 (the bilingual round): the Language row. The label is bilingual by
   * design — a language choice names itself in both languages — and the
   * options stay in their own scripts (English / فارسی) in either mode.
   * The restart notice is the honest admission that Android applies
   * layout direction at process start: strings re-render live, the
   * mirrored layout needs the restart. */
  language: "زبان / Language",
  languageEn: "English",
  languageFa: "فارسی",
  languageRestartNotice: "The layout direction applies when Clavis restarts.",
  /* §126 W2 (the §59 amendment's setting): the search-scope toggle — the
   * row lives in the Vault section, the showLast4 row's neighbor. DEFAULT
   * OFF = nothing redacted = the full content search (the owner's "off
   * mode"); ON restores today's metadata-only index. Device-local, never
   * the vault (G3). The note is the one-sentence recovery-why shape. */
  searchRedact: "Redact content from search",
  searchRedactNote: "When on, secret values are skipped when searching.",
  /* §139 A9 (the Farsi-numerals preference): the fa-locale-only toggle
   * beside the language picker — a Farsi user's typed Latin digits map to
   * ۰-۹ at the content inputs, stored Latin digits shape at the content
   * renders; the vault's bytes never change. The English keys exist for
   * the fa-seam completeness walk — the row itself renders only in fa. */
  faNumerals: "Farsi numerals",
  faNumeralsNote: "When on, digits you type and see in Farsi content become ۰-۹.",
} as const;

/**
 * The Favorites tab (the library-UX round): every starred entry — items,
 * groups and document notes alike (folders excluded — they browse in the
 * tree), the vault's `pinned` flag surfaced at last. Proposed §8.2 keys:
 * `favorites.*`.
 */
export const favorites = {
  title: "Favorites",
  emptyHint: "Star an entry from its long-press card — favorites collect here.",
} as const;

/**
 * The Recent tab (the library-UX round): everything used or opened, newest
 * first, grouped Today / Yesterday / This week / Earlier — the §5.1
 * lastUsedAt contract, full-screen. Proposed §8.2 keys: `recentView.*`.
 */
export const recentView = {
  title: "Recent",
  emptyHint: "Nothing used yet — copy or open an entry and it shows up here.",
  today: "Today",
  yesterday: "Yesterday",
  thisWeek: "This week",
  earlier: "Earlier",
  /* UX Round 16 A3 (§171): the Clear affordance — confirm-first (the
   * destructive pattern; the vault write nulls every lastUsedAt, the
   * usage counts and favorites stay). */
  clear: "Clear",
  clearTitle: "Clear the list of recently used items?",
  clearBody: "Favorites and usage counts are not touched — only the recency list is cleared.",
} as const;

/**
 * The tree's sort picker (the library-UX round — the same five modes the
 * desktop's list header gained): a per-device display choice, persisted
 * app-locally, never in the vault. Proposed §8.2 keys: `sort.*`.
 */
export const sortMenu = {
  title: "Sort",
  /* §122: "Manual" became "Custom" — the owner's word for the drag order
   * (drag once and the tree is Custom until a sort is picked and
   * confirmed through the override modal below). */
  manual: "Custom",
  nameAsc: "A → Z",
  nameDesc: "Z → A",
  recentUsed: "Recently used",
  recentAdded: "Recently added",
  /* §122: the override modal — a finding sort picked while a Custom
   * order is live asks before replacing the view. */
  overrideTitle: "Override custom sorting?",
  overrideBody: (label: string) =>
    `The tree is in your custom (dragged) order. Sort it by “${label}” instead?`,
  overrideConfirm: "Sort",
  overrideKeep: "Keep custom order",
  /* §122: the flip toast — a drag committed under a finding sort
   * switched the tree to Custom; the move's own toast carries it. */
  switchedToCustom: "Switched to Custom order — drag to reorder.",
  /* The ui-scale round (SPEC §7, Fix D) retired the sort sheet's Reorder
   * row with the whole reorder mode — the "reorder" key (en + fa) went
   * with its only seat; the locales' key-tree parity stays whole. */
} as const;

/**
 * The tree's collapse-all trigger (the eleven asks A1 — the desktop's U3
 * pattern): the live-state a11y pair — "Collapse all" while anything
 * expandable is expanded, "Expand all" once everything is flat. The
 * desktop's own words (entryList.collapseAll/expandAll, en.ts:528-529).
 * Session-only, per-device, never in the vault.
 */
export const collapseMenu = {
  collapseAll: "Collapse all",
  expandAll: "Expand all",
} as const;

/**
 * The whole-document editor (the library-UX round — §40's "later" promise
 * kept): a document group's content editable in place, plain documents
 * byte-exact; rich documents stay desktop-editable (the notice says so —
 * saving their stripped text would drop the formatting). Proposed §8.2
 * keys: `docEditor.*`.
 */
export const docEditor = {
  title: "Edit document",
  stats: (chars: number, lines: number) =>
    `${chars.toLocaleString()} ${chars === 1 ? "character" : "characters"} · ${lines.toLocaleString()} ${lines === 1 ? "line" : "lines"}`,
  /** Rich documents: the honest refusal — formatting edits happen on the
   *  desktop (Clavis), where the rich editor lives. */
  richNote: "This document has formatting. Edit it in Clavis on your computer to keep the styling.",
  saveFailed: "Try again — the document did not save.",
} as const;

/**
 * The Data tools surfaces (§113 candidate, Roadmap Phase 2 session 2 — the
 * in-Settings import + the backups list + §111.2's Share backup). Desktop-
 * verbatim where the desktop has the words (settings/import-flows.tsx and
 * settings-view.tsx at v1.16.0); the counts are NOT pluralized on the
 * desktop either — parity holds verbatim. Proposed §8.2 keys: `data.*`.
 */
export const dataTools = {
  /* the Data tools rows (Import opens the picker; Share hands the backup
   * FILE to the OS share sheet — Save to Drive / Telegram are native
   * targets, D9 intact: the OS sends, Clavis holds no network permission). */
  importBackup: "Import backup",
  shareBackup: "Share backup",
  /* the import sheet (the desktop's Import backup dialog) */
  importTitle: "Import backup",
  contains: (items: number, groups: number, cats: number) =>
    `The backup contains ${items} items, ${groups} groups and ${cats} folders.`,
  replaceDiscards: (items: number, groups: number) =>
    `Replacing discards your current ${items} items and ${groups} groups. Merging keeps both sides.`,
  preImportNote: "A backup of your current data is made first, either way.",
  merge: "Merge",
  mergeHint: "Add missing entries; keep the newer version of each",
  replace: "Replace everything",
  fragmentNote: (type: string, name: string, items: number, groups: number) =>
    `This is a partial export of the ${type} “${name}” (${items} ${items === 1 ? "item" : "items"}, ${groups} ${groups === 1 ? "group" : "groups"}). Merging adds anything you don't already have.`,
  fragmentKindGroup: "group",
  fragmentKindItem: "item",
  imported: (added: number, updated: number, skipped: number) =>
    `Imported — added ${added}, updated ${updated}, skipped ${skipped}.`,
  done: "Done",
  importFailed: "Try again — the import did not finish.",
  /* the backups list (the desktop's Backups section) */
  backups: "Backups",
  backupsCount: (n: number) => `Backups (${n})`,
  noBackups: "No backups yet — one is made automatically each day you change something.",
  restore: "Restore",
  restored: (name: string) => `Backup “${name}” restored.`,
  restoreFailed: "Try again — the restore did not finish.",
  /* §126 W4 (v0.28.0 — the backups round, the owner's "3 recent ones +
   * show all + manual backup" ask; the desktop twin's five sentences):
   * the Back-up-now row, its toast, the Show-all disclosure. The fa
   * mirrors ride the same keys. */
  backupNow: "Back up now",
  backupNowTitle: "Save a fresh backup of your vault right now",
  backupNowToast: "Backup made.",
  showAllBackups: (n: number) => `Show all backups (${n})`,
  hideAllBackups: "Show recent only",
  /** The desktop's formatBytes (settings-view.tsx): B, KB, MB — one decimal. */
  bytes: (n: number) =>
    n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`,
} as const;

/**
 * The Start-from-scratch reset (§114 candidate, Roadmap Phase 2 session 3 —
 * the desktop's D§47 "Start from scratch" card, mobile-shaped: the §8.2 pins
 * `settings.reset.title` + `settings.reset.confirm` ride @clavis/strings;
 * everything else is desktop-verbatim where the desktop has the words
 * (settings/reset-data.tsx at v1.16.0), mobile-voiced only where the
 * platform's affordances differ: the first bullet speaks this app's rows
 * (items, groups, folders — not "credential … category"), and the two
 * settings parentheticals name the ONE vault-carried setting this app
 * surfaces (Show last 4 — the desktop's shortcut / Start with Windows /
 * window-bounds words name Windows settings that do not exist here; the
 * app-local Appearance choice lives outside the vault either way).
 * Proposed §8.2 keys: `reset.*`.
 */
export const resetData = {
  /** The card's description (desktop-verbatim). */
  description:
    "Erase everything and begin with the empty first-run state — nothing is left that could bring deleted or previous-version credentials back.",
  /** The danger button that opens the confirmation (desktop-verbatim). */
  eraseButton: "Erase all data…",
  /** The confirmation's title (desktop-verbatim). */
  modalTitle: "Start from scratch?",
  /** The confirmation's lead-in (desktop-verbatim). */
  erasesTitle: "This erases, permanently:",
  /** The three bullets — entries, the deletion memory, the backups
   *  (the backups line carries the count, desktop-verbatim both ways). */
  bulletEntries: "Every item, group and folder — the Trash, recent and pinned state too",
  bulletDeletionMemory: "The deletion memory (what keeps deleted entries deleted)",
  bulletBackups: (n: number) =>
    n === 0
      ? "The automatic backups (none exist yet — and none will survive this)"
      : `All ${n} automatic ${n === 1 ? "backup" : "backups"} — nothing old is left anywhere to restore from`,
  /** The keep line + the checkbox (mobile-voiced — see the block note). */
  keepLine: "Your app settings stay (Show last 4 characters)",
  alsoResetSettings: "Also reset app settings (Show last 4 characters)",
  /** The confirm button (desktop-verbatim). */
  confirmButton: "Erase everything",
  /** The success toast (desktop-verbatim). */
  erasedToast: "Everything was erased. Starting fresh.",
  /** The honest fallback when the core's error string is unusable. */
  resetFailed: "Try again — the erase did not finish.",
} as const;

/**
 * The dirty-close guard's own words (§114 candidate, Roadmap Phase 2
 * session 3 — the desktop §53 guard, mobile-shaped). The TITLE is §8.2's
 * `editor.dirtyCloseTitle` (rides @clavis/strings — "Discard changes?"); the
 * body is the desktop's sentence verbatim, the buttons desktop-verbatim
 * (Keep editing / Discard changes — item-editor.tsx at v1.16.0).
 * Proposed §8.2 keys: `editorDirty.*`.
 */
export const editorDirty = {
  body: (name: string) => `“${name}” has unsaved changes. Closing the editor discards them.`,
  keepEditing: "Keep editing",
  discard: "Discard changes",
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
  /** UX Round 16 A2 (§171): the Quick sheet RETIRES with its two summons
   *  (the tab-bar key + the Library header key — the owner's "totally
   *  redundant"); its sheet-only keys died with it (summon, the search
   *  labels, the section headers, the footer words, the empty states,
   *  back). The table now serves its SURVIVING consumers: the long-press
   *  action cards (LibraryHome / Favorites / Recent), the row's
   *  secret-hit label, and the shared Close word the toasts read. */
  /** The eleven asks A6: the NEUTRAL label for a secret/redacted content
   *  hit — the desktop's own words (matchedIn.content, en.ts:128). The
   *  row shows name + this label, never a snippet (the W2 amendment's
   *  ceiling, DECISIONS §139). */
  matchedInSecret: "Matched in secret value",
  /** The copy affordance on group rows (SPEC §3.3: "Copy group"). */
  copyGroup: "Copy group",
  /** The long-press action card (§3.3's row actions). The pin actions
   *  speak Favorites now — one star, one concept, both apps. */
  actionCopy: "Copy",
  actionPin: "Favorite",
  actionUnpin: "Unfavorite",
  /** UX Round 17 (§194 ask 5): the pin cap's refusal — the sixth favorite at
   * one level (a kind's sibling set under one folder) is not accepted; the
   * label wording stays "favorites" on mobile. */
  pinCapToast: "Up to 5 favorites in one folder — unpin one first.",
  actionEdit: "Edit",
  actionDelete: "Delete",
  /** UX Round 15 (§157): the shared Close word — the toasts' own ✕. */
  close: "Close",
} as const;

/**
 * The tab shell (§112 candidate, Roadmap Phase 2 — SPEC §3.1's bottom bar,
 * X-04's owner-confirmed shape §95; the §99 key affordance summons the
 * sheet from any tab). The library-UX round reshapes it — Home / Favorites
 * / Settings / Recent, icons above labels, the Trash tab retired into
 * Settings. Proposed §8.2 keys: `tabs.*`.
 */
export const tabs = {
  home: "Home",
  favorites: "Favorites",
  settings: "Settings",
  recent: "Recent",
} as const;

/**
 * The Trash view (§112 candidate, Roadmap Phase 2 — §5.7's soft-delete
 * home; the three result toasts ride @clavis/strings' `trash.*` verbatim —
 * Restored “{name}”. / Deleted “{name}” forever. / Trash emptied.).
 * Proposed §8.2 keys: `trashView.*`. The library-UX round adds the view's
 * own title key (it lived on the retired tab's string until now).
 */
export const trashView = {
  title: "Trash",
  /* §126 W1: the desktop's trash-empty sentence (lockstep — why empty
   * + what happens next; the core keeps deleted entries 30 days). */
  emptyHint: "Trash is empty. Deleted items rest here for 30 days.",
  restore: "Restore",
  deleteForever: "Delete forever",
  emptyTrash: "Empty trash",
  /* §178 U7: the confirm pair (the Clear-recent shape). */
  emptyTrashTitle: "Empty the trash?",
  emptyTrashBody: "Everything in the trash is deleted forever. This cannot be undone.",
  deletedOn: (date: string) => `Deleted ${date}`,
  kindItem: "Item",
  kindGroup: "Group",
  failed: "Try again — the trash did not refresh.",
} as const;

/**
 * The vault switcher (§124 — the multi-vault round; the desktop's v1.23.0
 * `vault` table is the lockstep voice, one voice both apps, mobile-voiced
 * only where the affordances differ: the remove-confirm body says "this
 * device" where the desktop says "your disk"). Proposed §8.2 keys:
 * `vault.*`. The one-time migration notice (`migrated`) rides the same
 * table (the Library's notice banner after a migrated boot).
 */
export const vaults = {
  /** The switcher sheet's header + the Settings row's a11y voice. */
  label: "Vaults",
  /** The chip / row's a11y voice (the name rides beside it). */
  switcherAria: "Switch vault",
  /** The active vault's chip in the switcher list. */
  activeChip: "Active",
  new: "New vault…",
  manage: "Manage vaults…",
  createTitle: "New vault",
  createName: "Vault name",
  createPlaceholder: "e.g. Notes",
  createButton: "Create vault",
  /** The create/rename refusal when the name is blank. */
  nameRequired: "Name the vault first.",
  renameTitle: "Rename vault",
  renameButton: "Rename",
  remove: "Remove from list",
  removeConfirmTitle: "Remove this vault from the list?",
  /** The Obsidian wording: removal keeps the files. */
  removeConfirmBody: "Its folder and files stay on this device — nothing is deleted.",
  /* §139 A7 (the real Delete vault): the verb's own permanence-naming
   * copy — DISTINCT from the remove confirm's "nothing is deleted" (the
   * two confirms can never be mistaken for each other). The row control,
   * the confirm's title/body/button, and the success notice. */
  delete: "Delete",
  deleteConfirmTitle: "Delete this vault forever?",
  deleteConfirmBody:
    "The vault's folder and every file inside it are deleted from this device. This cannot be undone.",
  deleteButton: "Delete forever",
  deleted: "Vault deleted — its folder and files are gone.",
  lastOneRefusal: "At least one vault must stay in the list.",
  switchAwayFirst: "Switch to another vault first.",
  manageTitle: "Manage vaults",
  done: "Done",
  switched: (n: string) => `Switched to “${n}”.`,
  created: (n: string) => `Vault “${n}” created.`,
  renamed: "Vault renamed.",
  removed: "Removed from the list. The files stay on your device.",
  /** §124's one-time migration notice (the banner after a migrated boot). */
  migrated: "Your vault moved into its own folder — nothing inside it changed.",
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
   *  reads the sheet budget (§3.5: first frame ≤ 350 ms) at the gate. */
  protocolHint:
    "Cold-start timings for this launch. Force-stop Clavis, reopen it, and read the numbers here — five times; report the middle and the worst value.",
} as const;

/* ── the W5 parity round (§127's gap list, v0.29.0): ten tables, each a
 *    desktop surface the engines shipped without a screen — the words ride
 *    here now so the screens can speak them. Proposed §8.2 keys: each
 *    table's own prefix (tabs.shared, sharedHome.*, …). fa mirrors the
 *    desktop's fa.ts VERBATIM (real Farsi already written — never
 *    translated here). ── */

/** The Shared tab's nav label (§127 row 1; the desktop sidebar's Shared,
 *  en.ts:400 — the nav/tab one, not the editorFields' "Shared" toggle). */
export const sharedTabs = {
  shared: "Shared",
} as const;

/** The Shared view home (§48, the scan/merge home; desktop en.ts:582-610
 *  verbatim). */
export const sharedHome = {
  title: "Shared credentials",
  lead: "Define a credential once — a GitHub token that works for every project — and add it to any number of groups. Change it once and every group updates.",
  youHave: (n: number) => `You have ${n} ${n === 1 ? "shared credential" : "shared credentials"} so far.`,
  duplicates: "Detected duplicates",
  duplicatesAria: "Detected duplicates",
  scanAgain: "Scan again",
  scanAgainTitle: "Re-scan the vault for identical values across groups",
  scanning: "Scanning your vault for identical values across groups…",
  noDuplicates:
    "No duplicates detected — every value that appears in several groups is already one shared credential. Matching ignores leading/trailing spaces; quotes and letter case still have to match.",
  foundLead: (n: number) => `Clavis found ${n} ${n === 1 ? "credential" : "credentials"}`,
  foundMid: (n: number) => `with the same value in several groups. Merge ${n === 1 ? "it" : "them"}`,
  foundTail: "into one shared credential and future changes happen once.",
  notInGroup: "not in a group",
  duplicateAria: (name: string) => `Duplicate credential ${name}`,
  copies: (n: number) => `${n} ${n === 1 ? "copy" : "copies"}`,
  sameValueIn: (n: number) => `Same value in ${n} ${n === 1 ? "group" : "groups"} — change it once instead of`,
  times: (n: number) => `${n} times.`,
  mergeInto: "Merge into one shared credential",
  mergedToast: (n: number, name: string) =>
    `Merged ${n} ${n === 1 ? "copy" : "copies"} into one shared credential — “${name}”.`,
  mergeDialogTitle: (n: number) => `Merge ${n} copies into one shared credential`,
  merging: "Merging…",
  mergeIntoOne: "Merge into one",
  theseHold: (n: number) => `These ${n} items hold the same value. Clavis will keep`,
  keepAs: "as one shared credential and point every group at it:",
  extraCopies: (n: number) => `The ${n} extra ${n === 1 ? "copy moves" : "copies move"} to the Trash —`,
  trashTail: "recoverable for 30 days. From then on, changing the value once updates every group at once.",
  matchingNote:
    "Matching ignores leading/trailing spaces — the surviving copy keeps its stored value exactly as it is.",
} as const;

/** The shared edit/delete three-choice sheets (§5.6; the desktop's shared.*
 *  en.ts:572-579, with the mobile's delete-body split so the group list
 *  renders between lead and tail). */
export const sharedSheets = {
  editTitle: (n: number) => `This item is used in ${n} groups`,
  editBody: "Editing it here changes the value in every group that uses it:",
  updateEverywhere: (n: number) => `Update everywhere (${n} groups)`,
  onlyFor: (group: string) => `Only for “${group}” (keep a separate copy)`,
  deleteTitle: (n: number) => `This item is used in ${n} groups`,
  deleteBodyLead: (name: string) => `Deleting “${name}” removes it from all of these groups:`,
  deleteBodyTail: "The item moves to the Trash — recoverable for 30 days.",
  deleteEverywhere: "Delete everywhere",
  /* The delete sheet's third row + the two sheets' success/failure toasts.
   * The desktop's sheet ends at Delete everywhere; the mobile keeps the
   * shared item itself and only unjoins it from this group
   * (removeItemFromGroup). separateCopySaved is the desktop's sentence
   * verbatim (editorFields, en.ts:224); the failure sentences follow the
   * §118 moveFailed voice. */
  removeOnly: "Remove from this group only",
  removedFromGroup: (name: string) => `Removed from “${name}” — the item itself stays.`,
  separateCopySaved: (name: string) => `Saved a separate copy for “${name}”.`,
  splitFailed: "Try again — the separate copy did not save.",
  removeFailed: "Try again — the removal did not go through.",
} as const;

/** The folder card's rename/delete surfaces (desktop sidebar.* en.ts:407-428
 *  + the card's own rows; deleteBody carries the "subfolders move up one
 *  level; entries stay, unfiled" sentence, the desktop's
 *  subcategoriesMoveUp). */
export const folders = {
  newSubfolder: "New subfolder",
  rename: "Rename",
  delete: "Delete",
  renameTitle: "Rename folder",
  renamedToast: (name: string) => `Folder renamed to “${name}”.`,
  nameRequired: "Name the folder first.",
  renameFailed: "Try again — the rename did not go through.",
  deleteTitle: "Delete folder",
  deleteBody: "Subfolders move up one level; entries stay, unfiled.",
  deleteConfirm: "Delete folder",
  deleteToast: (name: string) => `Deleted folder “${name}” — its entries are now unfiled.`,
  deleteToastWithSubs: (name: string) =>
    `Deleted folder “${name}” — its subfolders moved up one level; its entries are now unfiled.`,
} as const;

/** The Duplicate action row + its toast (desktop editorFields.duplicate/
 *  duplicateTitle/duplicatedAs, en.ts:210-223). */
export const duplicate = {
  actionLabel: "Duplicate",
  title: "Duplicate item",
  toast: (name: string) => `Duplicated as “${name} (copy)”.`,
  failed: "Try again — the duplicate did not go through.",
} as const;

/** The group editor's create-mode paste flows (desktop group-editor.tsx:361-418
 *  + en.ts groupEditor.*; the sentences verbatim, the mobile keys named). */
export const groupPaste = {
  modeItems: "Add items one by one",
  modeDocument: "Paste whole document",
  envPasteLabel: "Credentials for the whole project — paste them here (optional)",
  envPreview: (n: number) => `${n} credential${n === 1 ? "" : "s"}:`,
  envBadLines: (n: number) => `${n} line${n === 1 ? "" : "s"} without a separator will be skipped`,
  envNoCredsBlocked:
    "No credentials recognized in the pasted text — each line needs a “=” or “:” separator, like DATABASE_URL=… or GitHub token: ghp_…. Clear the box to save an empty group.",
  createWithCreds: (n: number) => `Create group + ${n} credential${n === 1 ? "" : "s"}`,
  docLabel: "Paste the whole document — it is stored exactly as pasted",
  docEmptyWarning: "The document is empty — paste the whole file first.",
  createWithDoc: "Create group with document",
} as const;

/** The export action's rows (A5; the desktop's editorFields export labels
 *  — groupMarkdown is group.copyAllMarkdown en.ts:560, groupText is the
 *  desktop group menu's own text sentence, the SAME editorFields.exportText
 *  label reused for group-txt, group-editor.tsx:552). */
export const exportRows = {
  sectionTitle: "Export",
  /* §139 A3: the disclosure's collapsed voice — the export rows (and the
   * item's browser/duplicate rows) ride behind it; Copy/Share/Delete are
   * the always-on three. */
  disclosure: "Export",
  markdown: "Export Markdown",
  text: "Export Text",
  json: "Export JSON (backup-safe)",
  groupMarkdown: "Copy all as markdown",
  groupText: "Export Text",
} as const;

/** The multi-file .md/.txt import flow (desktop dataTools.* en.ts:649-650,
 *  670-679 verbatim). */
export const importFiles = {
  importMarkdown: "Import Markdown / TXT",
  importMarkdownTitle: "Import .md or .txt files",
  noImportable: "No importable Clavis markdown or text files were found.",
  conflictsTitle: "Resolve import conflicts",
  conflictsAria: "Conflict resolution",
  importNFiles: (n: number) => `Import ${n} file${n === 1 ? "" : "s"}`,
  forEveryConflict: "For every conflict below:",
  reasonKey: "same key as",
  reasonName: "same name as",
  reuse: "Reuse existing",
  keepBoth: "Keep both",
  fileLabel: (n: number) => `File ${n}`,
} as const;

/** The folder import flow (M1 — the desktop's folderImport section,
 *  locales/en.ts verbatim so the two apps agree for the same files: the
 *  row codes — statuses, reasons, choices, the summary — are the engine's
 *  contract worded; the sheet's own seats — the empty state and the pick
 *  button — follow the FilesImportSheet pair). */
export const folderImport = {
  /* The review sheet's title (the spec §5: "Import into <folder>"). */
  title: (folder: string) => `Import into “${folder}”`,
  /* The empty state's explainer + the pick button (the sheet opens before
   * the pick — the frozen W5 shape, FilesImportSheet's own pair). */
  pickTitle: (folder: string) => `Import .md or .txt files into “${folder}”`,
  pickButton: "Choose files",
  /* One row's three statuses. */
  statusNew: "New",
  statusDuplicate: "Duplicate",
  statusCantImport: "Can't import",
  /* The "Can't import" reasons — the engine's codes, worded. The
     brokenHeader line is the honest edge the desktop's DECISIONS §213
     recorded: a file whose front matter carries a type: key Clavis does
     not understand is Can't import, never silently a document. */
  reasonEmpty: "The file is empty.",
  reasonNotText: "The file is not valid text.",
  reasonTooManyFiles: "Over the 100-file limit.",
  reasonOverSizeLimit: "Would push the batch over the 10 MB limit.",
  reasonUnsupported: "Not a .md or .txt file.",
  reasonBrokenHeader: "Its type: header is not one Clavis understands.",
  /* The duplicate reasons — which row of §4's table the pair is. */
  dupIdentical: "Same text as the existing document",
  dupDifferent: "Different text from the existing document",
  dupNotDocument: "Not a pair of documents — Replace is not offered",
  /* Who the duplicate is against (a live entry, or an earlier picked
     file with the same name). */
  duplicateOf: (name: string) => `a live “${name}”`,
  duplicatePicked: (name: string) => `an earlier picked “${name}”`,
  /* The choices on a duplicate row (§4's table). */
  choiceSkip: "Skip",
  choiceReplace: "Replace",
  choiceKeepBoth: "Keep both",
  /* The honest hints: keep-both's numbering (the recorded §213 edge — a
     picked file literally named "Name (2).md" beside "Name.md" lands as
     "Name (2) (2)"; the numbering itself is the visible truth), and
     replace's blast radius. */
  keepBothHint: "Keep both names the new one “name (2)”, “name (3)”…",
  replaceHint: "Replace changes only the document text and its updated time.",
  /* The apply-to-all pair (§4's "apply to all duplicates"). */
  forEvery: "For every duplicate:",
  /* The engine's limits, surfaced honestly (§4 rule 1). */
  limitsNote: "Up to 100 files, 10 MB in total.",
  /* The primary button, and the nothing-left line when every row is
     can't-import (the button stands disabled). */
  importN: (n: number) => `Import ${n} file${n === 1 ? "" : "s"}`,
  nothingImportable: "Nothing here can be imported.",
  /* The folder's action-card row (the desktop's right-click item). */
  contextImportFiles: "Import files…",
  /* After the apply: the summary toast (§5). */
  importedToast: (added: number, replaced: number, skipped: number) =>
    `Imported — added ${added}, replaced ${replaced}, skipped ${skipped}.`,
  /* A row's "as <name>" line when the entry the file becomes wears a
   * name different from the file's own (a .txt, or a Clavis header's
   * name). */
  entryAs: (name: string) => `as “${name}”`,
} as const;

/** The styled Markdown view (M2 — the desktop's markdown section,
 *  locales/en.ts:493 verbatim so the two apps agree word for word: the
 *  view pairs on the document screen and the editor sheet, the quiet
 *  front-matter box, the fenced code's own copy affordance, the
 *  no-network image stand-in). */
export const markdown = {
  /* The document screen's Preview | Source pair (the desktop side
     panel's pair — the mobile document screen's own view switch). */
  panelViewAria: "Document view",
  preview: "Preview",
  source: "Source",
  /* The editor sheet's Edit | Preview pair. */
  editorViewAria: "Editor view",
  edit: "Edit",
  /* Over-threshold documents open in Source/Edit with this affordance
     (§6: "above a tested size, open in Source with a 'Show preview'
     button" — the preview half of the switch, titled so). */
  showPreview: "Show preview",
  /* The quiet front-matter block (§6: "front matter as a quiet
     'Properties' block"). */
  properties: "Properties",
  /* The fenced code block's own copy affordance (§6). */
  copyCode: "Copy code",
  copiedCode: "Code copied",
  /* The no-network image stand-in (§6: "images show their alt text") —
     rendered as [image] or [image: alt]. */
  image: "image",
} as const;

/** The "Open in browser" affordance (desktop memberRow en.ts:300/307). */
export const openLink = {
  label: "Open this link in your browser",
  aria: (url: string) => `Open ${url} in your browser`,
} as const;

/** The rich-text document surfaces (A8; the desktop docPanel's rich bits,
 *  the richText toolbar, the docMode toggle, the strip pair — en.ts:136-147,
 *  314-359 verbatim). */
export const richDoc = {
  /* UX Round 6 (A5): richHint retired. */
  stripTitle: "Remove formatting?",
  stripBody: (name: string) =>
    `Switching “${name}” to plain text removes bold, italic, lists and alignment. The words stay.`,
  stripKeep: "Keep rich text",
  stripConfirm: "Remove formatting",
  richPlaceholder: "Write the document — formatting is kept…",
  copyFormatted: "Copy formatted",
  copyFormattedTitle: "Copy with styling (standard clipboard)",
  alignLeft: "Align left",
  alignCenter: "Align center",
  alignRight: "Align right",
  /* §178 U3: the collapsed align control — the single button opening the stack. */
  alignGroup: "Alignment",
  clearFormatting: "Clear formatting",
  toolbarAria: "Text formatting",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strikethrough: "Strikethrough",
  /* §178 U2: the highlighter run flag's control. */
  highlighter: "Highlight",
  bulletedList: "Bulleted list",
  numberedList: "Numbered list",
  undo: "Undo",
  redo: "Redo",
  docModeAria: "Editor mode",
  docModePlain: "Plain text",
  docModeRich: "Rich text",
} as const;

/* ── the bilingual round (§120): the locale-aware read seam ───────────────
 *
 * The English tables above stay the source of truth; `./strings-fa` is
 * their Widen-checked Farsi counterpart (a missing or extra key is a
 * compile error). `appStringsFor` assembles one table set per locale;
 * `useStrings()` reads the active set through the context (the spec §2
 * mechanical migration: `strings.x` → `t.x`), and `useLocale()` carries
 * the live choice + rtl flag for the surfaces that need more than words
 * (the Settings row, the bidi rule). Both contexts default to English so
 * provider-less renders — the node-pure suites — stay green. */

import {
  faDataTools,
  faDetail,
  faDocEditor,
  faDuplicate,
  faEditorDirty,
  faEditorFields,
  faEditorToasts,
  faIconPicker,
  faExportRows,
  faFavorites,
  faGroupPaste,
  faImportFiles,
  faFolderImport,
  faImportFlow,
  faLanding,
  faLibrary,
  faLoginEditor,
  faMarkdown,
  faNewMenu,
  faOpenLink,
  faPerf,
  faQuick,
  faRecentView,
  faResetData,
  faRichDoc,
  faSettingsContent,
  faSettingsLock,
  faSharedHome,
  faSharedSheets,
  faSharedTabs,
  faSortMenu,
  faCollapseMenu,
  faTabs,
  faTrashView,
  faTree,
  faVaults,
  faFolders,
} from "./strings-fa";

/** One table set: every surface the screens read, widened (the `as const`
 *  literals lift to their base so the Farsi set type-checks against it). */
export type AppStrings = {
  strings: Widen<typeof strings>;
  landing: Widen<typeof landing>;
  settingsLock: Widen<typeof settingsLock>;
  importFlow: Widen<typeof importFlow>;
  library: Widen<typeof library>;
  detail: Widen<typeof detail>;
  newMenu: Widen<typeof newMenu>;
  loginEditor: Widen<typeof loginEditor>;
  tree: Widen<typeof tree>;
  editorFields: Widen<typeof editorFields>;
  editorToasts: Widen<typeof editorToasts>;
  iconPicker: Widen<typeof iconPicker>;
  settingsContent: Widen<typeof settingsContent>;
  favorites: Widen<typeof favorites>;
  recentView: Widen<typeof recentView>;
  sortMenu: Widen<typeof sortMenu>;
  collapseMenu: Widen<typeof collapseMenu>;
  docEditor: Widen<typeof docEditor>;
  dataTools: Widen<typeof dataTools>;
  resetData: Widen<typeof resetData>;
  editorDirty: Widen<typeof editorDirty>;
  quick: Widen<typeof quick>;
  tabs: Widen<typeof tabs>;
  trashView: Widen<typeof trashView>;
  vaults: Widen<typeof vaults>;
  perf: Widen<typeof perf>;
  /* The W5 parity round's ten tables (§127's surfaces, v0.29.0). */
  sharedTabs: Widen<typeof sharedTabs>;
  sharedHome: Widen<typeof sharedHome>;
  sharedSheets: Widen<typeof sharedSheets>;
  folders: Widen<typeof folders>;
  duplicate: Widen<typeof duplicate>;
  groupPaste: Widen<typeof groupPaste>;
  exportRows: Widen<typeof exportRows>;
  importFiles: Widen<typeof importFiles>;
  folderImport: Widen<typeof folderImport>;
  markdown: Widen<typeof markdown>;
  openLink: Widen<typeof openLink>;
  richDoc: Widen<typeof richDoc>;
};

const appStringsEn: AppStrings = {
  strings,
  loginEditor,
  landing,
  settingsLock,
  importFlow,
  library,
  detail,
  newMenu,
  tree,
  editorFields,
  editorToasts,
  iconPicker,
  settingsContent,
  favorites,
  recentView,
  sortMenu,
  collapseMenu,
  docEditor,
  dataTools,
  resetData,
  editorDirty,
  quick,
  tabs,
  trashView,
  vaults,
  perf,
  sharedTabs,
  sharedHome,
  sharedSheets,
  folders,
  duplicate,
  groupPaste,
  exportRows,
  importFiles,
  folderImport,
  markdown,
  openLink,
  richDoc,
};

const appStringsFa: AppStrings = {
  strings: stringsFa,
  landing: faLanding,
  settingsLock: faSettingsLock,
  importFlow: faImportFlow,
  library: faLibrary,
  detail: faDetail,
  newMenu: faNewMenu,
  loginEditor: faLoginEditor,
  tree: faTree,
  editorFields: faEditorFields,
  editorToasts: faEditorToasts,
  iconPicker: faIconPicker,
  settingsContent: faSettingsContent,
  favorites: faFavorites,
  recentView: faRecentView,
  sortMenu: faSortMenu,
  collapseMenu: faCollapseMenu,
  docEditor: faDocEditor,
  dataTools: faDataTools,
  resetData: faResetData,
  editorDirty: faEditorDirty,
  quick: faQuick,
  tabs: faTabs,
  trashView: faTrashView,
  vaults: faVaults,
  perf: faPerf,
  sharedTabs: faSharedTabs,
  sharedHome: faSharedHome,
  sharedSheets: faSharedSheets,
  folders: faFolders,
  duplicate: faDuplicate,
  groupPaste: faGroupPaste,
  exportRows: faExportRows,
  importFiles: faImportFiles,
  folderImport: faFolderImport,
  markdown: faMarkdown,
  openLink: faOpenLink,
  richDoc: faRichDoc,
};

/** The active table set for a locale (the `locales` lookup's app half). */
export function appStringsFor(locale: Locale): AppStrings {
  return locale === "fa" ? appStringsFa : appStringsEn;
}

/** The strings context — the one read seam for every screen (§120 §2:
 *  `const t = useStrings()` … `t.detail.copy`). Defaults to English so
 *  provider-less renders (tests) see today's behavior. */
export const StringsContext = createContext<AppStrings>(appStringsEn);

export function useStrings(): AppStrings {
  return useContext(StringsContext);
}

/** The locale context — the live choice beside the theme (App.tsx holds
 *  the state): `locale`, the setter, the rtl flag, and `bootLocale` — the
 *  locale this process started with (App's first load), which the restart
 *  notice is honest about: mid-process flips re-render the words, but the
 *  mirrored layout waits for the restart. §139 A9 adds the numeral
 *  preference's live state beside it (fa-locale-only surface, default ON;
 *  the setter persists through locale.ts's SecureStore item). Defaults to
 *  en/rtl false/numerals on. */
export type LocaleState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  rtl: boolean;
  bootLocale: Locale;
  faNumerals: boolean;
  setFaNumerals: (on: boolean) => void;
};

export const LocaleContext = createContext<LocaleState>({
  locale: "en",
  setLocale: () => undefined,
  rtl: false,
  bootLocale: "en",
  faNumerals: true,
  setFaNumerals: () => undefined,
});

export function useLocale(): LocaleState {
  return useContext(LocaleContext);
}