/**
 * The whole-document editor (the library-UX round — §40's "later" promise
 * kept): one document group's content, editable in place. Plain documents
 * edit and save byte-exact through the existing `setGroupDocument` verb
 * (the same one the desktop's re-paste rides); rich documents (the §57
 * sentinel) open with the honest notice instead — their formatting lives
 * in the desktop's rich editor, and saving stripped text would drop it.
 *
 * One full-screen RN Modal (the EditorSheet pattern): Cancel | title | Save
 * header, the document in a tall mono TextInput, the live stats line (the
 * detail's own chars · lines voice), and the dirty-close guard (§53/§114 —
 * the confirm's destructive side is DISCARD, the guard's own semantics).
 *
 * §86/§87: the carrier holds the dark class (an RN Modal is its own native
 * root). §81 discipline: button/header/alert roles only. Tokens only.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { DocumentPlainText, IsRichDocument } from "@clavis/core";
import type { LibraryRow } from "../core/libraryModel";
import type { DispatchFn, ShowToastOpts } from "./EntryDetail";
import { ConfirmDialog } from "./ConfirmDialog";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { docEditor, editorDirty, editorToasts, strings } from "../strings";

/** The save-failure fallback when the core's error string is unusable. */
const SAVE_FAILED = "Could not save. Try again.";

/** The mono variant — documents are content, not secrets, but the editor
 *  keeps the app's mono voice for long-form text (the desktop's document
 *  editor does the same). */
const MONO_STYLE = { fontFamily: "monospace" } as const;

