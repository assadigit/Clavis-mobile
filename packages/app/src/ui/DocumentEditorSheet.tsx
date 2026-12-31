/**
 * The whole-document editor (the library-UX round — §40's "later" promise
 * kept), dual-mode since the W5 round (A8, DECISIONS §57 mobile-shaped):
 * one document group's content, editable in place as PLAIN text (byte-
 * exact through `setGroupDocument`, the same verb the desktop's re-paste
 * rides) or as RICH text (the RichDocEditor composer — the sentinel +
 * keeplist HTML the desktop's WYSIWYG writes, guarded by sanitizeRichHtml
 * at the save boundary).
 *
 * The mode lives in the stored string itself (the rich sentinel), never
 * in separate state — a rich document opens directly in rich mode, a
 * plain document in plain, and the DocModeToggle (the desktop's
 * doc-mode-toggle.tsx) converts between them: plain → rich is lossless
 * (one paragraph per line, plainToRich); rich → plain with formatting
 * present asks first (the strip pair — stripTitle/stripKeep/stripConfirm,
 * the §53 guard pattern) because the words are kept but the styling is
 * lost. The desktop-faithful dirty-close guard stays (§53/§114 — the
 * confirm's destructive side is DISCARD).
 *
 * One full-screen RN Modal (the EditorSheet pattern): Cancel | title |
 * Save header, the mode toggle row, the editor, the live stats line (the
 * detail's own chars · lines voice — over the PLAIN text in rich mode,
 * the numbers the core reports), and the rich hint under the composer.
 *
 * §86/§87: the carrier holds the dark class (an RN Modal is its own native
 * root). §81 discipline: button/header/radio/toolbar roles only. Tokens only.
 */

import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { StatusBar } from "expo-status-bar";
import { DocumentPlainText, IsRichDocument, RichSentinel } from "@clavis/core";
import {
  htmlFromRichDoc,
  plainToRich,
  richHasFormatting,
  sanitizeRichHtml,
} from "@clavis/core/src/store/richtext-sanitize";
import { RichDocEditor } from "./RichDocEditor";
import type { LibraryRow } from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import { ConfirmDialog } from "./ConfirmDialog";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { mapTypedDigits } from "../core/farsiDigits";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The editor's two presentations of one document (the desktop's
 *  doc-mode-toggle.tsx DocMode) — the mode lives in the stored string. */
type DocMode = "plain" | "rich";

