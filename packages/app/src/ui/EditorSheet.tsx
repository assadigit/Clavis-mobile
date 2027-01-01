/**
 * The editor suite (§86, Build Session 10 — the v0.8.0 device report:
 * "there is no + button to add new items" + "make option to build on top of
 * an import, for example creating new folders, new items, etc."). Until this
 * slice an imported vault could only shrink — the vault can now GAIN content
 * on-device, exactly the desktop's editor DNA (item-editor.tsx's field set,
 * quick-add's group member form, the category tree's folder creation).
 *
 * One full-screen RN Modal, six targets:
 *   newItem / editItem    the item editor (Name, Key, Value, Note, Category,
 *                         Tags, Secret, Pinned — the desktop's field set)
 *   newGroup / editGroup  the group editor (Name, Category, Tags, Pinned;
 *                         document groups edit their metadata — the document
 *                         text itself is §40's own surface, later)
 *   newMember             the group view's quick "add an item to THIS group"
 *                         (createItemInGroup — one atomic action, the group
 *                         membership can never dangle)
 *   newFolder             a category (createCategory; also reachable inline
 *                         from the Category picker while editing)
 *
 * T3 stays intact: the only value that crosses into the UI is the item being
 * EDITED, fetched on demand (getValue) and dying with the sheet; creates
 * receive their value from the field the owner just typed. Saves go through
 * the service dispatch (§9.2) — the core validates (empty names, duplicate
 * keys) and its error string renders verbatim under the header.
 *
 * §114 (Roadmap Phase 2 session 3): the DIRTY-CLOSE GUARD — every close
 * path (the Cancel button, system back) funnels through one requestClose:
 * a dirty draft opens the small "Discard changes?" confirm (Keep editing /
 * Discard changes — the §8.2 title + the desktop §53's sentences), a clean
 * draft closes directly. The machine is core/editorGuard.ts (tested there);
 * the once-per-mount getValue fetch (T3) now also seeds the guard's initial
 * snapshot, and the Pinned switch seeds from the row for editItem too (the
 * §113 extraction had seeded it for editGroup only — editing a pinned item
 * silently unpinned it on save, and the guard would have asked on an
 * untouched pinned item forever after).
 *
 * §81 discipline: accessibilityRole button/header/alert only. Tokens only.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { DocumentPlainText, IsRichDocument, ParseCredentialBlock, RichSentinel } from "@clavis/core";
import {
  htmlFromRichDoc,
  plainToRich,
  richHasFormatting,
  sanitizeRichHtml,
} from "@clavis/core/src/store/richtext-sanitize";
import { RichDocEditor } from "./RichDocEditor";
import { ConfirmDialog } from "./ConfirmDialog";
import { IconPickerSheet } from "./IconPickerSheet";
import { StatusBar } from "expo-status-bar";
import { EnvPastePreview } from "./EnvPastePreview";
import { mapTypedDigits } from "../core/farsiDigits";
import type { LibraryCategory, LibraryRow } from "../core/libraryModel";
import {
  createDraft,
  groupEditDraft,
  isDraftDirty,
  itemEditDraft,
  nextGuardState,
  type DraftField,
  type EditorDraft,
  type GuardState,
  type VisibilityLevel,
} from "../core/editorGuard";
import { registerDraftReporter } from "../core/uiState";
import { CompactCopyButton } from "./CompactCopyButton";
import { runCopyText } from "../core/copyTextRun";
import type { DispatchFn } from "./EntryDetail";
import { EntryTile } from "./TypeGlyph";
import { IcCheck, IcChevronDown, IcChevronLeft, IcChevronRight, IcFileText, IcKey, IcPencil, IcPlus, IcStickyNote, IcX } from "./icons";
import { TokenSwitch } from "./TokenSwitch";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";
import { createdFrom, createdKindOf, type Created } from "../core/created";
import { useSpawnFocus } from "./useSpawnFocus";

/* ── the targets ────────────────────────────────────────────────────────── */

export type EditorTarget =
  | { readonly mode: "newItem" }
  | { readonly mode: "editItem"; readonly row: LibraryRow }
  | { readonly mode: "newGroup" }
  | { readonly mode: "editGroup"; readonly row: LibraryRow }
  | { readonly mode: "newMember"; readonly groupId: string }
  | { readonly mode: "newFolder" }
  /* UX Round 17 (§194 ask 4): the folder's own editor — the pressable
   * header tile (the icon pair), the name field, nothing else. Saves
   * through renameCategory + setCategoryIcon (one Save). */
  | { readonly mode: "editCategory"; readonly categoryId: string }
  /* §180 ask 9: routed by the shell to LoginSheet — this sheet never
   * mounts for it (the mode rides the type so every onOpenEditor seam
   * speaks the same union). */
  | { readonly mode: "newLogin" };

export interface EditorSheetProps {
  target: EditorTarget;
  categories: ReadonlyArray<LibraryCategory>;
  dispatch: DispatchFn;
  /** §137 M2: the cold-boot restore's seed — the persisted draft's
   *  CURRENT state (the sheet's fields seed from it instead of the
   *  row-derived initial; the initial itself stays the normal
   *  construction, so the dirty-close guard compares against the row as
   *  if the sheet had just opened on it). Null/absent = the normal mount
   *  (every editor the user opens in a live session). */
  restoreDraft?: EditorDraft | null;
  /** §137 M2: fired by the sheet's FIRST mount — the caller spends its
   *  one-shot restore (a later editor open never re-seeds from it). */
  onRestoreConsumed?: () => void;
  /** §86: the root carries the dark class (RN Modal = a separate native root). */
  dark: boolean;
  onClose: () => void;
  /** A successful save — the caller toasts, refreshes, and rebuilds stacks.
   *  UX Round 17 (§194 ask 2): a CREATE hands back what it made, so every
   *  create lands on the created thing's page (an edit hands back nothing). */
  onSaved: (message: string, created?: Created) => void;
  /** UX Round 17 (§194 ask 5): the pin-cap probe — true when the draft's
   *  level already holds five pinned siblings (the pinned switch and the
   *  save refuse a sixth with the house sentence). Absent = no cap (a
   *  harness mount without the shell). */
  pinCapReached?: (kind: "item" | "group", parentId: string | null) => boolean;
}

/* ── small shared pieces ────────────────────────────────────────────────── */

function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  const sc = useSc();
  return (
    <View className="gap-0.5">
      <Text className={sc("text-detail font-medium text-ink dark:text-ink-night")}>{children}</Text>
      {hint !== undefined ? (
        <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{hint}</Text>
      ) : null}
    </View>
  );
}

/* S9: the visibility disclosure's mode word — the dictionary's own level
 * names (the desktop S6 collapsed row's "label · current mode" shape). */
function modeWordOf(
  level: VisibilityLevel,
  words: { visibilityMasked: string; visibilityPartial: string; visibilityFull: string },
): string {
  if (level === "partial") {
    return words.visibilityPartial;
  }
  if (level === "full") {
    return words.visibilityFull;
  }
  return words.visibilityMasked;
}

const INPUT_CLASS =
  /* the ui-scale round: the shared field class list — every seat applies
   * it through sc(INPUT_CLASS) so the sized seats scale.
   * ui-scale: consumed via sc() */
  "min-h-toolbar rounded-control border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night";

/** "a, b ,c" → ["a","b","c"] (desktop cleanTags does the rest). */
function parseTags(text: string): string[] {
  return text
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t !== "");
}

/** UX Round 17 (§194 ask 9): a custom-field VALUE seat — its own
 *  component, so every row owns a spawn-focus hook (a hook cannot ride a
 *  map's callback). A first hold on the unfocused row focuses it and
 *  selects its whole text. The A9 typed-digit map rides here (the value
 *  seat's own rule). */
