/**
 * Settings (§86, Build Session 10 — the v0.8.0 device report: "setting
 * options is empty"). Phase 1 stays lock-free (§80 — no PIN, no biometric
 * surface); what fills the screen is everything else the owner asked for,
 * each wired to a real mechanism:
 *
 * - Appearance: System / Light / Dark — the manual theme choice over the
 *   class-strategy dark mode (tailwind.config darkMode "class"; the
 *   preference persists app-locally, theme.ts).
 * - Vault: "Show last 4 characters" — the DESKTOP's own setting (§5.9),
 *   carried in the vault's Settings object; toggling dispatches
 *   updateSettings and the rows' masked hints follow on refresh. It rides
 *   every export, so the two ends agree.
 * - The library-UX round: "Trash & recovery" — the retired nav tab's new
 *   home, with its count badge riding the row (the §5.7 recovery entry
 *   point; back returns here).
 * - Data tools (§113, Roadmap Phase 2): "Import backup" — the document
 *   picker flow (the draft + the Replace/Merge sheet live at the shell;
 *   this row only starts App's flow), and "Share backup" (§111.2 — the
 *   D7 export half, re-voiced: the OS share sheet carries the backup FILE,
 *   so Save to Drive and Telegram Saved Messages arrive as native targets;
 *   D9 INTACT, the OS sends, Clavis never holds the INTERNET permission).
 * - Backups (§113): the vault's sealed snapshots with per-backup Restore
 *   (`restoreBackup` by name — the desktop's Backups list, mobile-shaped:
 *   name · date · size; a flat column inside the screen's own scroller,
 *   no nested scroll to fight the thumb). Metadata only (T3).
 * - Start from scratch (§114, Roadmap Phase 2 session 3 — the desktop D§47
 *   reset card, mobile-shaped): a danger-zone section between Backups and
 *   About; "Erase all data…" opens the small centered confirmation (the
 *   bullets naming exactly what dies — the entries, the deletion memory,
 *   every automatic backup — the "Also reset app settings" switch, and
 *   §8.2's exact warning sentence). The dispatch is the core's own
 *   `resetAllData` (backups erased FIRST, then the world — D§47's
 *   semantics ride the core); read-only vaults hide the section (the
 *   LibraryHome/TrashView precedent — a write affordance).
 * - About: the honest counts + the D52 version stamp (device reports).
 *
 * Desktop DNA: uppercase micro section headers, surface cards with hairline
 * dividers, the tinted selected pill for the active theme choice.
 *
 * §112 (Roadmap Phase 2): Settings is a TAB now (SPEC §3.1's bar) — the
 * Back button is gone (the bar navigates), the title is the header, and
 * the root is a plain View inside the tab shell's safe area.
 *
 * §81 discipline: button/header/alert roles only. Tokens only. Read-only
 * vaults hide every write affordance (the banner explains why — the
 * LibraryHome/TrashView precedent); the backups LIST stays (it is a read),
 * its Restore buttons go.
 */

import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { APP_VERSION } from "@clavis/core";
import type { ExportOutcome } from "../core/backupExport";
import type { BackupRow, LibraryModel } from "../core/libraryModel";
import { perfDelta, perfEnabled } from "../core/perf";
import { ConfirmDialog } from "./ConfirmDialog";
import type { DispatchFn } from "./EntryDetail";
import { Toast, useToast } from "./Toast";
import { TokenSwitch } from "./TokenSwitch";
import { IcChevronRight, IcTrash2 } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import type { ThemePref } from "../core/theme";
import { appName, dataTools, perf as perfStrings, resetData, settingsContent, settingsLock, strings } from "../strings";

