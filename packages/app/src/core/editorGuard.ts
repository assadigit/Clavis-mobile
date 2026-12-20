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

/** The three-way per-item visibility control's levels (§59; "masked" is
 *  the form's name for the vault's absent/default level). */
export type VisibilityLevel = "masked" | "partial" | "full";

/** One custom-field row of the editor's draft (§59) — the raw name/value
 *  text, exactly as typed (the save payload trims names and drops
 *  fully-empty rows). */
export interface DraftField {
  readonly name: string;
  readonly value: string;
}

/** The editor's draft fields — one flat shape for all six targets. */
export interface EditorDraft {
  readonly name: string;
  /** §88: the owner-picked emoji ("" = none). */
  readonly icon: string;
  /** §135: the desktop-picked lucide name ("" = none — the icon twin). */
  readonly iconName: string;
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
  /** §59: the custom fields (editItem — fetched on demand with the value,
   *  T3; their values never ride the state snapshot). */
  readonly fields: ReadonlyArray<DraftField>;
  /** §59: the per-item visibility level ("masked" = the vault's absent). */
  readonly visibility: VisibilityLevel;
}

/** The row-shaped initial values of an EDIT target (LibraryRow's relevant
 * fields — structural, so the row type itself stays in libraryModel). */
export interface EditSource {
  readonly name: string;
  readonly icon: string;
  /** §135: the desktop-picked lucide name ("" = none). */
  readonly iconName: string;
  readonly key: string;
  readonly categoryId: string | null;
  readonly tags: ReadonlyArray<string>;
  readonly isSecret: boolean;
  readonly pinned: boolean;
  readonly note: string;
  /** §59: the row's visibility level ("" = masked — the vault's absent key). */
  readonly visibility: string;
}

/** The CREATE targets' start: everything empty, Secret ON (the editor's
 * own default), Pinned off, no folder, no fields, masked visibility. An
 * untouched create draft is CLEAN — closing a fresh New-item sheet the
 * owner just opened asks nothing. */
export function createDraft(): EditorDraft {
  return {
    name: "",
    icon: "",
    iconName: "",
    key: "",
    value: "",
    note: "",
    categoryId: null,
    tagsText: "",
    isSecret: true,
    pinned: false,
    fields: [],
    visibility: "masked",
  };
}

/** Edit item: the row's values + the once-per-mount fetched value AND
 * fields (T3 — the fetch grew in §59 to carry the custom fields; their
 * values never ride the state snapshot). The row's visibility maps to the
 * three-way level (absent/"" → "masked"). */
export function itemEditDraft(
  source: EditSource,
  fetchedValue: string,
  fetchedFields: ReadonlyArray<DraftField>,
): EditorDraft {
  return {
    name: source.name,
    icon: source.icon,
    iconName: source.iconName,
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
    fields: fetchedFields.map((f) => ({ name: f.name, value: f.value })),
    visibility: source.visibility === "partial" || source.visibility === "full" ? source.visibility : "masked",
  };
}

/** Edit group: the group's metadata only — key/value/note are item fields
 * (the group editor shows none of them; isSecret stays the editor's
 * non-item default so the dead field can never compute dirty — and §59's
 * fields/visibility follow the same dead-field discipline: a group has
 * neither). */
export function groupEditDraft(source: EditSource): EditorDraft {
  return {
    name: source.name,
    icon: source.icon,
    iconName: source.iconName,
    key: "",
    value: "",
    note: "",
    categoryId: source.categoryId,
    tagsText: source.tags.join(", "),
    isSecret: true,
    pinned: source.pinned,
    fields: [],
    visibility: "masked",
  };
}

/** Dirty = any field differs from the draft the sheet opened with. The
 * raw text is compared (not the trimmed save payload): a typed change is
 * a change, even when its trimmed form round-trips to the same save.
 * §59: fields compare by SEQUENCE EQUALITY (order matters — the same
 * rows in a different order is a different list); visibility by level. */
export function isDraftDirty(initial: EditorDraft, current: EditorDraft): boolean {
  return (
    initial.name !== current.name ||
    initial.icon !== current.icon ||
    initial.iconName !== current.iconName ||
    initial.key !== current.key ||
    initial.value !== current.value ||
    initial.note !== current.note ||
    initial.categoryId !== current.categoryId ||
    initial.tagsText !== current.tagsText ||
    initial.isSecret !== current.isSecret ||
    initial.pinned !== current.pinned ||
    initial.visibility !== current.visibility ||
    (initial.fields.length !== current.fields.length ||
      initial.fields.some((f, i) => f.name !== current.fields[i]?.name || f.value !== current.fields[i]?.value))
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