export function DocumentEditorSheet({
  row,
  dispatch,
  dark,
  onClose,
  onSaved,
}: {
  /** The document group being edited (isDocument by construction). */
  row: LibraryRow;
  dispatch: DispatchFn;
  /** §86: the root carries the dark class (RN Modal = a separate root). */
  dark: boolean;
  onClose: () => void;
  /** A successful save — the caller toasts, refreshes, and closes. */
  onSaved: (message: string) => void;
}) {
  /* The document is fetched ONCE on mount (getGroupDocument — the state
   * snapshot never carries it, D12); the draft dies with the sheet. */
  const [initial, setInitial] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardOpen, setGuardOpen] = useState(false);
  /* §89: the measured top-pin for the editor's own scroll body. */
  const top = useTopAlignedScroll();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    try {
      const r = dispatch("getGroupDocument", { id: row.id });
      if (r["ok"] === true && typeof r["document"] === "string") {
        const text = r["document"] as string;
        setInitial(text);
        setDraft(text);
        return;
      }
    } catch {
      // A failed fetch leaves the loading hint; nothing leaks.
    }
    setInitial("");
    setDraft("");
  }, [dispatch, row.id]);

  /* Rich documents (the §57 sentinel) never take the editor — the notice
   * explains, the plain text renders read-only, and the only way out is
   * Close (the desktop's rich editor owns the formatting). */
  const isRich = useMemo(() => initial !== null && IsRichDocument(initial), [initial]);

  const canSave =
    !isRich && initial !== null && draft !== null && draft !== initial && !saving;

  /** §114: every close path funnels here — a clean (or rich) sheet closes
   *  directly, a dirty draft asks "Discard changes?" first. */
  const requestClose = () => {
    if (isRich || draft === null || initial === null || draft === initial) {
      onClose();
      return;
    }
    setGuardOpen(true);
  };

  const save = () => {
    if (!canSave || draft === null) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const r = dispatch("setGroupDocument", { id: row.id, document: draft });
      if (r["ok"] === true) {
        onSaved(editorToasts.saved(row.name));
        return; // the caller closes the sheet
      }
      setError(typeof r["error"] === "string" ? (r["error"] as string) : SAVE_FAILED);
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  /* The live stats line (the detail's own voice): runes, not UTF-16 units —
   * the core counts runes for docChars (service parity). */
  const stats = useMemo(() => {
    const text = draft ?? "";
    const chars = [...text].length;
    const lines = text === "" ? 0 : text.split("\n").length;
    return docEditor.stats(chars, lines);
  }, [draft]);

  return (
    <Modal animationType="slide" onRequestClose={requestClose} statusBarTranslucent>
      {/* §86/§87: the carrier holds the dark class and fills the root. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 bg-canvas dark:bg-canvas-night">
          {/* header: Cancel | title | Save */}
          <View className="flex-row items-center justify-between gap-2 border-b border-line px-4 pb-3 pt-12 dark:border-line-night">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.editor.cancel}
              onPress={requestClose}
              className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
            >
              <Text className="text-base font-medium text-brand">{strings.editor.cancel}</Text>
            </Pressable>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className="flex-1 text-center text-lg font-semibold text-ink dark:text-ink-night"
            >
              {isRich ? docEditor.title : docEditor.title}
            </Text>
            {isRich ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.copy.label}
                onPress={onClose}
                className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
              >
                <Text className="text-base font-medium text-brand">Close</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.editor.save}
                onPress={save}
                disabled={!canSave}
                className={`min-h-11 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80 ${
                  canSave ? "" : "opacity-50"
                }`}
              >
                <Text className="text-base font-medium text-onBrand">{strings.editor.save}</Text>
              </Pressable>
            )}
          </View>

          {draft === null ? (
            <View className="flex-1 items-center justify-center px-4">
              <Text className="text-base text-ink-muted dark:text-ink-muted-night">…</Text>
            </View>
          ) : isRich ? (
            /* The rich-document surface: the honest notice + the plain
             * text, read-only (formatting edits happen in the desktop's
             * rich editor — saving stripped text would drop them). */
            <ScrollView
              className="flex-1"
              onLayout={top.onLayout}
              contentContainerStyle={[
                { gap: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
                top.contentContainerStyle,
              ]}
            >
              <View
                accessibilityRole="alert"
                className="rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night"
              >
                <Text className="text-sm text-ink dark:text-ink-night">{docEditor.richNote}</Text>
              </View>
              <View className="rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
                <Text selectable className="text-base text-ink dark:text-ink-night">
                  {DocumentPlainText(initial ?? "")}
                </Text>
              </View>
              <Text className="text-xs text-ink-muted dark:text-ink-muted-night">{stats}</Text>
            </ScrollView>
          ) : (
            <ScrollView
              ref={scrollRef}
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              onLayout={top.onLayout}
              contentContainerStyle={[
                { gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
                top.contentContainerStyle,
              ]}
            >
              {error !== null ? (
                <View
                  accessibilityRole="alert"
                  className="rounded-lg border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
                >
                  <Text className="text-sm text-dangerText dark:text-dangerText-night">{error}</Text>
                </View>
              ) : null}
              <View className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
                <TextInput
                  accessibilityLabel={docEditor.title}
                  value={draft}
                  onChangeText={setDraft}
                  autoCorrect={false}
                  autoCapitalize="none"
                  multiline
                  style={MONO_STYLE}
                  className="min-h-80 items-start py-2 text-left text-base text-ink dark:text-ink-night"
                />
              </View>
              <Text className="text-xs text-ink-muted dark:text-ink-muted-night">{stats}</Text>
            </ScrollView>
          )}
        </View>
        {/* §114: the dirty-close guard — the §8.2 title, the desktop §53's
         *  sentences; the confirm side is DISCARD (the destructive side). */}
        {guardOpen ? (
          <ConfirmDialog
            dark={dark}
            title={strings.editor.dirtyCloseTitle}
            cancelLabel={editorDirty.keepEditing}
            confirmLabel={editorDirty.discard}
            onCancel={() => setGuardOpen(false)}
            onConfirm={() => {
              setGuardOpen(false);
              onClose();
            }}
          >
            <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
              {editorDirty.body(row.name)}
            </Text>
          </ConfirmDialog>
        ) : null}
      </View>
    </Modal>
  );
}
