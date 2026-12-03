/**
 * The editor's dirty-close guard (§114, Roadmap Phase 2 session 3 — the
 * desktop §53 guard, mobile-shaped): every close path of EditorSheet (the
 * Cancel button, system back) funnels through one requestClose — a DIRTY
 * draft opens the small "Discard changes?" confirm (Keep editing / Discard
 * changes) stacked on top; a CLEAN draft closes directly. The §8.2 title
 * `editor.dirtyCloseTitle` ("Discard changes?") rides @clavis/strings;
 * the body + buttons are the desktop's sentences verbatim.
 *
 * Node-pure under the D36 discipline (no React Native imports — the same
 * discipline as libraryModel/quickSheetModel; EditorSheet is source-scanned
 * where the wiring must be pinned, editorGuard.test.ts).
 *
 * One deliberate deviation from the desktop's letter, recorded in
 * DECISIONS §114: the desktop's guard closes directly in READ-ONLY editors
 * because the desktop disables every field there (a dirty draft is
 * impossible by construction); this app's read-only story is
 * dispatch-refusal, its editor fields stay editable, so a read-only draft
 * CAN be dirty — the guard asks there too. Asking costs a tap; losing a
 * typed draft costs the work.
 */

/* ── the draft ──────────────────────────────────────────────────────────── */

/** The editor's draft fields — one flat shape for all six targets. */
export interface EditorDraft {
  readonly name: string;
  /** §88: the owner-picked emoji ("" = none). */
  readonly icon: string;
  /** Item-only ("" when the target has no key field). */
  readonly key: string;
  /** The item's value (editItem only — fetched on demand, T3). */
  readonly value: string;
  /** Item-only. */
  readonly note: string;
  readonly categoryId: string | null;
  /** The raw comma-separated text (the editor's own field). */
  readonly tagsText: string;
  readonly isSecret: boolean;
  readonly pinned: boolean;
}

/** The row-shaped initial values of an EDIT target (LibraryRow's relevant
 * fields — structural, so the row type itself stays in libraryModel). */
export interface EditSource {
  readonly name: string;
  readonly icon: string;
  readonly key: string;
  readonly categoryId: string | null;
  readonly tags: ReadonlyArray<string>;
  readonly isSecret: boolean;
  readonly pinned: boolean;
  readonly note: string;
}

/** The CREATE targets' start: everything empty, Secret ON (the editor's
 * own default), Pinned off, no folder. An untouched create draft is CLEAN
 * — closing a fresh New-item sheet the owner just opened asks nothing. */
export function createDraft(): EditorDraft {
  return {
    name: "",
    icon: "",
    key: "",
    value: "",
    note: "",
    categoryId: null,
    tagsText: "",
    isSecret: true,
    pinned: false,
  };
}

/** Edit item: the row's values + the once-per-mount fetched value (T3). */
export function itemEditDraft(source: EditSource, fetchedValue: string): EditorDraft {
  return {
    name: source.name,
    icon: source.icon,
    key: source.key,
    value: fetchedValue,
    note: source.note,
    categoryId: source.categoryId,
    tagsText: source.tags.join(", "),
    isSecret: source.isSecret,
    /* §114 (the fix the guard exposed): an item's Pinned switch is seeded
     * from the ROW — it was seeded only for editGroup (§113's extraction
     * missed editItem), so editing a pinned item silently unpinned it on
     * save, and an untouched pinned item computed dirty on open. */
    pinned: source.pinned,
  };
}

/** Edit group: the group's metadata only — key/value/note are item fields
 * (the group editor shows none of them; isSecret stays the editor's
 * non-item default so the dead field can never compute dirty). */
export function groupEditDraft(source: EditSource): EditorDraft {
  return {
    name: source.name,
    icon: source.icon,
    key: "",
    value: "",
    note: "",
    categoryId: source.categoryId,
    tagsText: source.tags.join(", "),
    isSecret: true,
    pinned: source.pinned,
  };
}

/** Dirty = any field differs from the draft the sheet opened with. The
 * raw text is compared (not the trimmed save payload): a typed change is
 * a change, even when its trimmed form round-trips to the same save. */
export function isDraftDirty(initial: EditorDraft, current: EditorDraft): boolean {
  return (
    initial.name !== current.name ||
    initial.icon !== current.icon ||
    initial.key !== current.key ||
    initial.value !== current.value ||
    initial.note !== current.note ||
    initial.categoryId !== current.categoryId ||
    initial.tagsText !== current.tagsText ||
    initial.isSecret !== current.isSecret ||
    initial.pinned !== current.pinned
  );
}

/* ── the state machine (the roadmap's own line: it gets its tests) ─────── */

/**
 * The guard's three states:
 * - "editing"    the sheet is up, no guard shown (the resting state);
 * - "confirming" the "Discard changes?" dialog is stacked on top;
 * - "closing"    a close was accepted — the sheet's effect fires onClose.
 */
export type GuardState = "editing" | "confirming" | "closing";

export type GuardEvent =
  /** Every close path lands here (the Cancel button, system back). */
  | { readonly type: "requestClose"; readonly dirty: boolean }
  /** The dialog's "Keep editing" (also the scrim tap / back on the dialog). */
  | { readonly type: "keepEditing" }
  /** The dialog's "Discard changes". */
  | { readonly type: "discard" };

/** The legal transitions, everything else unchanged (an event that cannot
 * happen in its state — a discard with no dialog, a requestClose while
 * the dialog is already up — must never surprise-close the editor). */
export function nextGuardState(state: GuardState, event: GuardEvent): GuardState {
  switch (state) {
    case "editing":
      if (event.type === "requestClose") {
        // The desktop §53 rule: a clean draft closes directly; a dirty
        // draft asks first.
        return event.dirty ? "confirming" : "closing";
      }
      return state;
    case "confirming":
      if (event.type === "keepEditing") {
        return "editing";
      }
      if (event.type === "discard") {
        return "closing";
      }
      return state;
    case "closing":
      return state;
  }
}
