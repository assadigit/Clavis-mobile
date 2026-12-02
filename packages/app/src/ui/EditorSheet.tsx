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
 * §81 discipline: accessibilityRole button/header/alert only. Tokens only.
 */

import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { EmojiPickerLevel } from "./EmojiPicker";
import type { LibraryCategory, LibraryRow } from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import { EntryTile } from "./TypeGlyph";
import { TokenSwitch } from "./TokenSwitch";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { editorFields, editorToasts, strings } from "../strings";

/* ── the targets ────────────────────────────────────────────────────────── */

export type EditorTarget =
  | { readonly mode: "newItem" }
  | { readonly mode: "editItem"; readonly row: LibraryRow }
  | { readonly mode: "newGroup" }
  | { readonly mode: "editGroup"; readonly row: LibraryRow }
  | { readonly mode: "newMember"; readonly groupId: string }
  | { readonly mode: "newFolder" };

export interface EditorSheetProps {
  target: EditorTarget;
  categories: ReadonlyArray<LibraryCategory>;
  dispatch: DispatchFn;
  /** §86: the root carries the dark class (RN Modal = a separate native root). */
  dark: boolean;
  onClose: () => void;
  /** A successful save — the caller toasts, refreshes, and rebuilds stacks. */
  onSaved: (message: string) => void;
}

/* ── small shared pieces ────────────────────────────────────────────────── */

function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-sm font-medium text-ink dark:text-ink-night">{children}</Text>
      {hint !== undefined ? (
        <Text className="text-xs text-ink-muted dark:text-ink-muted-night">{hint}</Text>
      ) : null}
    </View>
  );
}

const INPUT_CLASS =
  "min-h-11 rounded-lg border border-line bg-surface px-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night";

/** The mono variant — secrets and keys (the desktop's --font-mono fields). */
const MONO_STYLE = { fontFamily: "monospace" } as const;

/** "a, b ,c" → ["a","b","c"] (desktop cleanTags does the rest). */
function parseTags(text: string): string[] {
  return text
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t !== "");
}

/** The save-failure fallback when the core's error string is unusable. */
const SAVE_FAILED = "Could not save. Try again.";

/* ── the sheet ──────────────────────────────────────────────────────────── */

