/**
 * CLAVIS — every UI string (SPEC §8.2 key table; D38/D47). Harvested from
 * the desktop v1.16.0 frontend: its messages.ts voice module verbatim for
 * the copy/document feedback strings, plus the inline canonical strings the
 * spec table pins (managers, editors, settings, trash, shared modals).
 *
 * Core error strings are NOT UI strings (§8.1, D38): they are parity
 * constants in packages/core (01-ANALYSIS §3), pinned by service.test.ts —
 * never reworded, never localized, never wrapped. The two §8.2 rows marked
 * "core constant" are therefore deliberately absent here: `banner.readOnly`
 * surfaces the store's `readOnlyReason` as-is, and `errors.generic` passes
 * the per-action `error` strings through unwrapped.
 *
 * Conventions carried from the desktop's messages.ts: toast sentences end
 * with a period; the in-row copy glyph is a label, not a sentence; quoted
 * names use curly quotes; pluralization is part of the string (functions).
 * Keys map 1:1 to the §8.2 table; a three-segment key whose middle segment
 * is also a leaf flattens into camelCase (`nothing.selected.body` →
 * `nothing.selectedBody`).
 */
export const strings = {
  /* ---- empty & first-run states (§5.11) ---- */
  welcome: {
    title: "Welcome to Clavis",
    /** Mobile wording (D16): the desktop says "Press Ctrl+N to add your first item." */
    emptyHint: "Nothing here yet. Tap Add to add your first item.",
  },
  nothing: {
    selected: "Nothing selected",
    selectedBody: "Pick an entry from the list to see it here.",
  },
  search: {
    /* UX Round 6 (A10 mirror, the owner's round-close answer #6): the
     * placeholder goes plain "Search" (the desktop §163 twin's shape:
     * the aria keeps its descriptive sentence; the icon picker and the
     * scoped siblings keep their own words). */
    placeholder: "Search",
    ariaLabel: "Search Clavis",
    /** Mobile wording (D16): the desktop says "Press Enter to create …". */
    noResults: (query: string) => `Nothing found. Tap Add to create “${query}”.`,
    /* The 2027-01-01 round (the owner's order: "when you search in the
     * search field, a small X must appear, so user can click it and
     * search field be deleted"): the clear affordance's a11y label —
     * the button itself lives in the two search seats (the library's
     * main field and the icon picker's box, which keeps its own
     * iconPicker.clearSearch twin of this sentence). */
    clear: "Clear search",
    /* The eleven asks A2: the §126 scope keys (scopeFull/scopeMetadata)
     * are RETIRED — the hint squeezed the search box on both surfaces; the
     * scope stays visible in Settings beside its own toggle. Removals are
     * paired: the fa twin is gone from locales/fa.ts the same way. */
  },

  /* ---- copy feedback (the desktop messages.ts voice, §5.4) ---- */
  copy: {
    copied: "Copied.",
    copiedLines: (n: number) => `Copied ${n} ${n === 1 ? "line" : "lines"}.`,
    copiedEntry: (name: string) => `Copied ${name}.`,
    copiedEntryLines: (name: string, n: number) => `Copied ${n} ${n === 1 ? "line" : "lines"} — ${name}.`,
    failed: "Could not copy that value. Try again.",
    /** Shown after copying something that contains a secret. */
    copiedSecretNote: "Copied — kept out of clipboard history.",
    label: "Copied",
    labelLines: (n: number) => `Copied ${n} ${n === 1 ? "line" : "lines"}`,
    formatted: "Formatted copy ready — paste keeps the styling.",
    formattedFallback: "Formatted copy is unavailable here — copied the plain text instead.",
  },

  /* ---- export (§5.8; plaintextWarning shown before the share sheet, §5.8.4) ---- */
  export: {
    saved: (path: string) => `Saved: ${path}`,
    failed: "The export was not saved.",
    plaintextWarning:
      "Exported files contain your real secrets in plain text. Keep them out of project folders you commit to Git.",
  },

  /* ---- whole-document groups (v1.5.0 §40) & rich text (v1.15.0 §57) ---- */
  doc: {
    stats: (chars: number, lines: number) =>
      `${chars.toLocaleString()} ${chars === 1 ? "character" : "characters"} · ${lines.toLocaleString()} ${lines === 1 ? "line" : "lines"}`,
    created: (name: string) => `Group “${name}” added with the whole document.`,
    saved: (name: string) => `Document updated — “${name}”.`,
    emptyWarning: "The document is empty — paste the whole file first.",
    /* UX Round 6 (A5): richHint retired — the sentence dies at both render
     * spots (EntryDetail's rich note + DocumentEditorSheet's hint row). */
    stripTitle: "Remove formatting?",
    stripBody: (name: string) =>
      `Switching “${name}” to plain text removes bold, italic, lists and alignment. The words stay.`,
    stripKeep: "Keep rich text",
    stripConfirm: "Remove formatting",
  },

  /* ---- manual-copy fallback (the OS blocked the automatic copy) ---- */
  manualCopy: {
    title: "Copy manually",
    hint:
      "Automatic copying was blocked. The content below is already selected — press Ctrl+C (⌘C on Mac) to copy it, then paste it where you need it.",
  },

  /* ---- groups, trash, undo (§5.7) ---- */
  item: {
    addedToGroup: (name: string) => `Added “${name}” to this group.`,
  },
  group: {
    copyAllMarkdown: "Copy all as markdown",
  },
  trash: {
    restored: (name: string) => `Restored “${name}”.`,
    purged: (name: string) => `Deleted “${name}” forever.`,
    emptied: "Trash emptied.",
  },
  undo: {
    /** The delete toast (§5.7): sentence + action label, 8 s. */
    toast: (name: string) => ({
      message: `Deleted “${name}”.`,
      action: "Undo",
    }),
  },

  /* ---- shared items (§5.6 — the three-button sheets keep these exact strings) ---- */
  shared: {
    edit: {
      everywhere: (n: number) => `Update everywhere (${n} groups)`,
      onlyThisGroup: "Only for this group",
    },
    delete: {
      everywhere: (n: number) => `Delete everywhere (${n} groups)`,
    },
    tab: "Shared",
  },

  /* ---- editors (§5.5) ---- */
  editor: {
    dirtyCloseTitle: "Discard changes?",
    save: "Save",
    cancel: "Cancel",
  },

  /* ---- load failure (§5.11) ---- */
  load: {
    failed: "Clavis could not load your data",
    failedShort: "Couldn’t load your Clavis data",
    retry: "Try again",
  },

  /* ---- the lock (§6.1) — mobile-only surfaces ---- */
  lock: {
    title: "Clavis is locked",
    unlock: "Unlock",
  },
  keyloss: {
    title: "Clavis can’t unlock this vault on this device",
    body:
      "The key was invalidated (for example by re-enrolling biometrics). The encrypted vault is still on this device, but it can only be opened with a backup you exported earlier.",
    newVault: "Start a new vault",
    import: "Import a backup",
  },

  /* ---- settings (§5.9; labels per D15/§5.9) ---- */
  settings: {
    darkMode: "Dark mode",
    showLast4: "Show last 4 characters",
    dataTools: "Data tools",
    backups: "Backups",
    about: "About",
    reset: {
      title: "Start from scratch",
      /** The desktop confirmation modal's warning (reset-data.tsx, desktop D§47). */
      confirm: "This cannot be undone. If you might want anything back, export a backup first.",
    },
  },

  /* ---- import conflicts (§5.8.2) ---- */
  import: {
    reuse: "Reuse existing",
    keepBoth: "Keep both",
    /** The conflict-list reason labels, keyed by the core's ImportConflict reason. */
    conflictReasons: {
      key: "same key as",
      name: "same name as",
    },
  },
} as const;


/* ── the bilingual round (§120/D65): the locale pair ─────────────────── */

export type Locale = "en" | "fa";

export { fa, type Widen } from "./locales/fa";

/** The active-locale lookup table. `en` is the source-of-truth table; `fa`
 *  is the widened-structural counterpart (type-checked key-for-key). */
import { fa as faTable } from "./locales/fa";
import type { Widen } from "./locales/fa";
export const locales: Record<Locale, Widen<typeof strings>> = { en: strings, fa: faTable };