/** The mono variant — plain documents are content, not secrets, but the
 *  editor keeps the app's mono voice for long-form text (the desktop's
 *  document editor does the same). */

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
  const sc = useSc();
  const t = useStrings();

  /* The document is fetched ONCE on mount (getGroupDocument — the state
   * snapshot never carries it, D12); the draft dies with the sheet. The
   * mode follows the fetched bytes: a rich doc opens in rich mode. */
  const [initial, setInitial] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [mode, setMode] = useState<DocMode>("plain");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardOpen, setGuardOpen] = useState(false);
  /* A8: the rich → plain formatting-loss guard (the strip pair). */
  const [stripOpen, setStripOpen] = useState(false);
  /* §89: the measured top-pin for the editor's own scroll body. */
  const top = useTopAlignedScroll();

  useEffect(() => {
    try {
      const r = dispatch("getGroupDocument", { id: row.id });
      if (r["ok"] === true && typeof r["document"] === "string") {
        const text = r["document"] as string;
        setInitial(text);
        setDraft(text);
        setMode(IsRichDocument(text) ? "rich" : "plain");
        return;
      }
    } catch {
      // A failed fetch leaves the loading hint; nothing leaks.
    }
    setInitial("");
    setDraft("");
  }, [dispatch, row.id]);

  const canSave = initial !== null && draft !== null && draft !== initial && !saving;

  /** The mode toggle (the desktop's switchMode, both files verbatim in
   *  shape): plain → rich is lossless; rich → plain asks when formatting
   *  would be lost (richHasFormatting), else converts directly. */
  const switchMode = (next: DocMode): void => {
    if (saving || next === mode || draft === null) return;
    if (next === "rich") {
      setDraft(RichSentinel + plainToRich(draft));
      setMode("rich");
      return;
    }
    if (richHasFormatting(htmlFromRichDoc(draft))) {
      setStripOpen(true);
      return;
    }
    setDraft(DocumentPlainText(draft));
    setMode("plain");
  };

  /** The strip confirm's confirm side: the words stay, the formatting
   *  goes (richToPlain through the core's own DocumentPlainText). */
  const applyStrip = (): void => {
    if (draft === null) return;
    setDraft(DocumentPlainText(draft));
    setMode("plain");
    setStripOpen(false);
  };

  /** §114: every close path funnels here — a clean sheet closes directly,
   *  a dirty draft (either mode — a mode flip that lands on the identical
   *  string is clean, the desktop's baseline discipline) asks first. */
  const requestClose = () => {
    if (draft === null || initial === null || draft === initial) {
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
      /* Rich saves pass the sanitizer — nothing outside the keeplist ever
       * persists (the desktop's saveDocument boundary, verbatim). */
      const payload =
        mode === "rich" ? RichSentinel + sanitizeRichHtml(htmlFromRichDoc(draft)) : draft;
      const r = dispatch("setGroupDocument", { id: row.id, document: payload });
      if (r["ok"] === true) {
        onSaved(t.editorToasts.saved(row.name));
        return; // the caller closes the sheet
      }
      setError(
        typeof r["error"] === "string" ? (r["error"] as string) : t.docEditor.saveFailed,
      );
    } catch {
      setError(t.docEditor.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  /* The live stats line (the detail's own voice): runes, not UTF-16
   * units — and in rich mode over the PLAIN text, so the numbers can
   * never disagree with the core's docChars/docLines. */
  const stats = useMemo(() => {
    const text = mode === "rich" ? DocumentPlainText(draft ?? "") : draft ?? "";
    const chars = [...text].length;
    const lines = text === "" ? 0 : text.split("\n").length;
    return t.docEditor.stats(chars, lines);
  }, [draft, mode, t]);

  /* The toggle's pair (the desktop's radiogroup): the docMode table. */
  const modeOptions: { mode: DocMode; label: string }[] = [
    { mode: "plain", label: t.richDoc.docModePlain },
    { mode: "rich", label: t.richDoc.docModeRich },
  ];

  return (
    <Modal animationType="slide" onRequestClose={requestClose} statusBarTranslucent>
      {/* §86/§87: the carrier holds the dark class and fills the root. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        {/* docs/picker/SPEC.md §9: the status bar icons follow the theme
         * INSIDE this Modal. RN copies the activity's icon colour to the
         * dialog window once, synchronously after show() — before the
         * dialog's first layout; a StatusBar mounted in the Modal
         * re-applies the style to every open window after it is up. */}
        <StatusBar style={dark ? "light" : "dark"} />
        <View className="flex-1 bg-canvas dark:bg-canvas-night">
          {/* header: Cancel | title | Save */}
          <View className={sc("flex-row items-center justify-between gap-2 border-b border-divider px-screen pb-3 pt-12 dark:border-divider-night")}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.strings.editor.cancel}
              onPress={requestClose}
              className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
            >
              <Text className={sc("text-body font-medium text-brand")}>{t.strings.editor.cancel}</Text>
            </Pressable>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className={sc("flex-1 text-center text-section text-ink dark:text-ink-night")}
            >
              {t.docEditor.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.strings.editor.save}
              onPress={save}
              disabled={!canSave}
              /* M2.c (the §164 deferral's seat): the doc editor's Save rides
               * the success-fill family — the desktop's document-panel /
               * full-editor Save twins (§161's one Save voice).
               * M3 (the D4 §189 floor, ported): 0.5→0.7 — the composited
               * label measured 2.07:1 at 0.5; 0.7 holds 2.86:1/3.66:1
               * (scripts/m3-disabled-dim.mjs). */
              className={sc(`min-h-cta items-center justify-center rounded-control border border-line bg-successFill px-screen active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night ${
                canSave ? "" : "opacity-70"
              }`)}
            >
              <Text className={sc("text-body font-medium text-onSuccess dark:text-onSuccess-night")}>{t.strings.editor.save}</Text>
            </Pressable>
          </View>

          {draft === null ? (
            <View className={sc("flex-1 items-center justify-center px-screen")}>
              <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>…</Text>
            </View>
          ) : (
            <>
              {/* A8: the mode toggle — the desktop's DocModeToggle
                  (radiogroup), the mode living in the stored string. */}
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={t.richDoc.docModeAria}
                className={sc("flex-row gap-2 px-screen pt-3")}
              >
                {modeOptions.map((opt) => (
                  <Pressable
                    key={opt.mode}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: mode === opt.mode }}
                    accessibilityLabel={opt.label}
                    onPress={() => switchMode(opt.mode)}
                    disabled={saving}
                    className={`min-h-touch flex-1 items-center justify-center rounded-control border px-3 active:opacity-80 ${
                      mode === opt.mode
                        ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                        : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                    }`}
                  >
                    <Text
                      className={sc(`text-detail font-medium ${
                        mode === opt.mode
                          ? "text-brand dark:text-brandNight"
                          : "text-ink dark:text-ink-night"
                      }`)}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {mode === "plain" ? (
                /* Plain mode: today's editor verbatim — byte-exact. */
                <ScrollView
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
                      className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
                    >
                      <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>{error}</Text>
                    </View>
                  ) : null}
                  <View className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
                    <TextInput
                      accessibilityLabel={t.docEditor.title}
                      value={draft}
                      /* A9: the typed-digit map rides the document draft
                       * (the EditorSheet value seat's own rule — the fa
                       * numeral preference; the vault keeps what was
                       * typed). */
                      onChangeText={(next) => setDraft(mapTypedDigits(next))}
                      autoCorrect={false}
                      autoCapitalize="none"
                      multiline
                      className={sc("min-h-80 items-start py-2 text-left text-body text-ink dark:text-ink-night")}
                    />
                  </View>
                  <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{stats}</Text>
                </ScrollView>
              ) : (
                /* Rich mode: the composer (blocks → keeplist HTML) + the
                 * hint the desktop's FieldHint carries. */
                <ScrollView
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
                      className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
                    >
                      <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>{error}</Text>
                    </View>
                  ) : null}
                  <RichDocEditor
                    value={htmlFromRichDoc(draft)}
                    onChange={(html) => setDraft(RichSentinel + html)}
                    ariaLabel={t.docEditor.title}
                    placeholder={t.richDoc.richPlaceholder}
                  />
                  <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{stats}</Text>
                </ScrollView>
              )}
            </>
          )}
        </View>
        {/* §114: the dirty-close guard — the §8.2 title, the desktop §53's
         *  sentences; the confirm side is DISCARD (the destructive side). */}
        {guardOpen ? (
          <ConfirmDialog
            dark={dark}
            title={t.strings.editor.dirtyCloseTitle}
            cancelLabel={t.editorDirty.keepEditing}
            confirmLabel={t.editorDirty.discard}
            onCancel={() => setGuardOpen(false)}
            onConfirm={() => {
              setGuardOpen(false);
              onClose();
            }}
          >
            <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
              {t.editorDirty.body(row.name)}
            </Text>
          </ConfirmDialog>
        ) : null}
        {/* A8: the rich → plain strip guard — the words stay, the
         *  formatting goes; stripKeep is the cancel side. */}
        {stripOpen ? (
          <ConfirmDialog
            dark={dark}
            title={t.richDoc.stripTitle}
            cancelLabel={t.richDoc.stripKeep}
            confirmLabel={t.richDoc.stripConfirm}
            onCancel={() => setStripOpen(false)}
            onConfirm={applyStrip}
          >
            <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
              {t.richDoc.stripBody(row.name)}
            </Text>
          </ConfirmDialog>
        ) : null}
      </View>
    </Modal>
  );
}
