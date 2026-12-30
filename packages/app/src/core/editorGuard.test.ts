/**
 * §114 suite — the editor's dirty-close guard (Roadmap Phase 2 session 3:
 * "the guard's state machine gets its tests" — the roadmap's own line).
 * Node-pure under the D36 discipline (no React Native imports — the sheet
 * is source-scanned where the wiring must be pinned), the settingsData
 * pattern:
 *
 * 1. THE MACHINE (core/editorGuard.ts, pure): the three draft constructors
 *    (the create targets' clean start; the item edit seeded from the row +
 *    the fetched value — PINNED FROM THE ROW, the §113 bug the guard
 *    exposed: the switch was seeded only for editGroup, so editing a pinned
 *    item silently unpinned it on save; the group edit's metadata-only
 *    draft with the item fields neutralized so the dead fields can never
 *    compute dirty).
 * 2. THE STATE MACHINE: the four legal transitions; every illegal event
 *    (a discard with no dialog, a requestClose while the dialog is up, a
 *    keepEditing from the resting state, anything after closing) leaves
 *    the state unchanged — nothing may surprise-close the editor.
 * 3. DIRTY: untouched is clean (an untouched create asks nothing); every
 *    field changed is dirty, one at a time.
 * 4. WIRING (source scan): every close path funnels through requestClose
 *    (the Cancel button, the Modal's own back channel), the closing effect
 *    fires the parent's onClose, and the stacked dialog carries the §8.2
 *    title + the desktop's sentences.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  createDraft,
  groupEditDraft,
  isDraftDirty,
  itemEditDraft,
  nextGuardState,
  type EditSource,
} from "./editorGuard";

/* ── fixtures ────────────────────────────────────────────────────────────── */

/** A row-shaped source in the Library model's own shape. */
function row(over: Partial<EditSource> = {}): EditSource {
  return {
    name: "GitHub token",
    icon: "",
    iconName: "",
    key: "GITHUB_TOKEN",
    categoryId: "cat-1",
    tags: ["deploy", "work"],
    isSecret: true,
    pinned: false,
    note: "the deploy token",
    visibility: "",
    ...over,
  };
}

/* ── 1. the draft constructors ───────────────────────────────────────────── */

describe("§114 the draft constructors", () => {
  it("createDraft: everything empty, Secret ON, unpinned — an untouched create is clean", () => {
    const d = createDraft();
    expect(d).toEqual({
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
      /* §139 A4: the create default is FULL — "by default nothing is
       * secret, so show all of it, only redact it when user turned on a
       * toggle" (the Secret toggle stays the independent redaction path). */
      visibility: "full",
    });
    expect(isDraftDirty(d, d)).toBe(false);
  });

  it("itemEditDraft seeds every field from the row + the fetched value (T3)", () => {
    const d = itemEditDraft(row(), "the secret value", [
      { name: "City", value: "Tehran" },
    ]);
    expect(d.name).toBe("GitHub token");
    expect(d.key).toBe("GITHUB_TOKEN");
    expect(d.value).toBe("the secret value");
    expect(d.note).toBe("the deploy token");
    expect(d.categoryId).toBe("cat-1");
    expect(d.tagsText).toBe("deploy, work");
    expect(d.isSecret).toBe(true);
    expect(d.fields).toEqual([{ name: "City", value: "Tehran" }]);
    // §139 A4: the row() fixture's visibility is absent → the control
    // seeds the level the phone READS (full under the flip).
    expect(d.visibility).toBe("full");
  });

  it("itemEditDraft seeds PINNED FROM THE ROW (the §113 bug the guard exposed)", () => {
    // The pre-guard editor seeded pinned only for editGroup: editing a
    // pinned item showed Pinned OFF and saving silently unpinned it.
    expect(itemEditDraft(row({ pinned: true }), "", []).pinned).toBe(true);
    expect(itemEditDraft(row({ pinned: false }), "", []).pinned).toBe(false);
  });

  it("itemEditDraft maps the row's visibility to the level the phone READS (§59 + §139 A4)", () => {
    expect(itemEditDraft(row({ visibility: "partial" }), "", []).visibility).toBe("partial");
    expect(itemEditDraft(row({ visibility: "full" }), "", []).visibility).toBe("full");
    // §139 A4: the spelled masked level stays itself.
    expect(itemEditDraft(row({ visibility: "masked" }), "", []).visibility).toBe("masked");
    // §139 A4 THE FLIP: absent/junk → "full" — under the flip absent READS
    // full, the control shows the truth, and an untouched edit-save
    // writes "full" (read-preserving; the reverse mapping would silently
    // REDACT an open item on any unrelated edit-save — the trap's mirror).
    expect(itemEditDraft(row({ visibility: "" }), "", []).visibility).toBe("full");
    expect(itemEditDraft(row({ visibility: "weird" }), "", []).visibility).toBe("full");
  });

  it("groupEditDraft carries the group's metadata only — the item fields neutralized", () => {
    const d = groupEditDraft(row({ name: "Deploy set", key: "SHOULD_NOT_SEED", note: "no", pinned: true }));
    expect(d.name).toBe("Deploy set");
    expect(d.icon).toBe("");
    expect(d.key).toBe(""); // groups have no key field
    expect(d.value).toBe(""); // and no value
    expect(d.note).toBe(""); // and no note
    expect(d.categoryId).toBe("cat-1");
    expect(d.tagsText).toBe("deploy, work");
    expect(d.pinned).toBe(true);
    expect(d.isSecret).toBe(true); // the editor's non-item default — never dirty
    expect(d.fields).toEqual([]); // §59: groups have no fields — never dirty
    expect(d.visibility).toBe("masked");
  });
});

