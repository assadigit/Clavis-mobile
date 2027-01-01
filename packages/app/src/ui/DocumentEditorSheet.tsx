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
 * M2 (docs/specs/markdown-import-and-preview.md §5; DECISIONS §189): a
 * MARKDOWN draft (isMarkdownDoc, detected from the content every render —
 * D7: no new stored fields; a RICH draft is never Markdown, the §57 sentinel
 * speaks first) gains an [Edit | Preview] pair in the row above the mode
 * row and OPENS ON PREVIEW (D5): the preview renders the CURRENT UNSAVED
 * DRAFT styled (MarkdownView) inside the same ScrollView and card the plain
 * editor wears. Switching never changes or saves the text (D2) — the stats
 * line, the Save/Cancel header and the dirty-close guard are untouched;
 * Save still persists the dirty draft byte-exact from the preview. The
 * [Plain | Rich] pair renders ONLY in the Edit view (the desktop's rule —
 * a previewed draft shows exactly one switch); an over-limit draft
 * (> MARKDOWN_PREVIEW_LIMIT_BYTES) opens on Edit with the preview half
 * itself speaking the "Show preview" affordance, and the moment the draft
 * stops being Markdown (a rich conversion, the last sign removed) the
 * effective view falls back to Edit and the pair disappears — today's
 * modal, zero new controls.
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
import { MarkdownView } from "./MarkdownView";
import type { LibraryRow } from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import { ConfirmDialog } from "./ConfirmDialog";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { mapTypedDigits } from "../core/farsiDigits";
import { runCopyText } from "../core/copyTextRun";
import { isMarkdownDoc, markdownOverLimit } from "../core/markdownDetect";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";
import { useSpawnFocus } from "./useSpawnFocus";

/** The editor's two presentations of one document (the desktop's
 *  doc-mode-toggle.tsx DocMode) — the mode lives in the stored string. */
type DocMode = "plain" | "rich";

/** M2 (§5, D2/D5): the sheet's two views of a MARKDOWN draft — Edit (today's
 *  byte-exact editor) or Preview (the current unsaved draft styled). The
 *  view is display state only: it never touches the draft's bytes (D2). */
type MdEditorView = "edit" | "preview";

/** M2 (§5, D5): the sheet's opening view for a freshly arrived draft —
 *  Preview for a Markdown document under the tested size, Edit when it is
 *  over the limit, empty, or not Markdown at all (today's editor IS Edit,
 *  zero new controls). */