export function EditorSheet({
  target,
  categories,
  dispatch,
  dark,
  onClose,
  onSaved,
}: EditorSheetProps) {
  const isItem = target.mode === "newItem" || target.mode === "editItem" || target.mode === "newMember";
  const isFolder = target.mode === "newFolder";

  const [name, setName] = useState(() =>
    target.mode === "editItem" || target.mode === "editGroup" ? target.row.name : "",
  );
  /* §88: the owner-picked emoji ("" = none — the type glyph). */
  const [icon, setIcon] = useState(() =>
    target.mode === "editItem" || target.mode === "editGroup" ? target.row.icon : "",
  );
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [key, setKey] = useState(() => (target.mode === "editItem" ? target.row.key : ""));
  // §86/T3: the edited item's value, fetched ON DEMAND (getValue) — the only
  // value in this sheet, and it dies with the sheet (like ItemDetail's reveal).
  const [value, setValue] = useState(() => {
    if (target.mode !== "editItem") {
      return "";
    }
    try {
      const r = dispatch("getValue", { id: target.row.id });
      return r["ok"] === true && typeof r["value"] === "string" ? (r["value"] as string) : "";
    } catch {
      return "";
    }
  });
  const [note, setNote] = useState(() => (target.mode === "editItem" ? target.row.note : ""));
  const [categoryId, setCategoryId] = useState<string | null>(() =>
    target.mode === "editItem" || target.mode === "editGroup" ? target.row.categoryId : null,
  );
  const [tagsText, setTagsText] = useState(() =>
    target.mode === "editItem" || target.mode === "editGroup" ? target.row.tags.join(", ") : "",
  );
  const [isSecret, setIsSecret] = useState(() =>
    target.mode === "editItem" ? target.row.isSecret : true,
  );
  const [pinned, setPinned] = useState(() =>
    target.mode === "editGroup" ? target.row.pinned : false,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  /* §89: the measured top-pin for the editor's own scroll body. */
  const top = useTopAlignedScroll();

  /* The picker's own list — categories plus anything created inline. */
  const [createdCategories, setCreatedCategories] = useState<LibraryCategory[]>([]);
  const allCategories = useMemo(() => [...categories, ...createdCategories], [categories, createdCategories]);
  const categoryName = useMemo(
    () => allCategories.find((c) => c.id === categoryId)?.name ?? null,
    [allCategories, categoryId],
  );

  const title = isFolder
    ? editorFields.newFolder
    : target.mode === "editItem"
      ? editorFields.editItem
      : target.mode === "editGroup"
        ? editorFields.editGroup
        : target.mode === "newGroup"
          ? editorFields.newGroup
          : editorFields.newItem;

  const nameOk = name.trim() !== "";
  const valueOk = !isItem || value.trim() !== "";
  const canSave = nameOk && valueOk && !saving;

  const save = () => {
    if (!canSave) {
      setError(nameOk ? editorFields.valueRequired : editorFields.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const r = runSave();
      if (r["ok"] === true) {
        onSaved(
          target.mode === "newFolder"
            ? editorToasts.folderAdded(name.trim())
            : target.mode === "editItem" || target.mode === "editGroup"
              ? editorToasts.saved(name.trim())
              : editorToasts.added(name.trim()),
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

  /** The target's dispatch — one save, one action (§9.2). */
  const runSave = (): Record<string, unknown> => {
    const cat = categoryId !== null ? { categoryId } : {};
    const catPatch = { categoryId: categoryId ?? "" };
    const tags = parseTags(tagsText);
    const iconPatch = { icon }; // §88: "" clears (the key drops from the file)
    switch (target.mode) {
      case "newItem":
        return dispatch("createItem", {
          input: { name: name.trim(), ...iconPatch, value, key: key.trim(), note, ...cat, tags, isSecret, pinned },
        });
      case "editItem":
        return dispatch("updateItem", {
          id: target.row.id,
          patch: { name: name.trim(), ...iconPatch, value, key: key.trim(), note, ...catPatch, tags, isSecret, pinned },
        });
      case "newMember":
        return dispatch("createItemInGroup", {
          groupId: target.groupId,
          input: { name: name.trim(), ...iconPatch, value, key: key.trim(), note, ...cat, tags, isSecret },
        });
      case "newGroup":
        return dispatch("createGroup", {
          input: { name: name.trim(), ...iconPatch, ...cat, tags, pinned, itemIds: [] },
        });
      case "editGroup":
        return dispatch("updateGroup", {
          id: target.row.id,
          patch: { name: name.trim(), ...iconPatch, ...catPatch, tags, pinned },
        });
      case "newFolder":
        return dispatch("createCategory", { name: name.trim() });
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {/* §86: the carrier holds the dark class (dark: variants are
       *  descendant-scoped under the class strategy, and an RN Modal is
       *  its own native root — the app's carrier does not reach it).
       *  §87: the carrier must also fill the Modal's root (flex-1) — a
       *  content-sized carrier collapses the full-screen sheet below it. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 bg-canvas dark:bg-canvas-night">
        {/* header: Cancel | title | Save */}
        <View className="flex-row items-center justify-between gap-2 border-b border-line px-4 pb-3 pt-12 dark:border-line-night">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.editor.cancel}
            onPress={onClose}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-base font-medium text-brand">{strings.editor.cancel}</Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            className="flex-1 text-center text-lg font-semibold text-ink dark:text-ink-night"
          >
            {title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.editor.save}
            onPress={save}
            disabled={!canSave}
            className={`min-h-11 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80 ${
              canSave ? "" : "opacity-50"
            }`}
          >
            <Text className="text-base font-medium text-onBrand">
              {saving ? editorFields.saving : strings.editor.save}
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
        ) : iconPickerOpen ? (
          /* §88: the emoji level — an in-sheet swap exactly like the
           *  CategoryPicker; the picked emoji lands in the icon state. */
          <EmojiPickerLevel
            selected={icon}
            onPick={(emoji) => {
              setIcon(emoji);
              setIconPickerOpen(false);
            }}
            onClear={() => {
              setIcon("");
              setIconPickerOpen(false);
            }}
            onBack={() => setIconPickerOpen(false)}
          />
        ) : (
          <ScrollView
            className="flex-1"
            /* §89: onLayout + minHeight — the editor's field column pins
             * from the top of the sheet body (a short item form — name plus
             * value — is exactly the short-content case). */
            onLayout={top.onLayout}
            contentContainerStyle={[
              { gap: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
              top.contentContainerStyle,
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {error !== null ? (
              <View
                accessibilityRole="alert"
                className="rounded-lg border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
              >
                <Text className="text-sm text-dangerText dark:text-dangerText-night">{error}</Text>
              </View>
            ) : null}

            <View className="gap-2">
              <FieldLabel>{editorFields.name}</FieldLabel>
              <TextInput
                accessibilityLabel={editorFields.name}
                placeholder={editorFields.namePlaceholder}
                value={name}
                onChangeText={setName}
                autoCapitalize="sentences"
                className={INPUT_CLASS}
              />
            </View>

            {/* §88: the icon — one emoji per entry, the full picker set. */}
            {isFolder ? null : (
              <View className="gap-2">
                <FieldLabel>{editorFields.icon}</FieldLabel>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={editorFields.icon}
                  onPress={() => setIconPickerOpen(true)}
                  className={`flex-row items-center justify-between gap-2 active:opacity-80 ${INPUT_CLASS}`}
                >
                  {icon !== "" ? (
                    <Text className="text-xl">{icon}</Text>
                  ) : (
                    <Text className="text-base text-ink-muted dark:text-ink-muted-night">
                      {editorFields.iconChangeHint}
                    </Text>
                  )}
                  <Text className="text-base text-ink-muted dark:text-ink-muted-night">›</Text>
                </Pressable>
              </View>
            )}

            {isItem ? (
              <>
                <View className="gap-2">
                  <FieldLabel hint={editorFields.keyHint}>{editorFields.key}</FieldLabel>
                  <TextInput
                    accessibilityLabel={editorFields.key}
                    placeholder={editorFields.keyPlaceholder}
                    value={key}
                    onChangeText={setKey}
                    autoCorrect={false}
                    autoCapitalize="none"
                    style={MONO_STYLE}
                    className={INPUT_CLASS}
                  />
                </View>
                <View className="gap-2">
                  <FieldLabel>{editorFields.value}</FieldLabel>
                  <TextInput
                    accessibilityLabel={editorFields.value}
                    placeholder={editorFields.valuePlaceholder}
                    value={value}
                    onChangeText={setValue}
                    autoCorrect={false}
                    autoCapitalize="none"
                    multiline
                    style={MONO_STYLE}
                    className={`${INPUT_CLASS} min-h-24 items-start py-3 text-left`}
                  />
                </View>
                <View className="gap-2">
                  <FieldLabel>{editorFields.note}</FieldLabel>
                  <TextInput
                    accessibilityLabel={editorFields.note}
                    placeholder={editorFields.notePlaceholder}
                    value={note}
                    onChangeText={setNote}
                    multiline
                    className={`${INPUT_CLASS} min-h-16 items-start py-3 text-left`}
                  />
                </View>
              </>
            ) : null}

            {isFolder ? null : (
              <>
                <View className="gap-2">
                  <FieldLabel>{editorFields.category}</FieldLabel>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={editorFields.category}
                    onPress={() => setPickerOpen(true)}
                    className={`flex-row items-center justify-between gap-2 active:opacity-80 ${INPUT_CLASS}`}
                  >
                    <Text className="text-base text-ink dark:text-ink-night">
                      {categoryName ?? editorFields.noneCategory}
                    </Text>
                    <Text className="text-base text-ink-muted dark:text-ink-muted-night">›</Text>
                  </Pressable>
                </View>

                <View className="gap-2">
                  <FieldLabel>{editorFields.tags}</FieldLabel>
                  <TextInput
                    accessibilityLabel={editorFields.tags}
                    placeholder={editorFields.tagsPlaceholder}
                    value={tagsText}
                    onChangeText={setTagsText}
                    autoCorrect={false}
                    autoCapitalize="none"
                    className={INPUT_CLASS}
                  />
                </View>
              </>
            )}

            {isItem ? (
              <View className="flex-row items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-2 dark:border-line-night dark:bg-surface-night">
                <Text className="flex-1 text-base text-ink dark:text-ink-night">
                  {editorFields.secret}
                </Text>
                <TokenSwitch
                  value={isSecret}
                  onValueChange={setIsSecret}
                  dark={dark}
                  label={editorFields.secret}
                />
              </View>
            ) : null}

            {target.mode === "newMember" ? null : (
              <View className="flex-row items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-2 dark:border-line-night dark:bg-surface-night">
                <Text className="flex-1 text-base text-ink dark:text-ink-night">
                  {editorFields.pinned}
                </Text>
                <TokenSwitch
                  value={pinned}
                  onValueChange={setPinned}
                  dark={dark}
                  label={editorFields.pinned}
                />
              </View>
            )}
          </ScrollView>
        )}
        </View>
      </View>
    </Modal>
  );
}

/* ── the category picker (an in-sheet level, not a nested modal) ────────── */

function CategoryPicker({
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
        onCreated({ id: r["id"] as string, name: trimmed, entryCount: 0 });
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
        accessibilityLabel={editorFields.pickCategory}
        onPress={onBack}
        className="min-h-11 items-center justify-center self-start rounded-lg px-3 active:opacity-80"
      >
        <Text className="text-base font-medium text-brand">‹ {editorFields.pickCategory}</Text>
      </Pressable>

      {error !== null ? (
        <View
          accessibilityRole="alert"
          className="rounded-lg border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
        >
          <Text className="text-sm text-dangerText dark:text-dangerText-night">{error}</Text>
        </View>
      ) : null}

      <PickerRow
        label={editorFields.noneCategory}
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
        <View className="gap-2 rounded-lg border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
          <TextInput
            accessibilityLabel={editorFields.newFolder}
            placeholder={editorFields.name}
            value={folderName}
            onChangeText={setFolderName}
            autoCapitalize="sentences"
            className={INPUT_CLASS}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editorFields.addFolder}
            onPress={addFolder}
            className="min-h-11 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
          >
            <Text className="text-base font-medium text-onBrand">{editorFields.addFolder}</Text>
          </Pressable>
        </View>
      ) : (
        <PickerRow
          label={editorFields.newFolderInline}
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-3 rounded-lg border px-4 active:opacity-80 ${
        selected
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
      }`}
    >
      {glyph === "category" ? <EntryTile kind="category" isSecret={false} /> : null}
      <Text
        className={`flex-1 text-base ${
          glyph === "new"
            ? "font-medium text-brand"
            : selected
              ? "font-medium text-brand dark:text-brand"
              : "text-ink dark:text-ink-night"
        }`}
      >
        {label}
      </Text>
      {selected ? <Text className="text-base font-medium text-brand">✓</Text> : null}
    </Pressable>
  );
}