/** One settings section: the uppercase micro header + its card. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="px-1 text-xs font-semibold uppercase tracking-widest text-ink-muted dark:text-ink-muted-night">
        {title}
      </Text>
      <View className="overflow-hidden rounded-xl border border-line bg-surface dark:border-line-night dark:bg-surface-night">
        {children}
      </View>
    </View>
  );
}

export function SettingsScreen({
  getModel,
  dispatch,
  themePref,
  onThemeChange,
  onExport,
  onImportStart,
  importBusy,
  onVaultMutation,
  onOpenTrash,
  dark,
}: {
  /** Fresh model reads (the session seam — refreshed after the toggle). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §86: the persisted Appearance choice (theme.ts). */
  themePref: ThemePref;
  onThemeChange: (pref: ThemePref) => void;
  /** §86: Data tools — the export+share flow (backupExport.ts). */
  onExport: () => Promise<ExportOutcome>;
  /** §113: starts App's import flow (the document picker → the shell's
   *  ImportSheet over whatever tab is active). */
  onImportStart: () => void;
  /** §113: true while the picker flow runs (the row defers). */
  importBusy: boolean;
  /** §113: the shell's refresh — a restore rolls the WHOLE vault back;
   *  every surface (the tab badge, the Library's model) re-reads. */
  onVaultMutation: () => void;
  /** The library-UX round: opens the Trash & recovery view (the retired
   *  nav tab's new home — the shell swaps the tab content). */
  onOpenTrash: () => void;
  /** The effective dark flag (the Switch's token side). */
  dark: boolean;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  /* §114: the reset's confirmation state — the dialog, the "Also reset app
   *  settings" switch (desktop parity: default OFF, the settings stay),
   * and the working flag that defers the buttons while the erase runs. */
  const [resetOpen, setResetOpen] = useState(false);
  const [alsoResetSettings, setAlsoResetSettings] = useState(false);
  const [resetWorking, setResetWorking] = useState(false);
  /* §89: the measured top-pin (the rule is default-top everywhere). */
  const top = useTopAlignedScroll();
  /* §113: the restore's result toast (the fourth surface sharing the
   *  extracted Toast — the Library, the shell, the Trash, now Settings). */
  const { toast, show, dismiss } = useToast();

  const toggleLast4 = (next: boolean) => {
    try {
      dispatch("updateSettings", { patch: { showLast4: next } });
      setModel(getModel());
    } catch {
      // A refused write leaves the switch where it was; the vault's own
      // banners (read-only) already explain why.
    }
  };

  const runExport = async () => {
    if (exporting) {
      return;
    }
    setExporting(true);
    setExportError(null);
    const outcome = await onExport();
    setExporting(false);
    if (!outcome.ok) {
      setExportError(settingsContent.exportFailed);
    }
  };

  /** §113: one backup, one tap — restoreBackup by name; a success rolls
   *  the vault back (the model AND the shell re-read), the desktop's toast
   *  sentence confirms; a refusal surfaces the core's error verbatim. */
  const restore = (backup: BackupRow) => {
    try {
      const r = dispatch("restoreBackup", { name: backup.name });
      if (r["ok"] === true) {
        setModel(getModel());
        onVaultMutation();
        show(dataTools.restored(backup.name));
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : dataTools.restoreFailed);
    } catch {
      show(dataTools.restoreFailed);
    }
  };

  /** §114: Start from scratch — the core's `resetAllData` (backups erased
   *  FIRST, then the world; keepSettings rides the switch's inverse — the
   *  desktop's payload shape). A success re-reads THIS screen's model (the
   *  About counts, the now-empty backups list), heals every other surface
   *  through the shell's refresh, and confirms with the desktop's toast
   *  sentence; a refusal surfaces the core's error verbatim (§8.1/D38). */
  const runReset = () => {
    if (resetWorking) {
      return;
    }
    setResetWorking(true);
    try {
      const r = dispatch("resetAllData", { keepSettings: !alsoResetSettings });
      if (r["ok"] === true) {
        setResetOpen(false);
        setModel(getModel());
        onVaultMutation();
        show(resetData.erasedToast);
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : resetData.resetFailed);
    } catch {
      show(resetData.resetFailed);
    } finally {
      setResetWorking(false);
    }
  };

  const themeChoices: ReadonlyArray<{ label: string; pref: ThemePref }> = [
    { label: settingsContent.themeSystem, pref: "system" },
    { label: settingsContent.themeLight, pref: "light" },
    { label: settingsContent.themeDark, pref: "dark" },
  ];

  const liveItems = model.rows.filter((r) => r.kind === "item").length;
  const liveGroups = model.rows.filter((r) => r.kind === "group").length;

  return (
    <View className="flex-1">
      <View className="flex-1 gap-4 px-4 py-4">
        <Text
          accessibilityRole="header"
          className="text-xl font-semibold text-ink dark:text-ink-night"
        >
          {settingsLock.title}
        </Text>

        {/* §89: onLayout + minHeight — Settings rarely runs short, but the
         *  rule is one rule: every vertical scroller pins its content from
         *  the top by measurement, not by platform mood. */}
        <ScrollView
          className="flex-1"
          onLayout={top.onLayout}
          contentContainerStyle={[{ gap: 16, paddingBottom: 32 }, top.contentContainerStyle]}
        >
          {/* ── Appearance ── */}
          <Section title={settingsContent.appearance}>
            <View className="flex-row gap-2 p-3">
              {themeChoices.map((choice) => {
                const active = themePref === choice.pref;
                return (
                  <Pressable
                    key={choice.pref}
                    accessibilityRole="button"
                    accessibilityLabel={choice.label}
                    onPress={() => onThemeChange(choice.pref)}
                    className={`h-11 flex-1 items-center justify-center rounded-full border active:opacity-80 ${
                      active
                        ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                        : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                    }`}
                  >
                    <Text
                      className={
                        active
                          ? "text-sm font-medium text-brand"
                          : "text-sm text-ink dark:text-ink-night"
                      }
                    >
                      {choice.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>

          {/* ── Vault (the library-UX round adds the recovery row) ── */}
          <Section title={settingsContent.vault}>
            <View className="flex-row items-center justify-between gap-3 px-4 py-2">
              <Text className="flex-1 text-base text-ink dark:text-ink-night">
                {strings.settings.showLast4}
              </Text>
              <TokenSwitch
                value={model.showLast4}
                onValueChange={toggleLast4}
                dark={dark}
                label={strings.settings.showLast4}
              />
            </View>
            {/* The retired nav tab's new home: Trash & recovery, the §5.7
             *  entry point with its count badge riding the row. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={settingsContent.trashRow}
              onPress={onOpenTrash}
              className="min-h-12 flex-row items-center justify-between gap-3 border-t border-line px-4 active:opacity-80 dark:border-line-night"
            >
              <View className="flex-1 flex-row items-center gap-3">
                <IcTrash2
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
                <Text className="flex-1 text-base text-ink dark:text-ink-night">
                  {settingsContent.trashRow}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {model.trashCount > 0 ? (
                  <View className="rounded-full bg-brandSoft px-1.5 py-0.5 dark:bg-brandSoft-night">
                    <Text className="text-xs font-medium text-brand dark:text-brandNight">
                      {model.trashCount}
                    </Text>
                  </View>
                ) : null}
                <IcChevronRight
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              </View>
            </Pressable>
          </Section>

          {/* ── Data tools (§113: Import joins Share; read-only hides the
           *  import — it writes; Share only reads) ── */}
          <Section title={settingsContent.dataTools}>
            {model.readOnly ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={dataTools.importBackup}
                onPress={onImportStart}
                disabled={importBusy}
                className="min-h-12 flex-row items-center justify-between gap-3 px-4 active:opacity-80"
              >
                <Text className="flex-1 text-base text-ink dark:text-ink-night">
                  {dataTools.importBackup}
                </Text>
                {importBusy ? (
                  <Text className="text-base text-ink-muted dark:text-ink-muted-night">…</Text>
                ) : (
                  <IcChevronRight
                    className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                    accessibilityElementsHidden
                  />
                )}
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dataTools.shareBackup}
              onPress={() => void runExport()}
              disabled={exporting}
              className="min-h-12 flex-row items-center justify-between gap-3 px-4 active:opacity-80"
            >
              <Text className="flex-1 text-base text-ink dark:text-ink-night">
                {dataTools.shareBackup}
              </Text>
              {exporting ? (
                <Text className="text-base text-ink-muted dark:text-ink-muted-night">…</Text>
              ) : (
                <IcChevronRight
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              )}
            </Pressable>
          </Section>
          <Text className="px-1 text-xs text-ink-muted dark:text-ink-muted-night">
            {strings.export.plaintextWarning}
          </Text>
          {exportError !== null ? (
            <View
              accessibilityRole="alert"
              className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
            >
              <Text className="text-sm text-dangerText dark:text-dangerText-night">
                {exportError}
              </Text>
            </View>
          ) : null}

          {/* ── Backups (§113: the sealed snapshots, oldest first; a flat
           *  column inside this screen's own scroller — no nested scroll) ── */}
          <Section title={model.backups.length > 0 ? dataTools.backupsCount(model.backups.length) : dataTools.backups}>
            {model.backups.length === 0 ? (
              <View className="px-4 py-3">
                <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                  {dataTools.noBackups}
                </Text>
              </View>
            ) : (
              model.backups.map((backup) => (
                <BackupRowCard
                  key={backup.name}
                  backup={backup}
                  readOnly={model.readOnly}
                  onRestore={() => restore(backup)}
                />
              ))
            )}
          </Section>

          {/* ── Start from scratch (§114, the desktop D§47 danger zone —
           *  between Backups and About, the desktop's own order; a write
           *  affordance, so read-only vaults hide it) ── */}
          {model.readOnly ? null : (
            <Section title={strings.settings.reset.title}>
              <View className="gap-2 px-4 py-3">
                <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                  {resetData.description}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={resetData.eraseButton}
                  onPress={() => {
                    setAlsoResetSettings(false);
                    setResetOpen(true);
                  }}
                  className="min-h-11 self-start items-center justify-center rounded-lg bg-dangerSoft px-4 active:opacity-80 dark:bg-dangerSoft-night"
                >
                  <Text className="text-base font-medium text-dangerText dark:text-dangerText-night">
                    {resetData.eraseButton}
                  </Text>
                </Pressable>
              </View>
            </Section>
          )}

          {/* ── About ── */}
          <Section title={settingsContent.about}>
            <View className="gap-1 px-4 py-3">
              <Text className="text-base text-ink dark:text-ink-night">
                {settingsContent.entries(liveItems)} · {settingsContent.groups(liveGroups)} ·{" "}
                {settingsContent.folders(model.categories.length)}
              </Text>
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {appName} {APP_VERSION}
              </Text>
            </View>
          </Section>

          {/* ── Diagnostics (§100, D53) — ONLY in perf-instrumented builds.
           *  Un-instrumented builds render nothing: perfEnabled() is a
           *  bundle-time constant, so this card (and the marks feeding it)
           *  do not exist in the normal release path until the §78 build
           *  exports the flag. Rows are this-launch cold-start numbers from
           *  core/perf.ts; §0.5 holds — timestamps only, never values. */}
          {perfEnabled() ? (
            <Section title={perfStrings.diagnostics}>
              <View className="gap-2 px-4 py-3">
                {(
                  [
                    { label: perfStrings.appEntry, name: "app-entry" },
                    { label: perfStrings.bootVisible, name: "boot-visible" },
                    { label: perfStrings.listInteractive, name: "list-interactive" },
                    /* §16/§100: the Quick sheet's marks (wired with Phase 1)
                     * — the owner reads the sheet budget (§3.5: first frame
                     *  ≤ 350 ms) at the v0.12.0 gate. */
                    { label: perfStrings.quickSheetOpen, name: "quick-sheet-open" },
                    { label: perfStrings.quickFirstFrame, name: "quick-first-frame" },
                  ] as const
                ).map((row) => {
                  const delta = perfDelta(row.name);
                  return (
                    <View key={row.name} className="flex-row items-center justify-between gap-3">
                      <Text className="flex-1 text-base text-ink dark:text-ink-night">
                        {row.label}
                      </Text>
                      <Text className="text-base text-ink-muted dark:text-ink-muted-night">
                        {delta === null ? "—" : `${delta} ms`}
                      </Text>
                    </View>
                  );
                })}
                <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
                  {perfStrings.protocolHint}
                </Text>
              </View>
            </Section>
          ) : null}
        </ScrollView>
      </View>
      <Toast toast={toast} onDismiss={dismiss} />
      {/* §114: the erase-everything confirmation — the §8.2 warning sentence,
       *  the three bullets naming what dies, and the settings switch. The
       *  scrim and system back are Cancel (never the destructive side). */}
      {resetOpen ? (
        <ConfirmDialog
          dark={dark}
          title={resetData.modalTitle}
          cancelLabel={strings.editor.cancel}
          confirmLabel={resetData.confirmButton}
          disabled={resetWorking}
          onCancel={() => {
            if (!resetWorking) setResetOpen(false);
          }}
          onConfirm={runReset}
        >
          <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
            {resetData.erasesTitle}
          </Text>
          <View className="gap-1">
            {(
              [
                resetData.bulletEntries,
                resetData.bulletDeletionMemory,
                resetData.bulletBackups(model.backups.length),
              ] as const
            ).map((bullet) => (
              <Text
                key={bullet}
                className="text-sm text-ink-muted dark:text-ink-muted-night"
              >
                {"• "}
                {bullet}
              </Text>
            ))}
          </View>
          <View className="gap-1">
            <Text className="text-sm text-ink dark:text-ink-night">{resetData.keepLine}</Text>
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm text-ink-muted dark:text-ink-muted-night">
                {resetData.alsoResetSettings}
              </Text>
              <TokenSwitch
                value={alsoResetSettings}
                onValueChange={setAlsoResetSettings}
                dark={dark}
                label={resetData.alsoResetSettings}
              />
            </View>
          </View>
          <Text className="text-xs text-dangerText dark:text-dangerText-night">
            {strings.settings.reset.confirm}
          </Text>
        </ConfirmDialog>
      ) : null}
    </View>
  );
}

/* ── the pieces ─────────────────────────────────────────────────────────── */

/**
 * One sealed snapshot: the name (the restore key), the date (ISO date —
 * the TrashView numerals rule), the size (the desktop's formatBytes), and
 * Restore on the trailing edge. Read-only vaults list without the button.
 */
function BackupRowCard({
  backup,
  readOnly,
  onRestore,
}: {
  backup: BackupRow;
  readOnly: boolean;
  onRestore: () => void;
}) {
  const takenOn = backup.takenAt.slice(0, 10);
  return (
    <View className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 dark:border-line-night">
      <View className="min-w-0 flex-1 gap-1 py-2">
        <Text numberOfLines={1} className="text-base font-medium text-ink dark:text-ink-night">
          {backup.name}
        </Text>
        <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
          {takenOn} · {dataTools.bytes(backup.sizeBytes)}
        </Text>
      </View>
      {readOnly ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dataTools.restore}
          onPress={onRestore}
          className="min-h-11 items-center justify-center rounded-lg border border-line px-3 active:opacity-80 dark:border-line-night"
        >
          <Text className="text-sm font-medium text-brand">{dataTools.restore}</Text>
        </Pressable>
      )}
    </View>
  );
}