function FieldValueInput({
  ariaLabel,
  placeholder,
  value,
  onChangeDraftValue,
  className,
}: {
  ariaLabel: string;
  placeholder: string;
  value: string;
  onChangeDraftValue: (mapped: string) => void;
  className: string;
}) {
  const spawn = useSpawnFocus(value);
  return (
    <TextInput
      accessibilityLabel={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChangeText={(text) => onChangeDraftValue(mapTypedDigits(text))}
      autoCorrect={false}
      autoCapitalize="none"
      multiline
      contextMenuHidden={false}
      {...spawn}
      className={className}
    />
  );
}

/** The save-failure fallback when the core's error string is unusable. */
const SAVE_FAILED = "Could not save. Try again.";

/* ── the sheet ──────────────────────────────────────────────────────────── */

export function EditorSheet({
  target,
  categories,
  dispatch,
  restoreDraft,
  onRestoreConsumed,
  dark,
  onClose,
  onSaved,
  pinCapReached,
}: EditorSheetProps) {
  const sc = useSc();
  const t = useStrings();

  const isItem = target.mode === "newItem" || target.mode === "editItem" || target.mode === "newMember";
  /* UX Round 17 (§194 ask 4): a folder being EDITED is a folder to this
   * sheet too (the header tile, the name placeholder, the folder rules). */
  const isFolder = target.mode === "newFolder" || target.mode === "editCategory";
  /* UX Round 17 (§194 ask 4): the edited folder's live record — the save
   * compares the mark against it (a vanished folder saves through the
   * store's own not-found refusal). */
  const editingCategory =
    target.mode === "editCategory" ? (categories.find((c) => c.id === target.categoryId) ?? null) : null;

  /* §114: the initial draft snapshot + the once-per-mount getValue fetch
   * (T3) — the same dispatch the value field always did, hoisted so the
   * guard's dirty computation shares the exact bytes the sheet opened
   * with. §59 (Phase 2.5): the one fetch now carries the item's custom
   * FIELDS with the value (their values are secret-class in state — the
   * editor's once-per-mount read is the one place they cross; they die
   * with the sheet like the value). The seeds mirror the machine's own
   * three draft constructors (core/editorGuard.ts — pinned seeds from the
   * row for editItem too: the §113 extraction had seeded it for editGroup
   * only). */
  const initial = useMemo<EditorDraft>(() => {
    if (target.mode === "editItem") {
      let fetched = "";
      let fetchedFields: ReadonlyArray<DraftField> = [];
      try {
        const r = dispatch("getValue", { id: target.row.id });
        if (r["ok"] === true && typeof r["value"] === "string") {
          fetched = r["value"] as string;
          if (Array.isArray(r["fields"])) {
            fetchedFields = (r["fields"] as Array<{ name?: unknown; value?: unknown; icon?: unknown }>).map((f) => ({
              name: typeof f.name === "string" ? f.name : "",
              value: typeof f.value === "string" ? f.value : "",
              icon: typeof f.icon === "string" ? f.icon : "",
            }));
          }
        }
      } catch {
        fetched = "";
      }
      return itemEditDraft(target.row, fetched, fetchedFields);
    }
    if (target.mode === "editGroup") {
      return groupEditDraft(target.row);
    }
    if (target.mode === "editCategory") {
      /* UX Round 17 (§194 ask 4): the folder's own seed — its name + its
       * mark, so an untouched sheet is CLEAN (the guard asks nothing). The
       * §139 A10 one-mark rule reads the same: a lucide name on the pair
       * seeds the emoji side empty. */
      const base = createDraft();
      return editingCategory === null
        ? base
        : {
            ...base,
            name: editingCategory.name,
            icon: editingCategory.iconName !== "" ? "" : editingCategory.icon,
            iconName: editingCategory.iconName,
          };
    }
    return createDraft();
  }, [target, dispatch, editingCategory]);

  const [name, setName] = useState(() => restoreDraft?.name ?? initial.name);
  /* §88: the owner-picked emoji ("" = none — the type glyph). §139 A10: one
   *  MARK per entry — when the draft carries an iconName (the §135 lucide
   *  side, which EntryTile's chain renders first), the emoji side seeds
   *  empty: the segmented switcher owns which side is active and picking a
   *  side clears the other's state, so a both-marks item edits to its
   *  iconName (the emoji drops on save — the owner's "only one active"). */
  const [icon, setIcon] = useState(() => {
    if ((restoreDraft?.iconName ?? initial.iconName) !== "") {
      return "";
    }
    return restoreDraft?.icon ?? initial.icon;
  });
  /* §135: the desktop-picked lucide name ("" = none — it renders AHEAD of
   *  the emoji in EntryTile's chain; unknown names still ride the vault). */
  const [iconName, setIconName] = useState(() => restoreDraft?.iconName ?? initial.iconName);
  /* §139 A10 → UX Round 15 (§157): the ACTIVE side — "icon" (the §135
   *  lucide marks) or "emoji" (the §88 emoji) — which the header's avatar
   *  tile opens on tap (the retired §139 switcher's own state). Seeded
   *  from the draft: a non-empty iconName wins (EntryTile's chain order);
   *  the invariant — at most one mark non-empty — now holds through the
   *  picker levels' commits (each pick clears the other side — the
   *  retired switcher's mutual exclusion moved into the commit paths). */
  const [iconMode] = useState<"icon" | "emoji">(() =>
    /* docs/picker/SPEC.md §3's opening tab: Icons if iconName is set,
     * Emoji if only icon is set, Icons if neither — the tile's a11y label
     * (below) names this same tab. */
    (restoreDraft?.iconName ?? initial.iconName) !== "" || (restoreDraft?.icon ?? initial.icon) === "" ? "icon" : "emoji",
  );
  /* §122: the Key FIELD is retired from the item form (the owner's
   *  simplification — the NAME=value group-copy stays a group-side
   *  concept the item form never owned). The draft still seeds and SAVES
   *  the stored key (`initial.key` rides the payload verbatim), so an
   *  edit can never lose one; there is simply no field to change it. */
  // §86/T3: the edited item's value, fetched ON DEMAND (getValue) — the only
  // value in this sheet, and it dies with the sheet (like ItemDetail's reveal).
  const [value, setValue] = useState(() => restoreDraft?.value ?? initial.value);

  /* UX Round 16 A5 (§171): the value's rich mode — DERIVED from the stored
   * string (the desktop's value-field rule: isRichDoc(value) is the one
   * truth, no second state to desync). The strip guard's dialog state. */
  const valueIsRich = IsRichDocument(value);
  const [valueStripOpen, setValueStripOpen] = useState(false);

  /** The mode switch (the desktop's switchMode, both directions): plain →
   *  rich is LOSSLESS (one paragraph per line); rich → plain with
   *  formatting present refuses through the strip dialog (the words stay,
   *  the styling goes — never a silent loss), else converts directly. */
  const switchValueMode = (next: "plain" | "rich"): void => {
    if (saving || next === (valueIsRich ? "rich" : "plain")) {
      return;
    }
    if (next === "rich") {
      setValue(RichSentinel + plainToRich(value));
      return;
    }
    if (richHasFormatting(htmlFromRichDoc(value))) {
      setValueStripOpen(true);
      return;
    }
    setValue(DocumentPlainText(value));
  };
  const [note, setNote] = useState(() => restoreDraft?.note ?? initial.note);
  const [categoryId, setCategoryId] = useState<string | null>(() => restoreDraft?.categoryId ?? initial.categoryId);
  const [tagsText, setTagsText] = useState(() => restoreDraft?.tagsText ?? initial.tagsText);
  const [isSecret, setIsSecret] = useState(() => restoreDraft?.isSecret ?? initial.isSecret);
  const [pinned, setPinned] = useState(() => restoreDraft?.pinned ?? initial.pinned);
  // §59: the custom-field rows + the three-way visibility level. The field
  // VALUES arrived through the once-per-mount read above (T3) — never the
  // state snapshot — and die with the sheet.
  const [fields, setFields] = useState<ReadonlyArray<DraftField>>(() => restoreDraft?.fields ?? initial.fields);
  const [visibility, setVisibility] = useState<VisibilityLevel>(() => restoreDraft?.visibility ?? initial.visibility);
  /* §122: the form's two collapse states — the note hides behind its
   *  sticky-note icon (open when the item already HAS a note), the
   *  Advanced section (icon, category, tags) starts closed: the primary
   *  form is Item name + Item content, everything else a deliberate
   *  expansion. */
  const [noteOpen, setNoteOpen] = useState(() => (restoreDraft?.note ?? initial.note) !== "");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  /* S9 (2026-12-18, the desktop S6 §138 mirror): the three-way visibility
   * control hides behind a compact disclosure naming the current mode —
   * collapsed by default on every mount (the MASTER-SPEC's "rarely used";
   * the mode is always named in the collapsed row, so no information is
   * hidden). Expanding shows the full radiogroup byte-identically — three
   * radios, never a toggle; the draft write + the save patch's visibility
   * path untouched. */
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  /* docs/picker/SPEC.md (the 2026-12-30 picker spec): ONE sheet for every
   * mark seat — the entry's avatar (`entry`) and the per-field emoji
   * (§174 ask 9, `field` — its commits write fields[i].icon). null = the
   * sheet is closed. The sheet is an absolute overlay INSIDE this Modal:
   * the form below stays mounted (a typed draft and its scroll position
   * survive a pick), and the Modal's own onRequestClose checks this
   * FIRST — Android Back closes the sheet only (a JS BackHandler never
   * sees BACK while a Modal is up; ReactModalHostView routes it to
   * onRequestClose — recorded in docs/picker/PROGRESS.md). */
  const [picker, setPicker] = useState<{ seat: "entry" } | { seat: "field"; index: number } | null>(null);

  /* A4 (W5 §127): the newGroup create-mode toggle — the desktop's two
   * storage modes (§40), chosen at creation. "items" is the classic group
   * of named credentials (with the optional whole-.env paste);
   * "document" stores ONE pasted file verbatim. Like the desktop
   * (group-editor.tsx:73-79), the mode and the two paste texts are
   * SEPARATE states — switching the radio never clears a draft: the
   * desktop keeps envText and docText side by side, and so does this. */
  const [createMode, setCreateMode] = useState<"items" | "document">("items");
  /* "items" create mode: paste a whole project's credentials as KEY=value
   * lines and Clavis builds the group AND every member item in one shot
   * (createGroupFromEnv). */
  const [envText, setEnvText] = useState("");
  /* "document" create mode: the whole pasted file, stored byte-exact —
   * deliberately NEVER trimmed, parsed or re-formatted
   * (createGroupFromDoc). */
  const [docText, setDocText] = useState("");

  /* §114: the dirty-close guard's state (core/editorGuard.ts — the machine
   * is pure and tested there). */
  const [guard, setGuard] = useState<GuardState>("editing");

  /** The live draft — what the dirty comparison reads. §122: `key` has no
   *  field anymore; `initial.key` rides it verbatim (never dirty, never
   *  lost on save). */
  const draft: EditorDraft = {
    name,
    icon,
    iconName,
    key: initial.key,
    value,
    note,
    categoryId,
    tagsText,
    isSecret,
    pinned,
    fields,
    visibility,
  };

  /* §137 M3 (ask 13 — the U46 mirror): the editor rows' own compact copy
   *  affordance copies the CURRENT draft value (what is typed, not what is
   *  saved) through the copyText verb with the item's secret state as the
   *  verdict — the draft's own copy, read-only, no useCount bump. An empty
   *  draft value refuses (the core's own voice surfaces through the
   *  sheet's error line — the ten-postal-codes story). */
  const copyDraftField = (i: number) => {
    const r = runCopyText(dispatch, fields[i]?.value ?? "", isSecret);
    if (!r.ok) {
      setError(r.error ?? SAVE_FAILED);
      return;
    }
    setError(null);
  };

  /* §137 M2: the draft's live reporter — a stable closure over a ref the
   *  render keeps current, registered for the sheet's lifetime (the
   *  background capture in core/uiState.ts reads it). The registration
   *  dies with the sheet, exactly like the draft itself. */
  const draftRef = useRef<EditorDraft>(draft);
  draftRef.current = draft;
  useEffect(() => registerDraftReporter(() => draftRef.current), []);

  /* §137 M2: the one-shot restore spends here — the FIRST mount consumes
   *  the caller's hand-off (a later editor open never re-seeds from it).
   *  The empty dep array is the contract (mount-once), not an oversight. */
  useEffect(() => {
    onRestoreConsumed?.();
  }, []);

  /** §114 (desktop §53): every close path funnels here — a clean draft
   *  closes directly, a dirty draft asks "Discard changes?" first. */
  const requestClose = () => {
    setGuard((g) => nextGuardState(g, { type: "requestClose", dirty: isDraftDirty(initial, draft) }));
  };

  /* "closing" is the machine's exit — fire the parent's close once. The
   * parent unmounts the sheet (editor=null), so the guard state dies with
   * the component it guarded. */
  useEffect(() => {
    if (guard === "closing") {
      onClose();
    }
  }, [guard, onClose]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  /* §89: the measured top-pin for the editor's own scroll body. */
  const top = useTopAlignedScroll();

  /* UX Round 17 (§194 ask 9): the first-hold spawn-focus — one hook per
   * multiline seat of this sheet (the env paste, the doc text, the value,
   * the note; the custom-field values own theirs inside FieldValueInput).
   * A hold on an unfocused field focuses it and selects everything, so
   * the native menu answers the FIRST hold. */
  const spawnEnv = useSpawnFocus(envText);
  const spawnDoc = useSpawnFocus(docText);
  const spawnValue = useSpawnFocus(value);
  const spawnNote = useSpawnFocus(note);

  /* The picker's own list — categories plus anything created inline. */
  const [createdCategories, setCreatedCategories] = useState<LibraryCategory[]>([]);
  const allCategories = useMemo(() => [...categories, ...createdCategories], [categories, createdCategories]);
  const categoryName = useMemo(
    () => allCategories.find((c) => c.id === categoryId)?.name ?? null,
    [allCategories, categoryId],
  );

  /* A4: the items-mode live parse (desktop group-editor.tsx:103-107, the
   * v1.6.0 §45 tolerant parser's mirror) — EXACTLY what the store will
   * create on save, deduped keys included, recomputed on every keystroke
   * of the env box (and only while the newGroup sheet is in items mode). */
  const envPreview = useMemo(() => {
    if (target.mode !== "newGroup" || createMode !== "items") {
      return null;
    }
    const { creds, bad } = ParseCredentialBlock(envText);
    return { creds, bad };
  }, [target, createMode, envText]);

  const title = isFolder
    ? target.mode === "editCategory"
      ? t.editorFields.editFolder
      : t.editorFields.newFolder
    : target.mode === "editItem"
      ? t.editorFields.editItem
      : target.mode === "editGroup"
        ? t.editorFields.editGroup
        : target.mode === "newGroup"
          ? t.editorFields.newGroup
          : t.editorFields.newItem;

  /* §126 W1: the name field's placeholder per target — folder → the plain
   * restate, group → the credentials example, item → the reworded
   * example default (one string served all three before; the new-folder
   * bug — the owner's first report of the UX & reliability round). */
  const namePlaceholder = isFolder
    ? t.editorFields.namePlaceholderFolder
    : isItem
      ? t.editorFields.namePlaceholder
      : t.editorFields.namePlaceholderGroup;

  const nameOk = name.trim() !== "";
  /* UX Round 16 A5: in rich mode the value's emptiness rides its PLAIN
   * text (the words, never the markup — a sentinel-only draft is empty). */
  const valueHasText = valueIsRich ? DocumentPlainText(value).trim() !== "" : value.trim() !== "";
  /* §174 (the report's ask 8): custom fields CAN carry the item alone —
   * "user's don't have to always fill the main text area, they might
   * prefer custom fields". The desktop's own v1.17.0 §59 postal-code case
   * already stores such items (Name + Key left empty, the fields carrying
   * the rest); the phone's own gate was the only blocker. A field row
   * counts when the SAVE would keep it (the payload's own trim+filter,
   * verbatim: a name OR a value). */
  const fieldsCarryContent = fields.some((f) => f.name.trim() !== "" || f.value !== "");
  const valueOk = !isItem || valueHasText || fieldsCarryContent;
  const canSave = nameOk && valueOk && !saving;

  /* A4: the header Save label — the desktop's create footer switches by
   * mode and parse result (group-editor.tsx:499-508): document mode is
   * createWithDoc, items mode with a parsing block is createWithCreds(n);
   * an empty box (or one that parses to nothing) keeps TODAY'S label —
   * the mobile table landed no plain "Create group" key, so the sheet's
   * own Save word carries that case (the refusal is the save gate below). */
  const saveLabel = saving
    ? t.editorFields.saving
    : target.mode === "newGroup" && createMode === "document"
      ? t.groupPaste.createWithDoc
      : target.mode === "newGroup" &&
          createMode === "items" &&
          envText.trim() !== "" &&
          envPreview !== null &&
          envPreview.creds.length > 0
        ? t.groupPaste.createWithCreds(envPreview.creds.length)
        : t.strings.editor.save;

  const save = () => {
    if (!canSave) {
      setError(nameOk ? t.editorFields.valueRequired : t.editorFields.nameRequired);
      return;
    }
    /* A4: the two create-mode local refusals (desktop group-editor.tsx:
     * 143-172) — the sheet's error banner is the house's refusal surface,
     * and neither case ever reaches a dispatch. Document mode with an
     * EMPTY box (the desktop's exact `docText === ""` test — byte-exact
     * storage means even whitespace-only is content) never creates an
     * empty document group. */
    if (target.mode === "newGroup" && createMode === "document" && docText === "") {
      setError(t.groupPaste.docEmptyWarning);
      return;
    }
    /* Items mode: pasted text that parses to ZERO credentials must never
     * be silently discarded into an empty group — make the user fix or
     * clear it (the §45 tolerant parse is the gate). */
    if (
      target.mode === "newGroup" &&
      createMode === "items" &&
      envText.trim() !== "" &&
      (envPreview === null || envPreview.creds.length === 0)
    ) {
      setError(t.groupPaste.envNoCredsBlocked);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      /* UX Round 17 (§194 ask 5): the cap at the SAVE too — a draft that
       * turns a NEW pin on at a full level refuses before any dispatch
       * (the switch already refused the flip; a restored draft or a
       * category changed under a pinned draft can still arrive here). */
      if (
        pinned &&
        !initial.pinned &&
        pinCapReached !== undefined &&
        (isItem || target.mode === "newGroup" || target.mode === "editGroup") &&
        pinCapReached(isItem ? "item" : "group", categoryId)
      ) {
        setError(t.quick.pinCapToast);
        return;
      }
      const r = runSave();
      if (r["ok"] === true) {
        /* UX Round 17 (§194 ask 2): a CREATE hands back what it made — the
         * shell routes it to the created thing's page (a member inside its
         * group); an edit hands back nothing and only toasts, as before. */
        const kind = createdKindOf(target.mode);
        onSaved(
          target.mode === "newFolder"
            ? t.editorToasts.folderAdded(name.trim())
            : target.mode === "editItem" || target.mode === "editGroup" || target.mode === "editCategory"
              ? t.editorToasts.saved(name.trim())
              : t.editorToasts.added(name.trim()),
          kind === null
            ? undefined
            : (createdFrom(r, kind, target.mode === "newMember" ? target.groupId : null) ?? undefined),
        );
        return; // the caller closes the sheet
      }
      const message = typeof r["error"] === "string" ? (r["error"] as string) : SAVE_FAILED;
      setError(message);
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  /** The target's dispatch — one save, one action (§9.2). §59: the save
   *  payloads carry fields (names trimmed, fully-empty rows dropped — the
   *  backend re-cleans defensively) + visibility ("" = masked = the
   *  vault's absent key). */
  const runSave = (): Record<string, unknown> => {
    /* UX Round 16 A5: a rich value saves the SANITIZED keeplist HTML (the
     * document editor's own save boundary, verbatim); a plain value saves
     * its bytes untouched — no new format, no migration. */
    const valuePayload = valueIsRich
      ? RichSentinel + sanitizeRichHtml(htmlFromRichDoc(value))
      : value;
    const cat = categoryId !== null ? { categoryId } : {};
    const catPatch = { categoryId: categoryId ?? "" };
    const tags = parseTags(tagsText);
    const iconPatch = { icon }; // §88: "" clears (the key drops from the file)
    const iconNamePatch = { iconName }; // §135: the icon twin — "" clears
    const fieldsPayload = fields
      .map((f) => ({ name: f.name.trim(), value: f.value, ...(f.icon !== undefined && f.icon !== "" ? { icon: f.icon } : {}) }))
      .filter((f) => f.name !== "" || f.value !== "" || (f.icon ?? "") !== "");
    /* §139 A4 (THE TRAP FIX): the save SPELLS the level — visibility
     * "masked" writes "masked" (VisibilityMasked), never "" — under the
     * A4 flip an absent key reads FULL, so the pre-flip "" write would
     * silently display a Masked save as Full. The editorGuard's
     * absent→"masked" mapping keeps the control's display honest
     * (editorGuard.ts); the vault bytes carry the spelled level (no
     * format change — NormalizeVisibility keeps it). */
    const visibilityPatch = { visibility: visibility === "masked" ? "masked" : visibility };
    switch (target.mode) {
      case "newItem":
        return dispatch("createItem", {
          input: {
            name: name.trim(),
            ...iconPatch, ...iconNamePatch,
            value: valuePayload,            key: initial.key, // §122: no field — the stored key rides verbatim
            note,
            ...cat,
            tags,
            isSecret,
            pinned,
            fields: fieldsPayload,
            ...visibilityPatch,
          },
        });
      case "editItem":
        return dispatch("updateItem", {
          id: target.row.id,
          patch: {
            name: name.trim(),
            ...iconPatch, ...iconNamePatch,
            value: valuePayload,            key: initial.key, // §122: no field — the stored key rides verbatim
            note,
            ...catPatch,
            tags,
            isSecret,
            pinned,
            fields: fieldsPayload,
            ...visibilityPatch,
          },
        });
      case "newMember":
        return dispatch("createItemInGroup", {
          groupId: target.groupId,
          input: {
            name: name.trim(),
            ...iconPatch, ...iconNamePatch,
            value: valuePayload,            key: initial.key, // §122: no field — the stored key rides verbatim
            note,
            ...cat,
            tags,
            isSecret,
            fields: fieldsPayload,
            ...visibilityPatch,
          },
        });
      case "newGroup":
        /* A4: the create-mode three-way (desktop group-editor.tsx:140-180).
         * Document mode stores the text VERBATIM (no trim — byte-exact is
         * the §40 contract); items mode with a parsing block sends the
         * desktop's exact trimmed payload; an empty box is today's
         * createGroup, unchanged. */
        if (createMode === "document") {
          /* DEVIATION from the desktop, kept deliberately (the previous
           * landing's decision, mirrored): the desktop ships a true-default
           * secret Toggle in document mode (docSecret starts true, §40);
           * the mobile newGroup form has NO secret toggle, so this payload
           * hardcodes false — the group is born unmasked, the first edit
           * can secret it. */
          return dispatch("createGroupFromDoc", {
            input: { name: name.trim(), ...iconPatch, ...iconNamePatch, ...cat, tags, pinned, isSecret: false, text: docText },
          });
        }
        if (envText.trim() !== "") {
          return dispatch("createGroupFromEnv", {
            input: { name: name.trim(), ...iconPatch, ...iconNamePatch, ...cat, tags, pinned, text: envText.trim() },
          });
        }
        return dispatch("createGroup", {
          input: { name: name.trim(), ...iconPatch, ...iconNamePatch, ...cat, tags, pinned, itemIds: [] },
        });
      case "editGroup":
        return dispatch("updateGroup", {
          id: target.row.id,
          patch: { name: name.trim(), ...iconPatch, ...iconNamePatch, ...catPatch, tags, pinned },
        });
      /* §180 ask 9: the shell routes "newLogin" to LoginSheet — this sheet
       * never mounts for it; the case keeps the switch exhaustive. */
      case "newLogin":
        return {};
      case "newFolder":
        /* UX Round 17 (§194 ask 4): the picked mark rides the create (the
         * pair absent when none — the omitempty rule, an un-marked folder
         * re-saves byte-exact). */
        return dispatch("createCategory", {
          name: name.trim(),
          ...(icon !== "" || iconName !== "" ? { icon, iconName } : {}),
        });
      /* UX Round 17 (§194 ask 4): the folder editor — renameCategory when
       * the name changed, setCategoryIcon when the mark changed (one Save,
       * both verbs; a refused rename never reaches the icon write). */
      case "editCategory": {
        const current = editingCategory;
        const trimmed = name.trim();
        const renamed =
          current !== null && current.name !== trimmed
            ? dispatch("renameCategory", { id: target.categoryId, name: trimmed })
            : { ok: true };
        if (renamed["ok"] !== true) {
          return renamed;
        }
        if (current !== null && (current.icon !== icon || current.iconName !== iconName)) {
          return dispatch("setCategoryIcon", { id: target.categoryId, icon, iconName });
        }
        return renamed;
      }
    }
  };

  return (
    <Modal
      animationType="slide"
      /* SPEC §3/§9 (docs/picker): Back closes the picker sheet first;
       * with the sheet closed the §114 guard path runs, unchanged. */
      onRequestClose={() => {
        if (picker !== null) {
          setPicker(null);
          return;
        }
        requestClose();
      }}
      statusBarTranslucent
    >
      {/* §86: the carrier holds the dark class (dark: variants are
       *  descendant-scoped under the class strategy, and an RN Modal is
       *  its own native root — the app's carrier does not reach it).
       *  §87: the carrier must also fill the Modal's root (flex-1) — a
       *  content-sized carrier collapses the full-screen sheet below it. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 bg-canvas dark:bg-canvas-night">
        {/* header: Cancel | avatar + title | Save */}
        <View className={sc("flex-row items-center justify-between gap-2 border-b border-divider px-screen pb-3 pt-12 dark:border-divider-night")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.editor.cancel}
            /* §114: Cancel is a close path — it funnels through the guard. */
            onPress={requestClose}
            className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
          >
            <Text className={sc("text-button text-brand")}>{t.strings.editor.cancel}</Text>
          </Pressable>
          <View className="flex-1 flex-row items-center justify-center gap-2">
            {/* UX Round 15 (§157, the desktop's j.png ask 3 mirror): the
             *  avatar tile IS the picker trigger — the editor's own entry
             *  tile (the EntryTile chain: brand → lucide → emoji → the
             *  type glyph) opens the ACTIVE side's picker level on tap.
             *  The separate §139 A10 trigger row RETIRED with this move
             *  (the desktop retired its Sticker trigger the same way);
             *  the tile carries the side it opens as its a11y label
             *  (pickTitle for the icon side, its own twin for the emoji
             *  side — the labels never collide for screen readers), and
             *  the tile itself is the visual preview the retired trigger
             *  used to render (the live mark, tapped).
             * UX Round 17 (§194 ask 4): folders carry their icon pair now —
             *  the tile opens the picker on every kind (the no-op for
             *  folders retired with the "fixed identity" rule).
             * UX Round 17 (§194 ask 8 — the owner: "still so small… add some
             *  visibility emphasis"): the tile rides the xl 56dp tier (the
             *  detail header's ladder) inside the LoginSheet trigger's own
             *  bordered frame (border-line, bg-surface, rounded-control), the
             *  pencil badge draws on every kind, and the hint line below
             *  says it in words: "Tap the picture to pick an icon or emoji". */}
            <View className="shrink-0 items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isFolder
                    ? target.mode === "editCategory"
                      ? t.editorFields.editFolder
                      : t.editorFields.newFolder
                    : iconMode === "icon"
                      ? t.iconPicker.pickTitle
                      : t.editorFields.iconTriggerEmoji
                }
                onPress={() => {
                  setPicker({ seat: "entry" });
                }}
                className="relative min-h-16 min-w-16 shrink-0 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night"
              >
                <EntryTile
                  kind={isFolder ? "category" : isItem ? "item" : "group"}
                  isSecret={isSecret}
                  isDocument={target.mode === "newGroup" || target.mode === "editGroup"}
                  xl
                  icon={icon}
                  iconName={iconName}
                />
                {/* docs/picker/SPEC.md §4: the small pencil badge — the tile
                 * reads as tappable (UX Round 17: on folders too — the picker
                 * is live for every kind now). */}
                <View
                  className="absolute bottom-1 end-1 h-5 w-5 items-center justify-center rounded-full bg-brand"
                  accessibilityElementsHidden
                >
                  <IcPencil className="h-3 w-3 text-onBrand" />
                </View>
              </Pressable>
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.editorFields.iconTapHint}</Text>
            </View>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className={sc("flex-1 text-center text-section text-ink dark:text-ink-night")}
            >
              {title}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.editor.save}
            onPress={save}
            disabled={!canSave}
            /* M2.c (the §164 deferral's seat): the Save CTA rides the
             * success-fill family — the desktop's §161 Save idiom (green-600
             * fill + white on-text, one Save voice across both clients).
             * Create AND edit modes: the desktop's own editors ride the
             * success variant in both.
             * M3 (the D4 §189 floor, ported): the disabled dim 0.5→0.7 —
             * the composited label measured 2.07:1 at 0.5 (under even the
             * filled-shape line); 0.7 holds 2.86:1 light / 3.66:1 dark
             * (scripts/m3-disabled-dim.mjs). */
            className={sc(`min-h-cta items-center justify-center rounded-control border border-line bg-successFill px-screen active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night ${
              canSave ? "" : "opacity-70"
            }`)}
          >
            <Text className={sc("text-button text-onSuccess dark:text-onSuccess-night")}>
              {saveLabel}
            </Text>
          </Pressable>
        </View>

        {pickerOpen ? (
          <CategoryPicker
            categories={allCategories}
            selected={categoryId}
            dispatch={dispatch}
            onPick={(id) => {
              setCategoryId(id);
              setPickerOpen(false);
            }}
            onCreated={(category) => {
              setCreatedCategories((list) => [...list, category]);
              setCategoryId(category.id);
              setPickerOpen(false);
            }}
            onBack={() => setPickerOpen(false)}
          />
        ) : (
          <ScrollView
            className="flex-1"
            /* §89: onLayout + minHeight — the editor's field column pins
             * from the top of the sheet body (a short item form — name plus
             * value — is exactly the short-content case). */
            onLayout={top.onLayout}
            contentContainerStyle={[
              /* §122: the generous foot — the three-way visibility control
               * rides at the item form's end; 64 dp keeps it clear of the
               * screen edge (the owner's "too close to the edge"). */
              { gap: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 64 },
              top.contentContainerStyle,
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {error !== null ? (
              <View
                accessibilityRole="alert"
                className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
              >
                <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>{error}</Text>
              </View>
            ) : null}

            <View className="gap-2">
              <FieldLabel>{isItem ? t.editorFields.nameItem : t.editorFields.name}</FieldLabel>
              <TextInput
                accessibilityLabel={isItem ? t.editorFields.nameItem : t.editorFields.name}
                placeholder={namePlaceholder}
                value={name}
                onChangeText={setName}
                autoCapitalize="sentences"
                className={sc(INPUT_CLASS)}
              />
            </View>

            {/* A4 (W5 §127): the newGroup create-mode radio — the desktop's
                two storage-mode cards (group-editor.tsx:361-398), one choice
                made at creation. Switching NEVER clears a draft: envText and
                docText live side by side above, exactly like the desktop. */}
            {target.mode === "newGroup" ? (
              <View className="gap-2">
                <View className="flex-row gap-2">
                  {(
                    [
                      { mode: "items" as const, label: t.groupPaste.modeItems },
                      { mode: "document" as const, label: t.groupPaste.modeDocument },
                    ]
                  ).map((opt) => (
                    <Pressable
                      key={opt.mode}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: createMode === opt.mode }}
                      accessibilityLabel={opt.label}
                      onPress={() => setCreateMode(opt.mode)}
                      className={sc(`min-h-row flex-1 flex-row items-start gap-2 rounded-card border p-screen active:opacity-80 ${
                        createMode === opt.mode
                          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                      }`)}
                    >
                      {opt.mode === "items" ? (
                        <IcKey
                          className={sc(`h-glyph w-glyph ${
                            createMode === opt.mode
                              ? "text-brand dark:text-brandNight"
                              : "text-ink-muted dark:text-ink-muted-night"
                          }`)}
                          accessibilityElementsHidden
                        />
                      ) : (
                        <IcFileText
                          className={sc(`h-glyph w-glyph ${
                            createMode === opt.mode
                              ? "text-brand dark:text-brandNight"
                              : "text-ink-muted dark:text-ink-muted-night"
                          }`)}
                          accessibilityElementsHidden
                        />
                      )}
                      <Text
                        className={sc(`flex-1 text-detail ${
                          createMode === opt.mode
                            ? "font-medium text-brand dark:text-brand"
                            : "text-ink dark:text-ink-night"
                        }`)}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {createMode === "items" ? (
                  <View className="gap-2">
                    <FieldLabel>{t.groupPaste.envPasteLabel}</FieldLabel>
                    <TextInput
                      accessibilityLabel={t.groupPaste.envPasteLabel}
                      value={envText}
                      /* A9: the typed-digit map rides the live text (the fa
                       * numeral preference — Farsi-scripted input maps its
                       * Latin digits to ۰-۹ at the keystroke; the store
                       * keeps exactly what was typed). */
                      onChangeText={(next) => setEnvText(mapTypedDigits(next))}
                      autoCorrect={false}
                      autoCapitalize="none"
                      multiline
                      contextMenuHidden={false}
                      /* UX Round 17 (§194 ask 9): a first hold on this
                       * unfocused field spawns focus + a full selection —
                       * the native menu on the FIRST hold. */
                      {...spawnEnv}
                      className={sc(`${INPUT_CLASS} min-h-24 items-start py-3 text-left`)}
                    />
                    {/* The live §45 preview — parsed keys only (T3): the
                        count, the deduped-key chips, the bad-lines note. */}
                    {envText.trim() !== "" && envPreview !== null ? (
                      <EnvPastePreview creds={envPreview.creds} bad={envPreview.bad} />
                    ) : null}
                  </View>
                ) : (
                  <View className="gap-2">
                    <FieldLabel>{t.groupPaste.docLabel}</FieldLabel>
                    <TextInput
                      accessibilityLabel={t.groupPaste.docLabel}
                      value={docText}
                      /* A9: the typed-digit map (the env seat's own rule). */
                      onChangeText={(next) => setDocText(mapTypedDigits(next))}
                      autoCorrect={false}
                      autoCapitalize="none"
                      multiline
                      contextMenuHidden={false}
                      /* UX Round 17 (§194 ask 9): the first-hold spawn-focus. */
                      {...spawnDoc}
                      className={sc(`${INPUT_CLASS} min-h-32 items-start py-3 text-left`)}
                    />
                  </View>
                )}
              </View>
            ) : null}

            {isItem ? (
              <View className="gap-2">
                {/* UX Round 16 A5 (§171): the item content field gains the
                 * document editor's own machinery — the Plain/Rich mode
                 * pair (the desktop's value-field parity). The mode lives
                 * in the STORED STRING itself (the §57 sentinel — no second
                 * state, no desync): a rich value opens in rich mode;
                 * plain → rich is lossless (one paragraph per line); rich
                 * → plain with formatting present asks first (the strip
                 * pair below — the words stay, the styling goes). */}
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={t.richDoc.docModeAria}
                  className="flex-row gap-2"
                >
                  {(
                    [
                      { mode: "plain" as const, label: t.richDoc.docModePlain },
                      { mode: "rich" as const, label: t.richDoc.docModeRich },
                    ]
                  ).map((opt) => (
                    <Pressable
                      key={opt.mode}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: !valueIsRich === (opt.mode === "plain") }}
                      accessibilityLabel={opt.label}
                      onPress={() => switchValueMode(opt.mode)}
                      disabled={saving}
                      className={`min-h-touch flex-1 items-center justify-center rounded-control border px-3 active:opacity-80 ${
                        !valueIsRich === (opt.mode === "plain")
                          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                      }`}
                    >
                      <Text
                        className={sc(`text-detail font-medium ${
                          !valueIsRich === (opt.mode === "plain")
                            ? "text-brand dark:text-brandNight"
                            : "text-ink dark:text-ink-night"
                        }`)}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {!valueIsRich ? (
                  <TextInput
                    accessibilityLabel={t.editorFields.value}
                    placeholder={t.editorFields.valuePlaceholder}
                    value={value}
                    /* A9: the typed-digit map — a fa user's Farsi-scripted
                     * value maps its Latin digits to ۰-۹ at the keystroke
                     * (pure-Latin secrets keep their digits); the vault
                     * keeps exactly what was typed. */
                    onChangeText={(next) => setValue(mapTypedDigits(next))}
                    autoCorrect={false}
                    autoCapitalize="none"
                    multiline
                    contextMenuHidden={false}
                    /* UX Round 17 (§194 ask 9): the first-hold spawn-focus. */
                    {...spawnValue}
                    className={sc(`${INPUT_CLASS} min-h-24 items-start py-3 text-left`)}
                  />
                ) : (
                  <RichDocEditor
                    value={htmlFromRichDoc(value)}
                    onChange={(html) => setValue(RichSentinel + html)}
                    ariaLabel={t.editorFields.value}
                    placeholder={t.richDoc.richPlaceholder}
                  />
                )}
              </View>
            ) : null}

            {/* §122: the note — one clickable sticky-note icon that
                expands the field under it. The icon carries the field's
                a11y label; it reads as "set" (the brand voice) while the
                field is open OR a note exists, so a drafted note is never
                invisible when collapsed.
                UX Round 14 A4 (§154): the icon-button grows into the
                LABELED pill — the glyph + the editorFields.note word
                (zero new strings; the fa mirror rides the existing key),
                the pill's full box the pressable (as before). The two-way
                toggle, the content-seeded open, and the filled state are
                the §122 shape, unchanged; the desktop's "Note · Optional"
                wording stays the phone's own single word (its compact
                pill, the recorded divergence). */}
            {isItem ? (
              <View className="gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.editorFields.note}
                  accessibilityState={{ expanded: noteOpen }}
                  onPress={() => setNoteOpen((v) => !v)}
                  className={`min-h-touch flex-row items-center gap-1.5 self-start rounded-control border px-3 active:opacity-80 ${
                    noteOpen || note !== ""
                      ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                      : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                  }`}
                >
                  <IcStickyNote
                    className={
                      noteOpen || note !== ""
                        ? "h-5 w-5 text-brand dark:text-brandNight"
                        : "h-5 w-5 text-ink-muted dark:text-ink-muted-night"
                    }
                    accessibilityElementsHidden
                  />
                  <Text
                    className={sc(noteOpen || note !== ""
                        ? "text-button text-brand dark:text-brand"
                        : "text-detail text-ink-muted dark:text-ink-muted-night")}
                  >
                    {t.editorFields.note}
                  </Text>
                </Pressable>
                {noteOpen ? (
                  <TextInput
                    accessibilityLabel={t.editorFields.note}
                    placeholder={t.editorFields.notePlaceholder}
                    value={note}
                    onChangeText={setNote}
                    multiline
                    contextMenuHidden={false}
                    /* UX Round 17 (§194 ask 9): the first-hold spawn-focus. */
                    {...spawnNote}
                    className={sc(`${INPUT_CLASS} min-h-16 items-start py-3 text-left`)}
                  />
                ) : null}
              </View>
            ) : null}

            {/* §122: Advanced options — the category and the tags.
                Collapsed by default (the owner's rule: the primary form
                is Item name + Item content; everything else is a
                deliberate expansion). The values stay seeded in state
                either way, so collapsing never loses a draft.
                UX Round 15 (§157, the desktop's j.png mirror): the icon
                seat RETIRES from this section — the trigger row and the
                segmented switcher moved to the editor's own header (the
                avatar tile IS the picker trigger now, the desktop's own
                move), so the Advanced disclosure carries the folder/
                category/tags only. */}
            {isFolder ? null : (
              <View className="gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.editorFields.advanced}
                  accessibilityState={{ expanded: advancedOpen }}
                  onPress={() => setAdvancedOpen((v) => !v)}
                  className="min-h-touch flex-row items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
                >
                  <Text className={sc("text-body text-ink dark:text-ink-night")}>
                    {t.editorFields.advanced}
                  </Text>
                  {advancedOpen ? (
                    <IcChevronDown
                      className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                      accessibilityElementsHidden
                    />
                  ) : (
                    <IcChevronRight
                      className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                      accessibilityElementsHidden
                    />
                  )}
                </Pressable>
                {advancedOpen ? (
                  <View className="gap-2">
                    <View className="gap-2">
                      <FieldLabel>{t.editorFields.category}</FieldLabel>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.editorFields.category}
                        onPress={() => setPickerOpen(true)}
                        className={`flex-row items-center justify-between gap-2 active:opacity-80 ${INPUT_CLASS}`}
                      >
                        <Text className={sc("text-body text-ink dark:text-ink-night")}>
                          {categoryName ?? t.editorFields.noneCategory}
                        </Text>
                        <IcChevronRight
                          className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                          accessibilityElementsHidden
                        />
                      </Pressable>
                    </View>

                    <View className="gap-2">
                      <FieldLabel>{t.editorFields.tags}</FieldLabel>
                      <TextInput
                        accessibilityLabel={t.editorFields.tags}
                        placeholder={t.editorFields.tagsPlaceholder}
                        value={tagsText}
                        onChangeText={setTagsText}
                        autoCorrect={false}
                        autoCapitalize="none"
                        className={sc(INPUT_CLASS)}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            )}

            {/* §59 (Phase 2.5): the Custom fields section — name/value/remove
             * rows plus "+ Add field" (order = array order; drag-to-reorder
             * later). The VALUES arrived through the once-per-mount getValue
             * read (T3), never the state snapshot — the postal-code case:
             * Name + Value + Key left empty, the fields carrying the rest.
             * S9 (2026-12-18, the desktop S7 §139 mirror): the always-on
             * FIELDNAME=value hint line retires; the empty state is ONE
             * muted line (customFieldsNone, the session's only new string);
             * the old verbose keys stay in the dictionary for the later
             * sweep. */}
            {isItem ? (
              /* UX Round 14 A10 (§154): the whole section wraps in the
               * bordered card family (the value card's own recipe) — the
               * header label, the empty line, the rows, and the Add field
               * button all live INSIDE the one box; the detail's fields
               * card already wears this shape. Zero behavior change. */
              <View className={sc("gap-2 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
                <FieldLabel>{t.editorFields.customFields}</FieldLabel>
                {fields.length === 0 ? (
                  <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                    {t.editorFields.customFieldsNone}
                  </Text>
                ) : (
                  fields.map((f, i) => (
                    <View
                      key={i}
                      className="gap-2 rounded-control border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
                    >
                      <View className="flex-row items-center gap-2">
                        {/* §174 (ask 9): the field's own emoji seat — the
                         *  current icon or the faint none-dot; opens the
                         *  field's picker level. */}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${t.editorFields.fieldIconAria(f.name || `#${i + 1}`)}`}
                          onPress={() => setPicker({ seat: "field", index: i })}
                          className="min-h-touch min-w-touch items-center justify-center rounded-control border border-line active:opacity-80 dark:border-line-night"
                        >
                          <Text className={sc("text-body text-ink dark:text-ink-night")}>
                            {(f.icon ?? "") !== "" ? f.icon : "·"}
                          </Text>
                        </Pressable>
                        <TextInput
                          accessibilityLabel={`${t.editorFields.fieldName} ${i + 1}`}
                          placeholder={t.editorFields.fieldNamePlaceholder}
                          value={f.name}
                          onChangeText={(text) =>
                            setFields((rows) => rows.map((row, j) => (j === i ? { ...row, name: text } : row)))
                          }
                          autoCapitalize="sentences"
                          /* Phase 7's font-scale sweep (the §190 lesson, applied
                           * to the editor): at scale 1.3 the row's three fixed
                           * 62dp controls starve this input below its content
                           * width and min-width:auto pushed the row out of the
                           * card — the input YIELDS (min-w-0; the text scrolls
                           * inside it natively, nothing is lost). */
                          className={`min-w-0 flex-1 ${INPUT_CLASS}`}
                        />
                        {/* §137 M3: the row's own copy button — the DRAFT
                         *  value (what is typed), before the remove X. */}
                        <CompactCopyButton
                          ariaLabel={t.editorFields.copyFieldValueAria(f.name || `#${i + 1}`)}
                          copiedAriaLabel={t.editorFields.copiedFieldValueAria(f.name || `#${i + 1}`)}
                          disabled={f.value === ""}
                          onPress={() => copyDraftField(i)}
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t.editorFields.removeField(f.name, i)}
                          onPress={() => setFields((rows) => rows.filter((_, j) => j !== i))}
                          className="min-h-touch min-w-touch items-center justify-center rounded-control border border-line active:opacity-80 dark:border-line-night"
                        >
                          <IcX
                            className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                            accessibilityElementsHidden
                          />
                        </Pressable>
                      </View>
                      {/* UX Round 17 (§194 ask 9): the field VALUE seat is its
                       * own component — each row owns a spawn-focus hook
                       * (a hook cannot ride the map's callback). */}
                      <FieldValueInput
                        ariaLabel={`${t.editorFields.fieldValuePlaceholder} ${f.name || i + 1}`}
                        placeholder={t.editorFields.fieldValuePlaceholder}
                        value={f.value}
                        onChangeDraftValue={(text) => setFields((rows) => rows.map((row, j) => (j === i ? { ...row, value: text } : row)))}
                        className={sc(`${INPUT_CLASS} min-h-touch items-start py-3 text-left`)}
                      />
                    </View>
                  ))
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.editorFields.addField}
                  onPress={() => setFields((rows) => [...rows, { name: "", value: "" }])}
                  className="min-h-touch flex-row items-center justify-center gap-1.5 rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night"
                >
                  <IcPlus className={sc("h-glyph w-glyph text-brand")} accessibilityElementsHidden />
                  <Text className={sc("text-button text-brand dark:text-brand")}>
                    {t.editorFields.addField}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {isItem ? (
              <View className={sc("min-h-touch flex-row items-center justify-between gap-3 rounded-card border border-line bg-surface px-screen py-2 dark:border-line-night dark:bg-surface-night")}>
                <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>
                  {t.editorFields.secret}
                </Text>
                <TokenSwitch
                  value={isSecret}
                  onValueChange={setIsSecret}
                  dark={dark}
                  label={t.editorFields.secret}
                  /* §137 M3 (ask 12) mirrored the desktop's U45 light-red
                   * secret track; M4's parity matrix found the desktop's
                   * U50 retirement (its §158 — the owner's explicit
                   * "every ON toggle is green") and aligned this seat: the
                   * secret toggle speaks the conventional GREEN now, one
                   * switch voice across BOTH clients (the class-only change;
                   * the variant lever stays on TokenSwitch for a one-word
                   * revert if the owner asks for the red back). */
                />
              </View>
            ) : null}

            {target.mode === "newMember" ? null : (
              <View className={sc("min-h-touch flex-row items-center justify-between gap-3 rounded-card border border-line bg-surface px-screen py-2 dark:border-line-night dark:bg-surface-night")}>
                <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>
                  {t.editorFields.pinned}
                </Text>
                <TokenSwitch
                  value={pinned}
                  /* UX Round 17 (§194 ask 5): the cap — flipping a NEW pin
                   * on at a level that already holds five refuses through
                   * the sheet's error banner (the switch stays off); a
                   * re-pin of an already-pinned entry and every un-pin
                   * pass. */
                  onValueChange={(next) => {
                    if (next && !initial.pinned && pinCapReached !== undefined && pinCapReached(isItem ? "item" : "group", categoryId)) {
                      setError(t.quick.pinCapToast);
                      return;
                    }
                    setPinned(next);
                  }}
                  dark={dark}
                  label={t.editorFields.pinned}
                />
              </View>
            )}

            {/* §59 (Phase 2.5) + S9 (2026-12-18, the desktop S6 §138 mirror)
             * + §139 A4 (the flip): the three-way visibility control —
             * full shows the value in the open and is the CREATE default
             * + the absent-key read ("by default nothing is secret");
             * partial shows the gated last-4 hint; masked is the spelled
             * level the save writes — the explicit redaction choice.
             * showLast4 stays the master gate for hints; this never
             * changes what is copied.
             * S9: the control rides behind a compact disclosure (the
             * Advanced pattern) whose collapsed row names the label AND
             * the current mode — one expansion for a rarely used setting;
             * never a binary toggle. The desktop's radiogroup,
             * mobile-shaped (three buttons, role=radio), byte-identical
             * inside. */}
            {isItem ? (
              <View className="gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t.editorFields.visibility} · ${modeWordOf(visibility, t.editorFields)}`}
                  accessibilityState={{ expanded: visibilityOpen }}
                  onPress={() => setVisibilityOpen((v) => !v)}
                  className="min-h-touch flex-row items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
                >
                  <Text className={sc("text-body text-ink dark:text-ink-night")}>
                    {t.editorFields.visibility} · {modeWordOf(visibility, t.editorFields)}
                  </Text>
                  {visibilityOpen ? (
                    <IcChevronDown
                      className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                      accessibilityElementsHidden
                    />
                  ) : (
                    <IcChevronRight
                      className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                      accessibilityElementsHidden
                    />
                  )}
                </Pressable>
                {visibilityOpen ? (
                  <>
                    <View className="flex-row gap-2">
                      {(
                        [
                          { level: "masked", label: t.editorFields.visibilityMasked, note: t.editorFields.visibilityMaskedNote },
                          { level: "partial", label: t.editorFields.visibilityPartial, note: t.editorFields.visibilityPartialNote },
                          { level: "full", label: t.editorFields.visibilityFull, note: t.editorFields.visibilityFullNote },
                        ] as const
                      ).map((opt) => (
                        <Pressable
                          key={opt.level}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: visibility === opt.level }}
                          accessibilityLabel={`${t.editorFields.visibility}: ${opt.label}`}
                          onPress={() => setVisibility(opt.level)}
                          className={`min-h-touch flex-1 items-center justify-center rounded-control border px-2 active:opacity-80 ${
                            visibility === opt.level
                              ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                              : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                          }`}
                        >
                          <Text
                            className={sc(`text-body ${
                              visibility === opt.level
                                ? "font-medium text-brand dark:text-brand"
                                : "text-ink dark:text-ink-night"
                            }`)}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    {visibility !== "masked" ? (
                      <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                        {visibility === "partial" ? t.editorFields.visibilityHintPartial : t.editorFields.visibilityHintFull}
                      </Text>
                    ) : null}
                  </>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        )}
        </View>
        {/* docs/picker/SPEC.md §3: the ONE picker sheet — an absolute
         * overlay inside this Modal, over the (still mounted) form. The
         * sheet never writes state: a pick hands the mark back and the
         * commit here keeps the §139 A10 one-mark invariant (UX Round 15:
         * each pick clears the other side). */}
        {picker === null ? null : picker.seat === "entry" ? (
          <IconPickerSheet
            mode="both"
            initialTab={iconMode}
            name={name}
            icon={icon}
            iconName={iconName}
            onPick={(side, value) => {
              setIconName(side === "icon" ? value : "");
              setIcon(side === "emoji" ? value : "");
              setPicker(null);
            }}
            onRemove={() => {
              setIcon("");
              setIconName("");
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
        ) : (
          <IconPickerSheet
            mode="emoji"
            initialTab="emoji"
            name={fields[picker.index]?.name ?? ""}
            icon={fields[picker.index]?.icon ?? ""}
            iconName=""
            onPick={(_side, emoji) => {
              setFields((rows) => rows.map((row, j) => (j === picker.index ? { ...row, icon: emoji } : row)));
              setPicker(null);
            }}
            onRemove={() => {
              setFields((rows) => rows.map((row, j) => (j === picker.index ? { ...row, icon: "" } : row)));
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
        )}
        {/* docs/picker/SPEC.md §9: the status bar icons follow the theme
         * INSIDE this Modal. RN copies the activity's icon colour to the
         * dialog window once, synchronously after show() — before the
         * dialog's first layout; a StatusBar mounted in the Modal
         * re-applies the style to every open window after it is up. */}
        <StatusBar style={dark ? "light" : "dark"} />
        {/* §114: the dirty-close guard — a dirty draft's "Discard changes?"
            * (§8.2's title), stacked on top as its own transparent Modal;
            * the scrim and system back are "Keep editing" (never the
            * destructive side). The body names the draft — the typed name
            * if there is one, else the sheet's own title. */}
        {/* UX Round 16 A5: the rich → plain strip guard (the document
            editor's own pair — the words stay, the formatting goes). */}
        {valueStripOpen ? (
          <ConfirmDialog
            dark={dark}
            title={t.richDoc.stripTitle}
            cancelLabel={t.richDoc.stripKeep}
            confirmLabel={t.richDoc.stripConfirm}
            onCancel={() => setValueStripOpen(false)}
            onConfirm={() => {
              setValue(DocumentPlainText(value));
              setValueStripOpen(false);
            }}
          >
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
              {t.richDoc.stripBody(name.trim() !== "" ? name.trim() : title)}
            </Text>
          </ConfirmDialog>
        ) : null}
        {guard === "confirming" ? (
          <ConfirmDialog
            dark={dark}
            title={t.strings.editor.dirtyCloseTitle}
            cancelLabel={t.editorDirty.keepEditing}
            confirmLabel={t.editorDirty.discard}
            onCancel={() => setGuard((g) => nextGuardState(g, { type: "keepEditing" }))}
            onConfirm={() => setGuard((g) => nextGuardState(g, { type: "discard" }))}
          >
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
              {t.editorDirty.body(name.trim() !== "" ? name.trim() : title)}
            </Text>
          </ConfirmDialog>
        ) : null}
      </View>
    </Modal>
  );
}

/* ── the category picker (an in-sheet level, not a nested modal) ────────── */

/* §180 ask 9: exported for the login sheet (the same folder picker). */
export function CategoryPicker({
  categories,
  selected,
  dispatch,
  onPick,
  onCreated,
  onBack,
}: {
  categories: ReadonlyArray<LibraryCategory>;
  selected: string | null;
  dispatch: DispatchFn;
  onPick: (id: string | null) => void;
  onCreated: (category: LibraryCategory) => void;
  onBack: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const [creating, setCreating] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [error, setError] = useState<string | null>(null);
  /* §89: the measured top-pin (one rule, every vertical scroller). */
  const top = useTopAlignedScroll();

  const addFolder = () => {
    const trimmed = folderName.trim();
    if (trimmed === "") {
      return;
    }
    setError(null);
    try {
      const r = dispatch("createCategory", { name: trimmed });
      if (r["ok"] === true && typeof r["id"] === "string") {
        onCreated({ id: r["id"] as string, name: trimmed, entryCount: 0, icon: "", iconName: "" });
        return;
      }
      setError(typeof r["error"] === "string" ? (r["error"] as string) : SAVE_FAILED);
    } catch {
      setError(SAVE_FAILED);
    }
  };

  return (
    <ScrollView
      className="flex-1"
      /* §89: onLayout + minHeight — the inline category-creation pane
       * pins from the top like every other vertical scroller. */
      onLayout={top.onLayout}
      contentContainerStyle={[
        { gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
        top.contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.editorFields.pickCategory}
        onPress={onBack}
        className="min-h-touch flex-row items-center gap-0.5 self-start rounded-control px-3 active:opacity-80"
      >
        <IcChevronLeft
          className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
          accessibilityElementsHidden
        />
        <Text className={sc("text-button text-brand dark:text-brandNight")}>
          {t.editorFields.pickCategory}
        </Text>
      </Pressable>

      {error !== null ? (
        <View
          accessibilityRole="alert"
          className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
        >
          <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>{error}</Text>
        </View>
      ) : null}

      <PickerRow
        label={t.editorFields.noneCategory}
        glyph="none"
        selected={selected === null}
        onPress={() => onPick(null)}
      />
      {categories.map((category) => (
        <PickerRow
          key={category.id}
          label={category.name}
          glyph="category"
          selected={selected === category.id}
          onPress={() => onPick(category.id)}
        />
      ))}

      {creating ? (
        <View className="gap-2 rounded-control border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
          <TextInput
            accessibilityLabel={t.editorFields.newFolder}
            placeholder={t.editorFields.name}
            value={folderName}
            onChangeText={setFolderName}
            autoCapitalize="sentences"
            className={sc(INPUT_CLASS)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.editorFields.addFolder}
            onPress={addFolder}
            className={sc("min-h-cta items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
          >
            <Text className={sc("text-button text-onBrand")}>{t.editorFields.addFolder}</Text>
          </Pressable>
        </View>
      ) : (
        <PickerRow
          label={t.editorFields.newFolderInline}
          glyph="new"
          selected={false}
          onPress={() => setCreating(true)}
        />
      )}
    </ScrollView>
  );
}

function PickerRow({
  label,
  glyph,
  selected,
  onPress,
}: {
  label: string;
  glyph: "none" | "category" | "new";
  selected: boolean;
  onPress: () => void;
}) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={sc(`min-h-menu flex-row items-center gap-3 rounded-control border px-screen active:opacity-80 ${
        selected
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
      }`)}
    >
      {glyph === "category" ? <EntryTile kind="category" isSecret={false} /> : null}
      <Text
        className={sc(`flex-1 text-body ${
          glyph === "new"
            ? "font-medium text-brand"
            : selected
              ? "font-medium text-brand dark:text-brand"
              : "text-ink dark:text-ink-night"
        }`)}
      >
        {label}
      </Text>
      {selected ? (
        <IcCheck
          className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
          accessibilityElementsHidden
        />
      ) : null}
    </Pressable>
  );
}