/* ── 2. the state machine (the roadmap's own line) ─────────────────────── */

describe("§114 the guard's state machine", () => {
  it("a clean requestClose closes directly (the desktop §53 rule)", () => {
    expect(nextGuardState("editing", { type: "requestClose", dirty: false })).toBe("closing");
  });

  it("a dirty requestClose asks first", () => {
    expect(nextGuardState("editing", { type: "requestClose", dirty: true })).toBe("confirming");
  });

  it("Keep editing returns to the editor", () => {
    expect(nextGuardState("confirming", { type: "keepEditing" })).toBe("editing");
  });

  it("Discard accepts the close", () => {
    expect(nextGuardState("confirming", { type: "discard" })).toBe("closing");
  });

  it("illegal events never surprise-close the editor", () => {
    // A discard with no dialog up (cannot happen — the buttons only render
    // in confirming) must not close anything.
    expect(nextGuardState("editing", { type: "discard" })).toBe("editing");
    // A stray keepEditing from the resting state is a no-op.
    expect(nextGuardState("editing", { type: "keepEditing" })).toBe("editing");
    // A second requestClose while the dialog is up (the scrim covers the
    // editor, but if one arrived) must not skip the question.
    expect(nextGuardState("confirming", { type: "requestClose", dirty: true })).toBe("confirming");
    expect(nextGuardState("confirming", { type: "requestClose", dirty: false })).toBe("confirming");
    // Closing is terminal — the parent unmounts the sheet.
    expect(nextGuardState("closing", { type: "requestClose", dirty: false })).toBe("closing");
    expect(nextGuardState("closing", { type: "keepEditing" })).toBe("closing");
    expect(nextGuardState("closing", { type: "discard" })).toBe("closing");
  });
});

/* ── 3. the dirty computation ───────────────────────────────────────────── */

