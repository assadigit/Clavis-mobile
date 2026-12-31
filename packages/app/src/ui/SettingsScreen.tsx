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

import { memo, useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { APP_VERSION } from "@clavis/core";
import type { ExportOutcome } from "../core/backupExport";
import type { BackupRow, LibraryModel } from "../core/libraryModel";
import { perfDelta, perfEnabled } from "../core/perf";
import { ConfirmDialog } from "./ConfirmDialog";
import type { DispatchFn } from "./EntryDetail";
import { useFilesImport } from "./FilesImportSheet";
import { Toast, useToast } from "./Toast";
import { TokenSwitch } from "./TokenSwitch";
import { IcChevronRight, IcExternalLink, IcLayers, IcTrash2 } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import type { ThemePref } from "../core/theme";
import type { UiScale } from "../core/uiScale";
import { appName, useLocale, useStrings, type Locale } from "../strings";
import { useSc } from "../core/uiScale";

/** One settings section: the uppercase micro header + its card. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const sc = useSc();
  return (
    <View className="gap-2">
      <Text className={sc("px-1 text-detail text-ink-muted dark:text-ink-muted-night")}>
        {title}
      </Text>
      <View className="overflow-hidden rounded-card border border-line bg-surface dark:border-line-night dark:bg-surface-night">
        {children}
      </View>
    </View>
  );
}

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const SettingsScreen = memo(function SettingsScreen({
  getModel,
  dispatch,
  themePref,
  onThemeChange,
  uiScale,
  onUiScaleChange,
  onExport,
  onImportStart,
  importBusy,
  onVaultMutation,
  onOpenTrash,
  activeVaultName,
  onOpenVaults,
  onToggleSearchRedact,
  sharedModule,
  onSharedModuleChange,
  onOpenShared,
  dark,
}: {
  /** Fresh model reads (the session seam — refreshed after the toggle). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §86: the persisted Appearance choice (theme.ts). */
  themePref: ThemePref;
  onThemeChange: (pref: ThemePref) => void;
  /** The ui-scale round (docs/ui-scale/SPEC.md §3): the interface scale
   *  (uiScale.ts — Small/Normal/Large; Normal the default) + its choice
   *  verb, threaded the theme's own way. */
  uiScale: UiScale;
  onUiScaleChange: (scale: UiScale) => void;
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
  /** §180 ask 4 (the v0.46.3 device report): the Shared-credentials module
   *  switch — ON shows the module's surfaces (the scan/merge page row +
   *  the shared marks on items); OFF hides them. Per-device, never the
   *  vault (the sortPref seam). */
  sharedModule: boolean;
  onSharedModuleChange: (on: boolean) => void;
  /** Opens the scan/merge page (the shell swaps the Settings panel for
   *  SharedView — the trash sub-view's own precedent). */
  onOpenShared: () => void;
  /** §124: the ACTIVE vault's name — the Vaults row's value (the
   *  Appearance picker pattern: the row shows the live choice). */
  activeVaultName: string;
  /** §124: opens the vault switcher (the shell-owned sheet, the same one
   *  the Library header's chip opens). */
  onOpenVaults: () => void;
  /** §126 W2: flips the device-local search scope (the session's
   *  setSearchRedact — persist + live state) and re-reads the model so
   *  every search surface re-indexes instantly, no restart. */
  onToggleSearchRedact: (next: boolean) => void;
  /** The effective dark flag (the Switch's token side). */
  dark: boolean;
}) {
  const sc = useSc();
  const t = useStrings();
  /* W5 A6 (§127): the Data tools "Import Markdown / TXT" row reaches App's
   *  flow through the context (the draft lives at App — §83's picker cycle;
   *  the row only opens the sheet). */
  const filesImport = useFilesImport();

  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  /* §114: the reset's confirmation state — the dialog, the "Also reset app
   * settings" switch (desktop parity: default OFF, the settings stay),
   * and the working flag that defers the buttons while the erase runs. */
  const [resetOpen, setResetOpen] = useState(false);
  const [alsoResetSettings, setAlsoResetSettings] = useState(false);
  const [resetWorking, setResetWorking] = useState(false);
  /* §126 W4 (v0.28.0): the backups disclosure — the list starts at the 3
   * most recent; Show-all expands the full set inline. Session-only
   * state, exactly like the reset fields above it (the desktop twin's
   * showAllBackups, settings-view.tsx). */
  const [showAllBackups, setShowAllBackups] = useState(false);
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

  /** §126 W2: the search-scope flip — device-local (never a dispatch into
   *  the vault), then the model re-read: every search surface re-indexes
   *  instantly (the Library list, the Quick sheet, the hint under the box). */
  const toggleSearchRedact = (next: boolean) => {
    onToggleSearchRedact(next);
    setModel(getModel());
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
      setExportError(t.settingsContent.exportFailed);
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
        show(t.dataTools.restored(backup.name));
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : t.dataTools.restoreFailed);
    } catch {
      show(t.dataTools.restoreFailed);
    }
  };

  /** §126 W4 (v0.28.0 — the owner's "manual backup option"): Back up now —
   *  the store's BackupNow writes a manual-kind backup of the current
   *  vault (its own retention slice, newest 20 beside the 10 dailies — the
   *  30 cap); the response carries the fresh list, the model re-reads, and
   *  the desktop's toast sentence confirms. A read-only vault refuses in
   *  the core and the error surfaces verbatim (§8.1/D38 — the row is
   *  hidden on read-only vaults anyway, the reset card's rule). */
  const backupNow = () => {
    try {
      const r = dispatch("backupNow", {});
      if (r["ok"] === true) {
        setModel(getModel());
        show(t.dataTools.backupNowToast);
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : t.dataTools.restoreFailed);
    } catch {
      show(t.dataTools.restoreFailed);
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
        show(t.resetData.erasedToast);
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : t.resetData.resetFailed);
    } catch {
      show(t.resetData.resetFailed);
    } finally {
      setResetWorking(false);
    }
  };

  const themeChoices: ReadonlyArray<{ label: string; pref: ThemePref }> = [
    { label: t.settingsContent.themeSystem, pref: "system" },
    { label: t.settingsContent.themeLight, pref: "light" },
    { label: t.settingsContent.themeDark, pref: "dark" },
  ];

  /* §120 (the bilingual round): the Language row — the Appearance section's
   *  own picker pattern (English / فارسی, each in its own script in either
   *  mode), plus the honest restart notice whenever the choice moved off
   *  the locale this process started with (Android applies layout direction
   *  at process start; the words re-render live). */
  const { locale, setLocale: chooseLocale, bootLocale, faNumerals, setFaNumerals } = useLocale();
  const localeChoices: ReadonlyArray<{ label: string; value: Locale }> = [
    { label: t.settingsContent.languageEn, value: "en" },
    { label: t.settingsContent.languageFa, value: "fa" },
  ];
  const localeNeedsRestart = locale !== bootLocale;

  /* The ui-scale round (SPEC §3): the Interface size choices — the
   * Theme switch's own picker pattern (the same three-way shape, the
   * same a11y: radiogroup + radio + the selected state). */
  const uiScaleChoices: ReadonlyArray<{ label: string; value: UiScale }> = [
    { label: t.settingsContent.uiSizeSmall, value: "small" },
    { label: t.settingsContent.uiSizeNormal, value: "normal" },
    { label: t.settingsContent.uiSizeLarge, value: "large" },
  ];

  const liveItems = model.rows.filter((r) => r.kind === "item").length;
  const liveGroups = model.rows.filter((r) => r.kind === "group").length;

  return (
    <View className="flex-1">
      <View className={sc("flex-1 gap-4 px-screen py-screen")}>
        <Text
          accessibilityRole="header"
          className={sc("text-title text-ink dark:text-ink-night")}
        >
          {t.settingsLock.title}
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
          <Section title={t.settingsContent.appearance}>
            <View
              className="m-3 flex-row gap-1 rounded-control border border-line bg-surface p-1 dark:border-line-night dark:bg-surface-night"
              accessibilityRole="radiogroup"
              accessibilityLabel={t.settingsContent.appearance}
            >
              {themeChoices.map((choice) => {
                const active = themePref === choice.pref;
                return (
                  <Pressable
                    key={choice.pref}
                    accessibilityRole="radio"
                    accessibilityLabel={choice.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => onThemeChange(choice.pref)}
                    className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${
                      active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                    }`)}
                  >
                    <Text
                      className={sc(active
                          ? "text-button text-brand dark:text-brandNight"
                          : "text-button text-ink dark:text-ink-night")}
                    >
                      {choice.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {/* The ui-scale round (docs/ui-scale/SPEC.md §3): the Interface
             * size row — the helper line + the three-way segmented control,
             * the Theme switch's own shape and a11y (radiogroup + radio +
             * the selected state), applying instantly like the theme (the
             * provider re-renders the sc() seats; no restart). */}
            <View className={sc("x--screen pb-screen pt-1")}>
              <Text className={sc("pb-2 text-detail text-ink-muted dark:text-ink-muted-night")}>
                {t.settingsContent.uiSizeHelper}
              </Text>
              <View
                className="flex-row gap-1 rounded-control border border-line bg-surface p-1 dark:border-line-night dark:bg-surface-night"
                accessibilityRole="radiogroup"
                accessibilityLabel={t.settingsContent.uiSize}
              >
                {uiScaleChoices.map((choice) => {
                  const active = uiScale === choice.value;
                  return (
                    <Pressable
                      key={choice.value}
                      accessibilityRole="radio"
                      accessibilityLabel={choice.label}
                      accessibilityState={{ selected: active }}
                      onPress={() => onUiScaleChange(choice.value)}
                      className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${
                        active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                      }`)}
                    >
                      <Text
                        className={sc(active
                            ? "text-button text-brand dark:text-brandNight"
                            : "text-button text-ink dark:text-ink-night")}
                      >
                        {choice.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Section>

          {/* ── Language (§120: the bilingual round; the Appearance section's
              own picker pattern, the honest restart notice beneath) ── */}
          <Section title={t.settingsContent.language}>
            <View
              className="m-3 flex-row gap-1 rounded-control border border-line bg-surface p-1 dark:border-line-night dark:bg-surface-night"
              accessibilityRole="radiogroup"
              accessibilityLabel={t.settingsContent.language}
            >
              {localeChoices.map((choice) => {
                const active = locale === choice.value;
                return (
                  <Pressable
                    key={choice.value}
                    accessibilityRole="radio"
                    accessibilityLabel={choice.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => chooseLocale(choice.value)}
                    className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${
                      active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                    }`)}
                  >
                    <Text
                      className={sc(active
                          ? "text-button text-brand dark:text-brandNight"
                          : "text-button text-ink dark:text-ink-night")}
                    >
                      {choice.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {localeNeedsRestart ? (
              <Text className={sc("x--screen pb-3 text-sm text-ink-muted dark:text-ink-muted-night")}>
                {t.settingsContent.languageRestartNotice}
              </Text>
            ) : null}
            {/* §139 A9: the Farsi-numerals preference — fa-locale ONLY (the
             * owner's ask is "an option in settings for Farsi users"). A
             * Farsi user's typed Latin digits map to ۰-۹ at the content
             * inputs, stored Latin digits shape at the content renders; the
             * vault's stored bytes never change. DEFAULT ON; the value is
             * device-local (the locale seam's own SecureStore shape). */}
            {locale === "fa" ? (
              <View className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen py-2")}>
                <View className="flex-1">
                  <Text className={sc("text-row text-ink dark:text-ink-night")}>
                    {t.settingsContent.faNumerals}
                  </Text>
                  <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                    {t.settingsContent.faNumeralsNote}
                  </Text>
                </View>
                <TokenSwitch
                  value={faNumerals}
                  onValueChange={setFaNumerals}
                  dark={dark}
                  label={t.settingsContent.faNumerals}
                />
              </View>
            ) : null}
          </Section>

          {/* ── Vault (the library-UX round adds the recovery row; §124 adds
              the Vaults row — the one-tap switcher's second door) ── */}
          <Section title={t.settingsContent.vault}>
            {/* §124: the Vaults row (the Appearance picker pattern — the
             *  live choice as the value, one tap to the switcher sheet). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.vaults.label}
              onPress={onOpenVaults}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen active:opacity-80")}
            >
              <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                {t.vaults.label}
              </Text>
              <View className="flex-row items-center gap-2">
                <Text
                  className={sc("max-w-40 text-detail text-ink-muted dark:text-ink-muted-night")}
                  numberOfLines={1}
                >
                  {activeVaultName}
                </Text>
                <IcChevronRight
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
              </View>
            </Pressable>
            <View className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen py-2")}>
              <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                {t.strings.settings.showLast4}
              </Text>
              <TokenSwitch
                value={model.showLast4}
                onValueChange={toggleLast4}
                dark={dark}
                label={t.strings.settings.showLast4}
              />
            </View>
            {/* §126 W2 (the §59 amendment's setting): "Redact content from
             * search" — DEFAULT OFF (nothing redacted = the full content
             * search, the owner's "off mode"); ON restores today's
             * metadata-only index. Device-local, never the vault (G3). The
             * showLast4 row's neighbor; the note is the one-sentence
             * recovery-why. The flip is LIVE — the caller re-reads the
             * model, an instant re-index, no restart. */}
            <View className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen py-2")}>
              <View className="flex-1">
                <Text className={sc("text-row text-ink dark:text-ink-night")}>
                  {t.settingsContent.searchRedact}
                </Text>
                <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                  {t.settingsContent.searchRedactNote}
                </Text>
              </View>
              <TokenSwitch
                value={model.searchRedact}
                onValueChange={toggleSearchRedact}
                dark={dark}
                label={t.settingsContent.searchRedact}
              />
            </View>
            {/* The retired nav tab's new home: Trash & recovery, the §5.7
             *  entry point with its count badge riding the row. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.settingsContent.trashRow}
              onPress={onOpenTrash}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 border-t border-divider px-screen active:opacity-80 dark:border-divider-night")}
            >
              <View className="flex-1 flex-row items-center gap-3">
                <IcTrash2
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
                <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                  {t.settingsContent.trashRow}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {model.trashCount > 0 ? (
                  <View className="rounded-full bg-brandSoft px-1.5 py-0.5 dark:bg-brandSoft-night">
                    <Text className="text-tab font-medium text-brand dark:text-brandNight">
                      {model.trashCount}
                    </Text>
                  </View>
                ) : null}
                <IcChevronRight
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
              </View>
            </Pressable>
          </Section>

          {/* ── Shared credentials (§180 ask 4): the module switch +, while
           * on, the row that opens the scan/merge page. The page left the
           * bottom bar (ask 8's four tabs); Settings is its home — the
           * trash row's precedent. The switch is per-device; the vault's
           * shared data is untouched by it. */}
          <Section title={t.settingsContent.sharedModuleTitle}>
            <View className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen py-2")}>
              <View className="flex-1">
                <Text className={sc("text-row text-ink dark:text-ink-night")}>
                  {t.settingsContent.sharedModule}
                </Text>
                <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                  {t.settingsContent.sharedModuleNote}
                </Text>
              </View>
              <TokenSwitch
                value={sharedModule}
                onValueChange={onSharedModuleChange}
                dark={dark}
                label={t.settingsContent.sharedModule}
              />
            </View>
            {sharedModule ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.settingsContent.sharedPageRow}
                onPress={onOpenShared}
                className={sc("min-h-menu flex-row items-center justify-between gap-3 border-t border-divider px-screen active:opacity-80 dark:border-divider-night")}
              >
                <View className="flex-1 flex-row items-center gap-3">
                  <IcLayers
                    className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                    accessibilityElementsHidden
                  />
                  <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                    {t.settingsContent.sharedPageRow}
                  </Text>
                </View>
                <IcChevronRight
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
              </Pressable>
            ) : null}
          </Section>

          {/* ── Data tools (§113: Import joins Share; read-only hides the
           *  import — it writes; Share only reads) ── */}
          <Section title={t.settingsContent.dataTools}>
            {model.readOnly ? null : (
              <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.dataTools.importBackup}
              onPress={onImportStart}
              disabled={importBusy}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen active:opacity-80")}
            >
              <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                {t.dataTools.importBackup}
              </Text>
              {importBusy ? (
                <Text className={sc("text-row text-ink-muted dark:text-ink-muted-night")}>…</Text>
              ) : (
                <IcChevronRight
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
              )}
            </Pressable>
            {/* W5 A6 (§127): "Import Markdown / TXT" — the multi-file .md/.txt
             *  import (importFiles.importMarkdown as the label,
             *  importMarkdownTitle as the row's title/aria). A WRITE
             *  affordance: the row hides on read-only vaults, exactly like
             *  the Import backup row above (the reset card's rule). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.importFiles.importMarkdown}
              onPress={filesImport.start}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 border-t border-divider px-screen active:opacity-80 dark:border-divider-night")}
            >
              <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                {t.importFiles.importMarkdown}
              </Text>
              <IcChevronRight
                className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                accessibilityElementsHidden
              />
            </Pressable>
            </>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.dataTools.shareBackup}
              onPress={() => void runExport()}
              disabled={exporting}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 px-screen active:opacity-80")}
            >
              <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                {t.dataTools.shareBackup}
              </Text>
              {exporting ? (
                <Text className={sc("text-row text-ink-muted dark:text-ink-muted-night")}>…</Text>
              ) : (
                <IcChevronRight
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
              )}
            </Pressable>
          </Section>
          <Text className={sc("px-1 text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.strings.export.plaintextWarning}
          </Text>
          {exportError !== null ? (
            <View
              accessibilityRole="alert"
              className={sc("rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}
            >
              <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>
                {exportError}
              </Text>
            </View>
          ) : null}

          {/* ── Backups (§113: the sealed snapshots, oldest first; a flat
           *  column inside this screen's own scroller — no nested scroll.
           *  §126 W4 (v0.28.0): the Back-up-now row sits ABOVE the list;
           *  the list shows the 3 most recent, with a Show-all disclosure
           *  expanding the full set (≤ 30) inline — the owner's ask, the
           *  desktop twin's shape; restore per-row unchanged. A read-only
           *  vault hides the row (a write affordance, the reset rule). ── */}
          <Section title={model.backups.length > 0 ? t.dataTools.backupsCount(model.backups.length) : t.dataTools.backups}>
            {model.readOnly ? null : (
              <View className={sc("flex-row items-center gap-3 border-b border-divider px-screen dark:border-divider-night")}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.dataTools.backupNow}
                  onPress={backupNow}
                  className={sc("my-2 min-h-toolbar flex-1 items-center justify-center rounded-control border border-line bg-brandSoft px-screen active:opacity-80 dark:border-line-night")}
                >
                  <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.dataTools.backupNow}</Text>
                </Pressable>
              </View>
            )}
            {model.backups.length === 0 ? (
              <View className={sc("x--screen py-3")}>
                <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                  {t.dataTools.noBackups}
                </Text>
              </View>
            ) : (
              <>
                {(showAllBackups ? model.backups : model.backups.slice(-3)).map((backup) => (
                  <BackupRowCard
                    key={backup.name}
                    backup={backup}
                    readOnly={model.readOnly}
                    onRestore={() => restore(backup)}
                  />
                ))}
                {model.backups.length > 3 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showAllBackups ? t.dataTools.hideAllBackups : t.dataTools.showAllBackups(model.backups.length)
                    }
                    onPress={() => setShowAllBackups((v) => !v)}
                    className={sc("min-h-menu flex-row items-center justify-center px-screen active:opacity-70")}
                  >
                    <Text className={sc("text-button text-brand dark:text-brandNight")}>
                      {showAllBackups
                        ? t.dataTools.hideAllBackups
                        : t.dataTools.showAllBackups(model.backups.length)}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </Section>

          {/* ── Start from scratch (§114, the desktop D§47 danger zone —
           *  between Backups and About, the desktop's own order; a write
           *  affordance, so read-only vaults hide it) ── */}
          {model.readOnly ? null : (
            <Section title={t.strings.settings.reset.title}>
              <View className={sc("gap-3 px-screen py-screen")}>
                <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                  {t.resetData.description}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.resetData.eraseButton}
                  onPress={() => {
                    setAlsoResetSettings(false);
                    setResetOpen(true);
                  }}
                  className={sc("min-h-toolbar self-start items-center justify-center rounded-control border border-line bg-dangerSoft px-screen active:opacity-80 dark:border-line-night dark:bg-dangerSoft-night")}
                >
                  <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
                    {t.resetData.eraseButton}
                  </Text>
                </Pressable>
              </View>
            </Section>
          )}

          {/* ── About ── */}
          <Section title={t.settingsContent.about}>
            <View className={sc("gap-1 px-screen py-screen")}>
              <Text className={sc("text-row text-ink dark:text-ink-night")}>
                {t.settingsContent.entries(liveItems)} · {t.settingsContent.groups(liveGroups)} ·{" "}
                {t.settingsContent.folders(model.categories.length)}
              </Text>
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                {appName} {APP_VERSION}
              </Text>
            </View>
            {/* The ui-scale round (docs/ui-scale/SPEC.md §8, Fix E — the
             * owner's "in about of clavis mobile, put the github button of
             * project" report): the GitHub row — menu height, the
             * out-link affordance glyph, the trash row's own idiom (the
             * family's leading-glyph rhythm). React Native's Linking
             * opens the project page; NO new dependency, and the
             * no-INTERNET production build holds — a VIEW intent needs no
             * INTERNET permission, only Android 11+ package visibility,
             * which the merged manifest's `<queries>` https entry
             * provides (verified on the local production prebuild:
             * `<data android:scheme="https"/>` + BROWSABLE present,
             * INTERNET still tools:node="remove" — Expo's prebuild
             * default, no app.config.ts change needed). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.settingsContent.aboutGithubA11y}
              onPress={() => {
                void Linking.openURL("https://github.com/assadigit/clavis-mobile").catch(() => undefined);
              }}
              className={sc("min-h-menu flex-row items-center justify-between gap-3 border-t border-divider px-screen active:opacity-80 dark:border-divider-night")}
            >
              <View className="flex-1 flex-row items-center gap-3">
                <IcExternalLink
                  className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                  accessibilityElementsHidden
                />
                <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                  {t.settingsContent.aboutGithub}
                </Text>
              </View>
            </Pressable>
          </Section>

          {/* ── Diagnostics (§100, D53) — ONLY in perf-instrumented builds.
           *  Un-instrumented builds render nothing: perfEnabled() is a
           *  bundle-time constant, so this card (and the marks feeding it)
           *  do not exist in the normal release path until the §78 build
           *  exports the flag. Rows are this-launch cold-start numbers from
           *  core/perf.ts; §0.5 holds — timestamps only, never values. */}
          {perfEnabled() ? (
            <Section title={t.perf.diagnostics}>
              <View className={sc("gap-3 px-screen py-screen")}>
                {(
                  [
                    { label: t.perf.appEntry, name: "app-entry" },
                    { label: t.perf.bootVisible, name: "boot-visible" },
                    { label: t.perf.listInteractive, name: "list-interactive" },
                    /* §16/§100: the Quick sheet's marks (wired with Phase 1)
                     * — the owner reads the sheet budget (§3.5: first frame
                     *  ≤ 350 ms) at the v0.12.0 gate. */
                  ] as const
                ).map((row) => {
                  const delta = perfDelta(row.name);
                  return (
                    <View key={row.name} className="flex-row items-center justify-between gap-3">
                      <Text className={sc("flex-1 text-row text-ink dark:text-ink-night")}>
                        {row.label}
                      </Text>
                      <Text className={sc("text-row text-ink-muted dark:text-ink-muted-night")}>
                        {delta === null ? "—" : `${delta} ms`}
                      </Text>
                    </View>
                  );
                })}
                <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                  {t.perf.protocolHint}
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
          title={t.resetData.modalTitle}
          cancelLabel={t.strings.editor.cancel}
          confirmLabel={t.resetData.confirmButton}
          disabled={resetWorking}
          onCancel={() => {
            if (!resetWorking) setResetOpen(false);
          }}
          onConfirm={runReset}
        >
          <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.resetData.erasesTitle}
          </Text>
          <View className="gap-1">
            {(
              [
                t.resetData.bulletEntries,
                t.resetData.bulletDeletionMemory,
                t.resetData.bulletBackups(model.backups.length),
              ] as const
            ).map((bullet) => (
              <Text
                key={bullet}
                className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}
              >
                {"• "}
                {bullet}
              </Text>
            ))}
          </View>
          <View className="gap-1">
            <Text className={sc("text-detail text-ink dark:text-ink-night")}>{t.resetData.keepLine}</Text>
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm text-ink-muted dark:text-ink-muted-night">
                {t.resetData.alsoResetSettings}
              </Text>
              <TokenSwitch
                value={alsoResetSettings}
                onValueChange={setAlsoResetSettings}
                dark={dark}
                label={t.resetData.alsoResetSettings}
              />
            </View>
          </View>
          <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>
            {t.strings.settings.reset.confirm}
          </Text>
        </ConfirmDialog>
      ) : null}
    </View>
  );
});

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
  const sc = useSc();
  const t = useStrings();

  const takenOn = backup.takenAt.slice(0, 10);
  return (
    <View className={sc("min-h-menu flex-row items-center gap-3 border-b border-divider px-screen dark:border-divider-night")}>
      <View className="min-w-0 flex-1 gap-1 py-2">
        <Text numberOfLines={1} className={sc("text-row text-ink dark:text-ink-night")}>
          {backup.name}
        </Text>
        <Text numberOfLines={1} className="text-tab text-ink-muted dark:text-ink-muted-night">
          {takenOn} · {t.dataTools.bytes(backup.sizeBytes)}
        </Text>
      </View>
      {readOnly ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.dataTools.restore}
          onPress={onRestore}
          className={sc("min-h-touch items-center justify-center rounded-control border border-line px-screen active:opacity-80 dark:border-line-night")}
        >
          <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.dataTools.restore}</Text>
        </Pressable>
      )}
    </View>
  );
}
