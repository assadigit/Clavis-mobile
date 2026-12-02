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
 * - Data tools: "Export backup" — the D7 mobile→desktop half: the core's
 *   byte-exact clavis-backup payload (ExportBackupString) shared through
 *   the OS share sheet (backupExport.ts). With the §86 editor suite this
 *   closes the round trip: a vault that grew on the phone goes back.
 * - About: the honest counts + the D52 version stamp (device reports).
 *
 * Desktop DNA: uppercase micro section headers, surface cards with hairline
 * dividers, the tinted selected pill for the active theme choice.
 */

import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_VERSION } from "@clavis/core";
import type { ExportOutcome } from "../core/backupExport";
import type { LibraryModel } from "../core/libraryModel";
import { perfDelta, perfEnabled } from "../core/perf";
import type { DispatchFn } from "./EntryDetail";
import { TokenSwitch } from "./TokenSwitch";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import type { ThemePref } from "../core/theme";
import { appName, perf as perfStrings, settingsContent, settingsLock, strings } from "../strings";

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
  onClose,
  getModel,
  dispatch,
  themePref,
  onThemeChange,
  onExport,
  dark,
}: {
  onClose: () => void;
  /** Fresh model reads (the session seam — refreshed after the toggle). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §86: the persisted Appearance choice (theme.ts). */
  themePref: ThemePref;
  onThemeChange: (pref: ThemePref) => void;
  /** §86: Data tools — the export+share flow (backupExport.ts). */
  onExport: () => Promise<ExportOutcome>;
  /** The effective dark flag (the Switch's token side). */
  dark: boolean;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  /* §89: the measured top-pin (the rule is default-top everywhere). */
  const top = useTopAlignedScroll();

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

  const themeChoices: ReadonlyArray<{ label: string; pref: ThemePref }> = [
    { label: settingsContent.themeSystem, pref: "system" },
    { label: settingsContent.themeLight, pref: "light" },
    { label: settingsContent.themeDark, pref: "dark" },
  ];

  const liveItems = model.rows.filter((r) => r.kind === "item").length;
  const liveGroups = model.rows.filter((r) => r.kind === "group").length;

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 gap-4 px-4 py-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={settingsLock.back}
            onPress={onClose}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-base font-medium text-brand">{settingsLock.back}</Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-ink dark:text-ink-night"
          >
            {settingsLock.title}
          </Text>
          {/* Balance the Back button so the header title stays centered. */}
          <View className="min-h-11 px-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text className="text-base font-medium text-transparent">{settingsLock.back}</Text>
          </View>
        </View>

        {/* §89: onLayout + minHeight — Settings rarely runs short, but the
         * rule is one rule: every vertical scroller pins its content from
         * the top by measurement, not by platform mood. */}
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

          {/* ── Vault ── */}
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
          </Section>

          {/* ── Data tools ── */}
          <Section title={settingsContent.dataTools}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={settingsContent.exportBackup}
              onPress={() => void runExport()}
              disabled={exporting}
              className="min-h-12 flex-row items-center justify-between gap-3 px-4 active:opacity-80"
            >
              <Text className="flex-1 text-base text-ink dark:text-ink-night">
                {settingsContent.exportBackup}
              </Text>
              <Text className="text-base text-ink-muted dark:text-ink-muted-night">
                {exporting ? "…" : "›"}
              </Text>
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
           * Un-instrumented builds render nothing: perfEnabled() is a
           * bundle-time constant, so this card (and the marks feeding it)
           * do not exist in the normal release path until the §78 build
           * exports the flag. Rows are this-launch cold-start numbers from
           * core/perf.ts; §0.5 holds — timestamps only, never values. */}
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
                     * ≤ 350 ms) at the v0.12.0 gate. */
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
    </SafeAreaView>
  );
}