describe("§114 isDraftDirty — every field, one at a time", () => {
  const base = itemEditDraft(row(), "the secret value", [{ name: "City", value: "Tehran" }]);

  it("every field changed alone dirties the draft", () => {
    const changes: ReadonlyArray<Partial<typeof base>> = [
      { name: "Renamed" },
      { icon: "🔑" },
      { key: "OTHER" },
      { value: "another value" },
      { note: "a new note" },
      { categoryId: "cat-2" },
      { categoryId: null },
      { tagsText: "deploy" },
      { isSecret: false },
      { pinned: true },
      { visibility: "partial" }, // §59 (base reads full — the A4 mapping)
      { visibility: "masked" }, // §139 A4: the spelled level (base reads full)
    ];
    for (const change of changes) {
      expect(isDraftDirty(base, { ...base, ...change })).toBe(true);
    }
    // The untouched draft is clean.
    expect(isDraftDirty(base, base)).toBe(false);
  });

  it("§59: fields compare by SEQUENCE EQUALITY — order matters, edits and row changes dirty, reorder dirties", () => {
    // Editing a row's value.
    expect(
      isDraftDirty(base, { ...base, fields: [{ name: "City", value: "Shiraz" }] }),
    ).toBe(true);
    // Adding a row.
    expect(
      isDraftDirty(base, { ...base, fields: [{ name: "City", value: "Tehran" }, { name: "PIN", value: "1234" }] }),
    ).toBe(true);
    // Removing the row (an untouched empty-fields draft stays clean below).
    expect(isDraftDirty(base, { ...base, fields: [] })).toBe(true);
    // The same rows in a DIFFERENT order is a different list.
    const two = itemEditDraft(row(), "v", [
      { name: "A", value: "1" },
      { name: "B", value: "2" },
    ]);
    expect(
      isDraftDirty(two, {
        ...two,
        fields: [
          { name: "B", value: "2" },
          { name: "A", value: "1" },
        ],
      }),
    ).toBe(true);
    // An identical copy (new array identity, same sequence) stays clean —
    // the comparison is by value, not reference.
    expect(
      isDraftDirty(two, {
        ...two,
        fields: [
          { name: "A", value: "1" },
          { name: "B", value: "2" },
        ],
      }),
    ).toBe(false);
  });

  it("an untouched create draft is clean — a fresh New-item sheet asks nothing", () => {
    const fresh = createDraft();
    expect(isDraftDirty(fresh, fresh)).toBe(false);
    // Typing anything asks.
    expect(isDraftDirty(fresh, { ...fresh, name: "x" })).toBe(true);
    // Toggling Secret alone asks (the field was changed, value or no value).
    expect(isDraftDirty(fresh, { ...fresh, isSecret: false })).toBe(true);
    // §59: adding a field row or switching the level asks (§139 A4: the
    // create default is "full", so "masked" is now the dirty switch).
    expect(isDraftDirty(fresh, { ...fresh, fields: [{ name: "", value: "" }] })).toBe(true);
    expect(isDraftDirty(fresh, { ...fresh, visibility: "masked" })).toBe(true);
  });

  it("an untouched edit draft is clean — opening a pinned item does not ask", () => {
    const pinned = itemEditDraft(row({ pinned: true }), "v", []);
    expect(isDraftDirty(pinned, pinned)).toBe(false);
  });

  it("raw text is compared, not the trimmed save payload", () => {
    // "GitHub token " with a trailing space trims to the same save, but the
    // draft the owner sees HAS changed — the guard asks.
    expect(isDraftDirty(base, { ...base, name: `${base.name} ` })).toBe(true);
  });
});

/* ── 4. the wiring (source scans) ───────────────────────────────────────── */

function src(file: string): string {
  return readFileSync(join(__dirname, "..", file), "utf8");
}