function editorMdView(text: string): MdEditorView {
  return !IsRichDocument(text) && isMarkdownDoc(text) && !markdownOverLimit(text)
    ? "preview"
    : "edit";
}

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
  /* UX Round 17 (§194 ask 9): the plain draft's first-hold spawn-focus —
   * a hold on the unfocused draft focuses it and selects everything (the
   * native menu answers the FIRST hold). */
  const spawnDraft = useSpawnFocus(draft ?? "");
  const [mode, setMode] = useState<DocMode>("plain");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardOpen, setGuardOpen] = useState(false);
  /* A8: the rich → plain formatting-loss guard (the strip pair). */
  const [stripOpen, setStripOpen] = useState(false);
  /* M2 (§5, D5): the Markdown draft's view — SEEDED WITH THE DRAFT'S
   * ARRIVAL (seed-on-arrival, the chosen shape: the seeding rides the fetch
   * effect's own setDraft moment below, so a Markdown document under the
   * tested size opens on Preview exactly once per arrival and the user's
   * later choice then sticks — the effect never re-runs for the same row,
   * so nothing re-seeds under the user's feet). Only the draft's
   * Markdown-ness can override it (the effective view below). */
  const [feView, setFeView] = useState<MdEditorView>("edit");
  /* M2: the fenced code's copy feedback — a transient line, see copyCode. */
  const [copiedCode, setCopiedCode] = useState(false);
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
        /* M2 (§5, D5): the view seeds with the draft (Preview for a Markdown
         * document under the tested size; Edit over it or not Markdown). */
        setFeView(editorMdView(text));
        return;
      }
    } catch {
      // A failed fetch leaves the loading hint; nothing leaks.
    }
    setInitial("");
    setDraft("");
    /* M2: an empty draft opens on Edit (D5) — ready to receive the paste. */
    setFeView("edit");
  }, [dispatch, row.id]);

  /* M2 (§5, D7): Markdown is detected from the CURRENT draft every render —
   * no stored flag, so a plain draft can flip in or out of Markdown while
   * typing. A rich draft is never Markdown: the mode gate IS the rich check
   * (mode and draft move together through switchMode/applyStrip). While the
   * draft is Markdown the effective view is the user's feView; the moment it
   * stops being Markdown the effective view falls back to Edit and the pair
   * disappears — today's modal, zero new controls. Over-limit is measured on
   * UTF-8 bytes (markdownOverLimit — the import cap's own budget). */
  const md = draft !== null && mode === "plain" && isMarkdownDoc(draft);
  const overLimit = md && markdownOverLimit(draft);
  const effectiveView: MdEditorView = md ? feView : "edit";

  /* The transient copied line's clear — the desktop's copied-feedback beat
   * (U59's rhythm), restarted by each copy and dying with the sheet (the
   * cleanup clears the timer on unmount or re-run). */
  useEffect(() => {
    if (!copiedCode) return;
    const id = setTimeout(() => setCopiedCode(false), 1600);
    return () => clearTimeout(id);
  }, [copiedCode]);

  /** M2 (§6): the fenced code block's own copy affordance — the code's bytes
   *  through the copyText verb (never secret-class: a document's code is
   *  content, D4's copy-returns-the-original rule). FEEDBACK SHAPE (the
   *  recorded call): the sheet owns no toast seat — its only messaging is
   *  the save-failure alert row — so a copy rides a TRANSIENT copied line
   *  above the stats (set here, cleared by the timer effect above), and a
   *  REFUSED copy falls to the existing error row's own voice. */
  const copyCode = (code: string): void => {
    const r = runCopyText(dispatch, code, false);
    if (r.ok) {
      setCopiedCode(true);
      return;
    }
    setError(r.error ?? t.strings.copy.failed);
  };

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

  /* M2 (§5, D2): the Markdown draft's view pair — Edit first, Preview second
   * (the desktop full editor's own order). An over-limit draft keeps ONE
   * control: the preview half itself speaks the "Show preview" affordance
   * (§6 — no second button beside the switch). */
  const viewOptions: { view: MdEditorView; label: string }[] = [
    { view: "edit", label: t.markdown.edit },
    { view: "preview", label: overLimit ? t.markdown.showPreview : t.markdown.preview },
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
              {/* M2 (§5, D2/D5/D7): a MARKDOWN draft leads with its
                  [Edit | Preview] pair — the modeOptions row's own shape
                  (the same radio halves, sc() on the text seat, min-h-touch
                  raw), in the row ABOVE the mode row. It renders only while
                  the draft IS Markdown; an over-limit draft keeps ONE
                  control (the preview half speaks the "Show preview"
                  affordance, §6). Switching never touches the draft's
                  bytes (D2). */}
              {md ? (
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={t.markdown.editorViewAria}
                  className={sc("flex-row gap-2 px-screen pt-3")}
                >
                  {viewOptions.map((opt) => (
                    <Pressable
                      key={opt.view}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: feView === opt.view }}
                      accessibilityLabel={opt.label}
                      onPress={() => setFeView(opt.view)}
                      disabled={saving}
                      className={`min-h-touch flex-1 items-center justify-center rounded-control border px-3 active:opacity-80 ${
                        feView === opt.view
                          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                      }`}
                    >
                      <Text
                        className={sc(`text-detail font-medium ${
                          feView === opt.view
                            ? "text-brand dark:text-brandNight"
                            : "text-ink dark:text-ink-night"
                        }`)}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {/* A8: the mode toggle — the desktop's DocModeToggle
                  (radiogroup), the mode living in the stored string.
                  M2 (§5): the [Plain | Rich] pair renders ONLY in the Edit
                  view (the desktop's rule — a previewed draft shows exactly
                  one switch); a not-Markdown draft is always in Edit, so
                  its row is today's, untouched. */}
              {effectiveView === "edit" ? (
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
              ) : null}

              {mode === "plain" ? (
                /* Plain mode: today's editor verbatim — byte-exact. M2: a
                 * Markdown draft in the PREVIEW view swaps the input for the
                 * styled draft INSIDE the same card (below); everything else
                 * about this ScrollView — the error row, the stats line, the
                 * top pin — is untouched. */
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
                  {effectiveView === "preview" ? (
                    /* M2 (§5, D2): the PREVIEW — the CURRENT UNSAVED DRAFT
                     * styled (MarkdownView), in the SAME ScrollView and the
                     * same card the plain editor wears (the sheet's own
                     * editor-frame idiom; the view never caps its height —
                     * this ScrollView owns the scroll). The stats line below
                     * and the Save/Cancel header above are untouched:
                     * switching never changes or saves the text, and Save
                     * still persists the dirty draft byte-exact from right
                     * here (canSave unchanged). The fenced code blocks carry
                     * their own copy affordance (copyCode above). */
                    <View className="rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
                      <MarkdownView text={draft} onCopyCode={copyCode} />
                    </View>
                  ) : (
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
                        /* The 2027-01-01 round (the owner's order: "when
                         * you hold it must show options like paste/select
                         * all like the native android"): the editor's
                         * fields keep the NATIVE long-press context menu
                         * EXPLICITLY on — nothing in the JS layer may
                         * suppress it (the default is false; spelling it
                         * out documents the contract and gives the
                         * source pin its anchor). The device walk is the
                         * closing check for this seat. UX Round 17 (§194
                         * ask 9): the first-hold spawn-focus joins it. */
                        contextMenuHidden={false}
                        {...spawnDraft}
                        className={sc("min-h-80 items-start py-2 text-left text-body text-ink dark:text-ink-night")}
                      />
                    </View>
                  )}
                  {copiedCode ? (
                    /* M2: the fenced code's copy feedback — the transient
                     * copied line (the recorded call; see copyCode). */
                    <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                      {t.markdown.copiedCode}
                    </Text>
                  ) : null}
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