describe("§114 the EditorSheet wiring (source scan)", () => {
  const ui = src("ui/EditorSheet.tsx");

  it("every close path funnels through requestClose (the desktop §53 rule)", () => {
    // The Modal's own back channel (system back)… docs/picker/SPEC.md
    // (§3) re-aim: with the picker sheet open, Back closes the SHEET only;
    // with it closed the back channel still funnels through requestClose —
    // the editor's close paths are unchanged.
    expect(ui).toContain("if (picker !== null) {\n          setPicker(null);\n          return;\n        }\n        requestClose();");
    // …and the Cancel button — the only two close paths the sheet has.
    expect(ui).not.toContain("onPress={onClose}");
    expect(ui).toContain("onPress={requestClose}");
  });

  it("the closing effect fires the parent's close exactly once", () => {
    expect(ui).toContain('if (guard === "closing")');
    expect(ui).toContain("onClose();");
  });

  it("the stacked dialog carries the §8.2 title + the desktop's sentences", () => {
    expect(ui).toContain("t.strings.editor.dirtyCloseTitle");
    expect(ui).toContain("cancelLabel={t.editorDirty.keepEditing}");
    expect(ui).toContain("confirmLabel={t.editorDirty.discard}");
    expect(ui).toContain("t.editorDirty.body(name.trim() !== \"\" ? name.trim() : title)");
    // The dialog's own back/scrim = Keep editing (ConfirmDialog's onCancel).
    expect(ui).toContain('nextGuardState(g, { type: "keepEditing" })');
    expect(ui).toContain('nextGuardState(g, { type: "discard" })');
  });

  it("the dirty computation rides the pure machine (initial + live draft)", () => {
    expect(ui).toContain("isDraftDirty(initial, draft)");
    expect(ui).toContain('nextGuardState(g, { type: "requestClose"');
    // The seeds are the machine's own constructors — one source of truth.
    expect(ui).toContain("itemEditDraft(target.row, fetched, fetchedFields)");
    expect(ui).toContain("groupEditDraft(target.row)");
    expect(ui).toContain("return createDraft();");
  });

  it("the once-per-mount value fetch stays (T3) — inside the initial memo", () => {
    expect(ui).toContain('dispatch("getValue", { id: target.row.id })');
    // The initial draft memo carries it; the value field seeds from it
    // (§137 M2: the restoreDraft wins over the initial when a cold-boot
    // snapshot is in flight — the persisted typed state is exactly what
    // must come back; absent a restore, the initial seeds as ever).
    expect(ui).toContain("useState(() => restoreDraft?.value ?? initial.value)");
    expect(ui).toContain("useState(() => restoreDraft?.pinned ?? initial.pinned)");
  });

  it("§59 + §139 A4: the Custom fields section + the three-way control are wired", () => {
    // The fields section renders the rows with add/remove affordances…
    expect(ui).toContain("t.editorFields.customFields");
    expect(ui).toContain("t.editorFields.addField");
    // …the save payload trims names, drops empty rows, and SPELLS the
    // masked level (§139 A4's trap fix — the pre-flip "" write would
    // silently display a Masked save as Full under the absent=full read).
    expect(ui).toContain("fieldsPayload");
    expect(ui).toContain('visibility === "masked" ? "masked" : visibility');
    // …the three-way control is a radiogroup of three levels.
    expect(ui).toContain('accessibilityRole="radio"');
    expect(ui).toContain('level: "masked"');
    expect(ui).toContain('level: "partial"');
    expect(ui).toContain('level: "full"');
  });
});

describe("§122 the EditorSheet restructure (source scan)", () => {
  const ui = src("ui/EditorSheet.tsx");

  it("the primary form is Item name + Item content (the owner's two)", () => {
    expect(ui).toContain("t.editorFields.nameItem");
    expect(ui).toContain("t.editorFields.value");
    expect(ui).toContain("t.editorFields.valuePlaceholder");
  });

  it("the Key field is retired; the stored key rides the save verbatim", () => {
    expect(ui).not.toContain("t.editorFields.key");
    expect(ui).not.toContain("setKey");
    expect(ui).not.toContain("key.trim()");
    expect(ui).toContain("key: initial.key");
  });

  it("the note hides behind the sticky-note icon (expandable)", () => {
    expect(ui).toContain("IcStickyNote");
    expect(ui).toContain("setNoteOpen");
    expect(ui).toContain("accessibilityState={{ expanded: noteOpen }}");
    // An existing note opens expanded (never hidden behind the icon) —
    // §137 M2: a RESTORED note follows its own persisted text (the
    // restored state, not the row's stale one).
    expect(ui).toContain("(restoreDraft?.note ?? initial.note) !== \"\"");
  });

  it("Advanced options collapses the icon, category and tags behind one toggle", () => {
    expect(ui).toContain("t.editorFields.advanced");
    expect(ui).toContain("setAdvancedOpen");
    expect(ui).toContain("accessibilityState={{ expanded: advancedOpen }}");
  });

  it("the generous foot: the visibility block clears the screen edge", () => {
    expect(ui).toContain("paddingBottom: 64");
  });
});

describe("§126 W1 the per-target placeholders (source scan)", () => {
  const ui = src("ui/EditorSheet.tsx");

  it("the name field's placeholder is selected per target, never the bare key", () => {
    // The three-way selection: folder → the plain restate, item → the
    // example default, group → the credentials example.
    expect(ui).toContain("const namePlaceholder = isFolder");
    expect(ui).toContain("t.editorFields.namePlaceholderFolder");
    expect(ui).toContain("t.editorFields.namePlaceholderGroup");
    expect(ui).toContain("t.editorFields.namePlaceholder");
    expect(ui).toContain("placeholder={namePlaceholder}");
    // The one-string-serves-three-editors bug is dead: the name input
    // never reads the shared key directly.
    expect(ui).not.toContain("placeholder={t.editorFields.namePlaceholder}");
  });
});
