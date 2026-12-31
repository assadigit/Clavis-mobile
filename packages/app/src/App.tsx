/**
 * The app state machine (§79, then §80; the v0.2.0 device report's answer;
 * §83 for the import path).
 *
 *   BOOT ──probe──┬─ no vault ──────────▶ WELCOME ──create/import──▶ READY
 *                 └─ vault ──┬─ content ▶ READY (silent open, no prompt)
 *                            └─ empty ──▶ WELCOME (§82) unless this
 *                               process already created/imported it
 *   KEY_LOSS ──start fresh / import──▶ READY      (D21)
 *   LOAD_FAILED ──retry──▶ BOOT
 *   any state, AppState → background ──▶ MASK (D18: session dropped,
 *     key zeroed) ──active──▶ BOOT (silent reopen) — UNLESS a bootstrap
 *     flow is in flight (§83): the flow owns the transition, and the
 *     mask stays up until it lands (ready / its asking screen /
 *     load-failed).
 *
 * - §80 (owner instruction): Phase 1 has NO lock surface — no PIN, no
 *   fingerprint, no lock screen, no Settings toggle. The app opens
 *   straight in, always; the security options return in a later phase,
 *   designed against a working MVP.
 * - First run is the Welcome landing: "Create a new vault" / "Import from
 *   backup" (the owner's exact shape) — nothing is auto-created.
 * - §82 (owner instruction on the v0.4.0 device report): an EMPTY vault is
 *   still pre-setup. The owner's device holds the untouched starter vault
 *   the v0.2.0 tap-then-crash wrote, and v0.4.0 opened it into a dead
 *   library page instead of the landing. The landing is therefore the home
 *   screen whenever the vault has no items and no groups — cold start OR
 *   return — EXCEPT within a process that just created/imported the vault
 *   (explicitSetupRef: never re-ask the user who just answered).
 * - Backgrounding disposes the session (zeroing the in-memory key) before
 *   the mask renders (D18); returning reopens silently.
 * - Busy/error state lives HERE, not in the screens: the file picker
 *   backgrounds the app (mask ⇒ the screen unmounts) — screen-local state
 *   would silently drop the in-flight result of the very action the user
 *   started.
 * - §83 (the v0.5.0 device report): the picker's return used to re-run
 *   boot() concurrently with the in-flight import — openVault() read the
 *   pre-wipe key and hit the wiped envelope inside the import's re-key
 *   window (wipe → new key → rewrite), and a good desktop import ended on
 *   the load-failed panel. The mask→active boot is suppressed while a
 *   bootstrap flow is busy; the flow itself restores its asking screen on
 *   every non-terminal exit and never strands the mask (a thrown error
 *   routes to the load-failure panel).
 * - Dark mode follows the OS (userInterfaceStyle "automatic" + NativeWind
 *   `dark:` variants); the status bar follows the theme; safe areas are
 *   respected on every screen.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, I18nManager, View, useColorScheme } from "react-native";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import type { Locale } from "@clavis/strings";
import {
  createAdditionalVault,
  createNewVault,
  importFromBackup,
  openVault,
  type VaultSession,
} from "./core/session";
import { exportAndShareBackup } from "./core/backupExport";
import { pickAndReadBackup, type ImportDraft, type ImportSummary } from "./core/backupImport";
import {
  emptyFilesImportDraft,
  FilesImportContext,
  FilesImportSheet,
  parseFilesPreview,
  pickImportFiles,
  toWireFiles,
  type FilesImportApi,
  type FilesImportDraft,
} from "./ui/FilesImportSheet";
import {
  emptyFolderImportDraft,
  FolderImportContext,
  FolderImportSheet,
  parseFolderImportPreview,
  toFolderImportFiles,
  type FolderImportApi,
  type FolderImportDraft,
  type FolderImportSummaryUI,
} from "./ui/FolderImportSheet";
import { Toast, useToast } from "./ui/Toast";
import {
  ensureVaultLayout,
  listVaults,
  removeVaultEntry,
  renameVaultEntry,
  deleteVaultEntry,
  type VaultEntry,
} from "./core/vaults";
import { phaseAfterOpen } from "./core/vaultSwitcherModel";
import {
  appSwitchDecision,
  BACKGROUND_GRACE_MS,
  rootRender,
} from "./core/appStateModel";
import {
  captureEditorSnapshot,
  clearEditorSnapshot,
  loadEditorSnapshotRaw,
  type EditorSnapshot,
} from "./core/uiState";
import { loadFaNumerals, loadLocale, saveFaNumerals, saveLocale, setMirrorFaNumerals, setMirrorLocale } from "./core/locale";
import { effectiveDark, loadThemePref, saveThemePref, type ThemePref } from "./core/theme";
import { loadUiScale, saveUiScale, UiScaleContext, type UiScale } from "./core/uiScale";
import { loadSharedModule, saveSharedModule, sharedModuleOn, type SharedModulePref } from "./core/sharedModulePref";
import { SharedModuleProvider } from "./ui/sharedModule";
import { KeyLossScreen } from "./ui/KeyLossScreen";
import { LoadFailedScreen } from "./ui/LoadFailedScreen";
import { MaskOverlay, MaskScreen } from "./ui/MaskScreen";
import { TabShell } from "./ui/TabShell";
import type { VerbOutcome } from "./ui/VaultSwitcher";
import { WelcomeScreen } from "./ui/WelcomeScreen";
import { appStringsFor, LocaleContext, StringsContext } from "./strings";
import { perfMark } from "./core/perf";

/* §100 (D53, SPEC §11.2): the app-entry mark fires at App-module evaluation —
 * the earliest stable JS point (index.ts's stylesheet + crypto-polyfill side
 * effects run just before it; the native prefix is am-start -W's half). A
 * no-op in un-instrumented builds; first-wins per process (cold-start
 * protocol — see core/perf.ts). */
perfMark("app-entry");

/* §120 (the bilingual round): Android lays out from process start —
 * allowRTL up front so the mirrored layout is even possible; the live
 * choice forceRTL's as soon as it loads (the effect below). Mid-process
 * flips re-render the strings but do NOT re-flow the native layout —
 * the Settings row says so honestly (settingsContent.languageRestartNotice). */
I18nManager.allowRTL(true);

type Phase =
  | { readonly kind: "boot" } // deciding / silently opening (renders the mask)
  | { readonly kind: "welcome" }
  | { readonly kind: "ready" }
  | { readonly kind: "keyloss" }
  | { readonly kind: "loadfailed" }
  | { readonly kind: "mask" };

/** §124: the active vault's live identity (App's state — the header chip,
 *  the Settings row, and the switcher's active row read it; refreshed at
 *  every adopt and on rename). */
interface ActiveVault {
  readonly id: string;
  readonly name: string;
}

export default function App() {
  const [phase, setPhase] = useState<Phase>({ kind: "boot" });
  const [session, setSession] = useState<VaultSession | null>(null);
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  /** §85: "Imported N entries." — shown once on the Library after a
   *  completed import (the v0.7.0 report could not tell it worked). */
  const [importNotice, setImportNotice] = useState<string | null>(null);
  /** §113: the in-Settings import draft — held HERE (§83's lesson: the
   *  document picker backgrounds the app and unmounts every screen; the
   *  picked file must survive that cycle) and rendered by the shell as a
   *  modal over whatever tab is active. Null = no flow in flight. */
  const [importDraft, setImportDraft] = useState<ImportDraft | null>(null);
  /** §113: true while the Settings import's picker flow runs (the row
   *  defers; the mask→active boot is suppressed below). */
  const [settingsImportBusy, setSettingsImportBusy] = useState(false);
  /** W5 A6 (§127): the multi-file import draft — App-held like §113's
   *  backup draft (§83: the picker backgrounds the app, the shell and its
   *  screens unmount — the files, the preview, the choices must survive;
   *  the sheet renders as an App-level modal over whatever phase is up).
   *  Null = no flow in flight. */
  const [filesImportDraft, setFilesImportDraft] = useState<FilesImportDraft | null>(null);
  /** W5 A6: true while the files pick runs — the App-level ref below carries
   *  the §113 boot-suppression guard (the state half is unneeded: the sheet
   *  shows its own "…" while picking). */
  const filesImportBusyRef = useRef(false);
  /** M1 (the desktop S3 wiring's mobile twin): the folder import draft —
   *  App-held like the files draft (§83: the picker backgrounds the app, the
   *  shell and every screen unmount — the picked files, the review rows and
   *  every choice must survive the cycle; the sheet renders as an App-level
   *  modal over whatever phase is up, the draft never losing its folder).
   *  Null = no flow in flight. */
  const [folderImportDraft, setFolderImportDraft] = useState<FolderImportDraft | null>(null);
  /** M1: true while the folder pick runs — the ref carries the §113
   *  boot-suppression guard (the applySwitch reboot branch below), exactly
   *  the filesImportBusyRef seam. */
  const folderImportBusyRef = useRef(false);
  /* W5 A6: the applied import's success toast — App-level so it outlives
   *  the sheet's unmount (the close rides the same commit). */
  const { toast: filesToast, show: showFilesToast, dismiss: dismissFilesToast } = useToast();
  /** §86: the Appearance choice (theme.ts — System/Light/Dark, persisted
   *  app-locally; "system" is the pre-§86 behavior). Until the stored
   *  preference loads, "system" is the safe default. */
  const [themePref, setThemePref] = useState<ThemePref>("system");
  /* The ui-scale round (docs/ui-scale/SPEC.md §3): the interface scale
   * (uiScale.ts — Small/Normal/Large, persisted app-locally like the
   * theme). Normal is the spec's chosen default (Large ≡ today's look,
   * kept exactly; anyone who wants today's density picks Large). Until
   * the stored preference loads, Normal is the honest boot default. */
  const [uiScale, setUiScaleState] = useState<UiScale>("normal");
  /* §180 ask 4 (the v0.46.3 device report): the Shared-credentials module
   * switch — per-device (the sortPref seam), ON until the stored choice
   * lands (every prior version's behavior is the safe default). */
  const [sharedModulePref, setSharedModulePref] = useState<SharedModulePref>("on");
  const osDark = useColorScheme() === "dark";
  const dark = effectiveDark(themePref, osDark);
  /* §88: the NativeWind side of the theme — setColorScheme drives the
   * APPEARANCE OVERRIDE, which is what every dark: variant actually
   * resolves against on native (see the carrier note below). */
  const { setColorScheme } = useNativeWindColorScheme();
  const sessionRef = useRef<VaultSession | null>(null);
  const phaseRef = useRef<Phase>({ kind: "boot" });
  const bootstrapBusyRef = useRef(false);
  /** §113: the Settings import flow's own §83 guard — while it holds, the
   *  mask→active boot must not race the flow's own reopen (the picker
   *  backgrounds the app exactly like the first-run import's picker). */
  const settingsImportBusyRef = useRef(false);
  /* §100 (D53): boot-visible fires ONCE — the first commit of a CONTENT
   * screen (anything but the boot mask). Under §80's no-lock posture this is
   * the honest “lock screen visible” stand-in; Phase 8's lock moves the mark
   * to the lock screen and reactivates §3.5's unlock→list budget (§100). */
  const bootVisibleMarkedRef = useRef(false);
  /** §82: this process already created/imported a vault — a background→
   *  return cycle re-opens an empty vault straight in (never re-asks the
   *  user who just answered). A cold start resets it with the process. */
  const explicitSetupRef = useRef(false);
  /* ── §124: the multi-vault state — the registry's entries, the active
   *  vault's identity, and the key-loss target (the exits' §124 target:
   *  one vault's dead key never locks the others). */
  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>([]);
  const [activeVault, setActiveVault] = useState<ActiveVault | null>(null);
  /** The active id's ref mirror — §113's reopenAfterPicker reads it after
   *  the picker's background cycle (the session is gone; the id stays). */
  const activeVaultRef = useRef<ActiveVault | null>(null);
  /** The vault whose key was lost (D21, §124 — the landing's exits target
   *  it: createNewVault/importFromBackup re-key THAT vault). */
  const keylossVaultRef = useRef<string | null>(null);
  /* §137 M2: the background grace timer — armed on background, disarmed on
   * the return; its expiry is the deliberate re-lock (D18 kept as a bound:
   * dropSession fires, the re-boot path owns the next return). */
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* §137 M2: the cold-boot restore — the persisted snapshot loads BEFORE the
   * first boot (the race-free hand-off), is consumed once (the first adopt
   * of the process), and only ever opens for the vault it was captured
   * under. */
  const pendingRestoreRef = useRef<EditorSnapshot | null>(null);
  const restoreConsumedRef = useRef(false);
  const [restoredUiState, setRestoredUiState] = useState<EditorSnapshot | null>(null);

  useEffect(() => {
    void loadThemePref().then(setThemePref);
    // The ui-scale round: the interface scale loads beside the theme
    // (per-device, never the vault — the theme's own seam).
    void loadUiScale().then(setUiScaleState);
    // §180 ask 4: the Shared-credentials module switch loads beside the
    // theme (per-device, never the vault).
    void loadSharedModule().then(setSharedModulePref);
    // §120: the persisted language loads beside the theme (per-device,
    // never the vault); "en" is the safe default until it lands. The
    // value this process STARTED with is kept for the restart notice —
    // a fresh boot with fa persisted is already laid out RTL (no notice).
    void loadLocale().then((loaded) => {
      startLocaleRef.current = loaded;
      setLocale(loaded);
    });
    // §139 A9: the numeral preference loads beside the locale (the same
    // SecureStore seam — a fa user's digits map only once the mirror
    // knows the choice; the ON default holds until it lands).
    void loadFaNumerals().then(setFaNumeralsState);
  }, []);

  /* §120: the locale state beside themePref. The mirror keeps the pure
   * modules (libraryTree toasts, the import flow's own failures) on the
   * live choice; forceRTL pushes the layout direction to the native side
   * (Android applies it at process start — the honest restart notice). */
  const [locale, setLocale] = useState<Locale>("en");
  const startLocaleRef = useRef<Locale>("en");
  useEffect(() => {
    setMirrorLocale(locale);
    I18nManager.forceRTL(locale === "fa");
  }, [locale]);

  /* §139 A9: the Farsi-numerals preference's state (fa-locale surface,
   * default ON — the ask's own default). The mirror keeps the pure
   * mapping helpers (farsiDigits) on the live choice; the helpers
   * compose it with the locale mirror, so an English process maps
   * nothing whatever the stored item says (the en null path). */
  const [faNumerals, setFaNumeralsState] = useState(true);
  useEffect(() => {
    setMirrorFaNumerals(faNumerals);
  }, [faNumerals]);

  /** §139 A9: the Settings toggle's choice — set, persist (the locale
   *  seam's SecureStore item), and every content input/render re-resolves
   *  live (no restart — the mapping helpers read the mirror at call
   *  time). */
  const handleFaNumeralsChange = useCallback((on: boolean) => {
    setFaNumeralsState(on);
    void saveFaNumerals(on);
  }, []);

  /** §120: the Settings Language row's choice — set, persist, and the
   *  tree re-renders in the new words (the layout direction asks for a
   *  restart — the row says so). */
  const handleLocaleChange = useCallback((next: Locale) => {
    setLocale(next);
    void saveLocale(next);
  }, []);

  /* §88 (the v0.10.0 device report: "the dark/light theme doesn't work. it
   * always is light."): the §86 design relied on the `dark` CLASS on the
   * carrier, but NativeWind on native compiles `dark:` variants to a
   * prefers-color-scheme media query resolved against the colorScheme
   * observable (react-native-css-interop conditions.js — `.dark *` never
   * survives into the native stylesheet; the compiled CSS has no `.dark`
   * rule at all, verified against the app's own tailwind output). The class
   * was inert on Android: dark mode only ever followed the OS, so a manual
   * Dark choice on a light-mode phone did nothing.
   *
   * The fix: push the preference through NativeWind's setColorScheme (the
   * supported manual-dark-mode API — it requires darkMode: "class", which
   * this app sets). "dark"/"light" install an Appearance override that the
   * observable (and RN's own useColorScheme) follow; "system" clears it
   * back to the OS scheme. The effect is idempotent — safe on every pref
   * change and on boot. */
  useEffect(() => {
    setColorScheme(themePref);
  }, [themePref, setColorScheme]);

  /** §86: Settings' Appearance choice — set, persist, and the root's dark
   *  class (below) re-resolves every dark: variant in the tree. */
  const handleThemeChange = useCallback((pref: ThemePref) => {
    setThemePref(pref);
    void saveThemePref(pref);
  }, []);
  /** The ui-scale round (SPEC §3): the Interface size choice — set,
   *  persist, and the tree re-renders with the scaled class variants
   *  (the sc() seats resolve per-render from the context; no restart,
   *  like the theme). */
  const handleUiScaleChange = useCallback((scale: UiScale) => {
    setUiScaleState(scale);
    void saveUiScale(scale);
  }, []);
  /* §180 ask 4: the module switch flips live (the Settings row, the shared
   * marks on items) and persists per-device; a write failure keeps the
   * in-memory choice for this process (the pref module's own policy). */
  const handleSharedModuleChange = useCallback((on: boolean) => {
    const pref: SharedModulePref = on ? "on" : "off";
    setSharedModulePref(pref);
    void saveSharedModule(pref);
  }, []);

  /** The single phase setter — keeps the ref mirror honest for listeners. */
  const goPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const adoptSession = useCallback(
    (next: VaultSession, notice: string | null = null) => {
      sessionRef.current = next;
      setSession(next);
      setBootstrapError(null);
      setImportNotice(notice);
      goPhase({ kind: "ready" });
      /* §137 M2: the process-death net's hand-off — ONCE per process, at
       * the first adopt (the cold boot). A snapshot that belongs to the
       * vault being opened becomes the shell's one-shot restore; anything
       * else (another vault's, none, corrupt) is discarded, and the item
       * clears either way (consumed). */
      if (!restoreConsumedRef.current) {
        restoreConsumedRef.current = true;
        const snap = pendingRestoreRef.current;
        pendingRestoreRef.current = null;
        void clearEditorSnapshot();
        if (snap !== null && snap.editor !== null && snap.vaultId === next.vaultId) {
          setRestoredUiState(snap);
        }
      }
    },
    [goPhase],
  );

  /** D18: zero the key, drop the store — every in-memory secret goes. */
  const dropSession = useCallback(() => {
    sessionRef.current?.dispose();
    sessionRef.current = null;
    setSession(null);
  }, []);

  /* ── boot: the §80 decision tree (cold start, retry, mask→active) ────── */

  /** §124: refreshes the multi-vault state from the registry (the
   *  switcher's list + the active identity). The registry is the one
   *  source; the session's own id names the active entry. */
  const refreshVaultState = useCallback((activeId: string | null) => {
    const entries = listVaults();
    setVaultEntries(entries);
    const active = activeId === null ? null : (entries.find((e) => e.id === activeId) ?? null);
    setActiveVault(active);
    activeVaultRef.current = active;
  }, []);

  /**
   * §124: the ONE open path every surface shares — boot, a switch, the
   * mask→active return. Opens the vault by id, routes the outcome through
   * the pure phase model (§80's straight-in, §82's empty-vault landing
   * with the justAnswered exemption, D21's keyloss, §5.11's loadfailed),
   * refreshes the multi-vault state, and adopts with the caller's notice
   * (the migrated boot / the switched / created sentences — §85's one-shot
   * banner channel).
   */
  const openAndAdopt = useCallback(
    async (id: string, notice: string | null): Promise<void> => {
      const outcome = await openVault(id, listVaults());
      if (outcome.ok) {
        if (
          phaseAfterOpen(
            { ok: true, firstRun: outcome.session.libraryView().firstRun },
            explicitSetupRef.current,
          ) === "welcome"
        ) {
          // §82: an empty vault is pre-setup — the landing, unless this
          // process just created/imported it (the exemption above).
          outcome.session.dispose();
          refreshVaultState(id);
          goPhase({ kind: "welcome" });
          return;
        }
        refreshVaultState(id);
        adoptSession(outcome.session, notice);
        return;
      }
      if (phaseAfterOpen({ ok: false, kind: outcome.kind }, explicitSetupRef.current) === "keyloss") {
        // D21 (per vault, §124): the exits target the LOST vault.
        keylossVaultRef.current = id;
        goPhase({ kind: "keyloss" });
        return;
      }
      goPhase({ kind: "loadfailed" });
    },
    [adoptSession, goPhase, refreshVaultState],
  );

  const boot = useCallback(async () => {
    goPhase({ kind: "boot" });
    setBootstrapError(null);
    // §124: the boot seam — the one-time legacy migration (byte-preserving,
    // idempotent), the registry heal, and the active resolution; the
    // migration's honest failure is the load-failure panel (retry re-runs
    // the whole boot, the legacy layout byte-identical on disk).
    const layout = await ensureVaultLayout();
    if (!layout.ok) {
      goPhase({ kind: "loadfailed" });
      return;
    }
    setVaultEntries(layout.entries);
    if (layout.activeId === null) {
      // Nothing on disk (or an empty registry): the §79/§82 landing owns
      // first run — nothing is auto-created.
      goPhase({ kind: "welcome" });
      return;
    }
    // §80: straight in, no prompt. A migrated boot carries the one-time
    // §124 notice ("Your vault moved into its own folder…").
    await openAndAdopt(
      layout.activeId,
      layout.migrated ? appStringsFor(locale).vaults.migrated : null,
    );
  }, [goPhase, locale, openAndAdopt]);

  /* §137 M2: the restore hand-off is TRANSIENT — the shell's mount-time
   * seeds consume it in the same commit it lands in, and this effect spends
   * it immediately after. Without this, a later vault-switch remount of
   * the shell (mask → boot → a NEW session's first mount) would re-seed
   * from the OLD vault's snapshot — the one-shot rule holds process-wide. */
  useEffect(() => {
    if (restoredUiState !== null) {
      setRestoredUiState(null);
    }
  }, [restoredUiState]);

  useEffect(() => {
    /* §137 M2: the snapshot read gates the FIRST boot — the restore
     * hand-off (at the first adopt) reads a settled ref, never a race.
     * (One secure-store read, once per process; boot follows it.) */
    let cancelled = false;
    void loadEditorSnapshotRaw().then((snap) => {
      if (!cancelled) {
        pendingRestoreRef.current = snap;
        void boot();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [boot]);

  /* §100 (D53): the boot-visible mark — fires on the first commit of any
   * content phase (welcome / ready / keyloss / loadfailed); boot and mask
   * are placeholder screens, never the budget's end point. */
  useEffect(() => {
    if (bootVisibleMarkedRef.current) {
      return;
    }
    if (phase.kind === "boot" || phase.kind === "mask") {
      return;
    }
    bootVisibleMarkedRef.current = true;
    perfMark("boot-visible");
  }, [phase.kind]);

  /** Arm the background grace timer (re-arming replaces any stray one).
   *  The expiry applies the machine's graceExpired decision directly —
   *  mask stays, the deliberate re-lock drops, the snapshot clears. */
  const armGrace = useCallback(() => {
    if (graceTimerRef.current !== null) {
      clearTimeout(graceTimerRef.current);
    }
    graceTimerRef.current = setTimeout(() => {
      graceTimerRef.current = null;
      void clearEditorSnapshot();
      goPhase({ kind: "mask" });
      dropSession();
    }, BACKGROUND_GRACE_MS);
  }, [dropSession, goPhase]);

  /** Disarm it (the return within grace, teardown). Idempotent. */
  const disarmGrace = useCallback(() => {
    if (graceTimerRef.current !== null) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
  }, []);

  /* ── §137 M2: the app-switch listener — mask without dropping, the 5-minute
   *    grace, the process-death capture (core/appStateModel.ts owns the
   *    decision table; this is the application order) ─────────────────── */

  /** Apply one decision object, in the machine's documented order. */
  const applySwitch = useCallback(
    (d: ReturnType<typeof appSwitchDecision>) => {
      if (d.captureSnapshot) {
        const vid = sessionRef.current?.vaultId ?? null;
        if (vid !== null) {
          void captureEditorSnapshot(vid);
        }
      }
      if (d.clearSnapshot) {
        void clearEditorSnapshot();
      }
      if (d.mask) {
        goPhase({ kind: "mask" });
      }
      if (d.dropSession) {
        dropSession();
      }
      if (d.startGrace) {
        armGrace();
      }
      if (d.cancelGrace) {
        disarmGrace();
      }
      if (d.liftToReady) {
        goPhase({ kind: "ready" });
      }
      if (d.reboot) {
        // §83: a bootstrap flow in flight owns the next transition — the
        // guarded re-boot is the DROPPED-session path only (the alive tree
        // lifted above without any boot, busy or not: nothing races a tree
        // that never left).
        if (
          !bootstrapBusyRef.current &&
          !settingsImportBusyRef.current &&
          !filesImportBusyRef.current &&
          !folderImportBusyRef.current
        ) {
          void boot();
        }
      }
    },
    [armGrace, boot, disarmGrace, dropSession, goPhase],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next !== "background" && next !== "active") {
        return; // "inactive" and friends are overlay noise, as ever
      }
      applySwitch(
        appSwitchDecision(
          { sessionAlive: sessionRef.current !== null, phaseKind: phaseRef.current.kind },
          { type: next },
        ),
      );
    });
    return () => {
      subscription.remove();
      disarmGrace();
    };
  }, [applySwitch, disarmGrace]);

  /* ── handlers ─────────────────────────────────────────────────────────── */

  /** WELCOME "Create new Clavis" and KEY_LOSS "Start a new vault" — one flow
   *  (§124: the key-loss exit re-keys the LOST vault — the ref target). */
  const handleCreateNew = useCallback(() => {
    if (bootstrapBusyRef.current) {
      return;
    }
    bootstrapBusyRef.current = true;
    setBootstrapBusy(true);
    setBootstrapError(null);
    void (async () => {
      try {
        const outcome = await createNewVault(keylossVaultRef.current);
        if (outcome.ok) {
          explicitSetupRef.current = true; // §82: answered in this process
          refreshVaultState(outcome.session.vaultId);
          adoptSession(outcome.session);
          return;
        }
        goPhase({ kind: "loadfailed" });
      } catch {
        // §83: an unexpected throw must never strand the mask (the
        // mask→active boot is suppressed while a flow is in flight) — the
        // load-failure panel's honest "Try again" re-runs the full boot.
        goPhase({ kind: "loadfailed" });
      } finally {
        bootstrapBusyRef.current = false;
        setBootstrapBusy(false);
      }
    })();
  }, [adoptSession, goPhase, refreshVaultState]);

  /**
   * WELCOME/KEY_LOSS "Import from Backup": pick → validate → become the
   * vault. A cancelled pick shows nothing; a failed pick/read or a rejected
   * backup shows its error on the screen that asked.
   *
   * §83: the flow also owns the phase while it runs. The picker backgrounds
   * the app (mask), and the mask→active boot is suppressed while
   * `bootstrapBusy` holds (see the AppState listener) — so every non-terminal
   * exit must restore the asking screen itself; a terminal one (a session
   * adopted, or the load-failure panel) sets its phase here. Nothing else
   * transitions until this flow is done.
   */
  const handleImportBackup = useCallback(() => {
    if (bootstrapBusyRef.current) {
      return;
    }
    // The screen the flow was started from — where a cancelled pick, a
    // pick/read failure, or a rejected backup returns (with its error).
    const origin: Phase = phaseRef.current.kind === "keyloss" ? { kind: "keyloss" } : { kind: "welcome" };
    bootstrapBusyRef.current = true;
    setBootstrapBusy(true);
    setBootstrapError(null);
    void (async () => {
      let settled = false; // a terminal phase (ready / loadfailed) was set
      try {
        const picked = await pickAndReadBackup();
        if (picked.kind === "failed") {
          setBootstrapError(picked.error);
        } else if (picked.kind === "ok") {
          const outcome = await importFromBackup(picked.text, keylossVaultRef.current);
          if (outcome.ok) {
            explicitSetupRef.current = true; // §82: answered in this process
            // §85: the counted import lands as the Library's one-shot
            // notice — "Imported N entries." — so the completed import is
            // visible, not silent (the v0.7.0 report's first confusion).
            // §120: the notice speaks the LIVE locale (App sits above its
            // own provider — appStringsFor directly, never the hook).
            adoptSession(
              outcome.session,
              outcome.importedCount !== null
                ? appStringsFor(locale).library.imported(outcome.importedCount)
                : null,
            );
            refreshVaultState(outcome.session.vaultId);
            settled = true;
          } else if (outcome.kind === "import") {
            setBootstrapError(outcome.error);
          } else {
            goPhase({ kind: "loadfailed" });
            settled = true;
          }
        }
        // cancelled: nothing to show — the finally restores the asking screen
      } catch {
        // §83: an unexpected throw mid-flow (the disk may hold a half-run
        // re-key) — the load-failure panel's "Try again" re-runs the full
        // boot, which opens whatever state the disk is in. Never strand the
        // mask.
        goPhase({ kind: "loadfailed" });
        settled = true;
      } finally {
        bootstrapBusyRef.current = false;
        setBootstrapBusy(false);
        if (!settled) {
          goPhase(origin);
        }
      }
    })();
  }, [adoptSession, goPhase, locale, refreshVaultState]);

  /** LOAD_FAILED → Try again: the honest retry re-runs the whole boot. */
  const handleRetry = useCallback(() => {
    void boot();
  }, [boot]);

  /* ── §113: the in-Settings import (Settings → Data tools → Import backup) ── */

  /**
   * Returns to the app after the picker's background cycle: the session
   * was dropped (D18) on most devices — reopen it (the vault on disk is
   * untouched by a pick; no re-key happens here, unlike the first-run
   * import). False = a terminal phase was set (keyloss / loadfailed) and
   * the flow stops there. The empty-vault §82 landing is deliberately NOT
   * re-checked: the owner came from Settings inside this process.
   */
  const reopenAfterPicker = useCallback(async (): Promise<boolean> => {
    if (sessionRef.current !== null) {
      return true; // the app never left the foreground (overlay pickers)
    }
    try {
      // §124: the ACTIVE vault reopens — the ref mirror (the session is
      // gone after the mask; the id stays). The keyloss route targets the
      // reopened vault's own key.
      const id = activeVaultRef.current?.id;
      if (id === undefined) {
        goPhase({ kind: "loadfailed" });
        return false;
      }
      const reopened = await openVault(id, listVaults());
      if (reopened.ok) {
        adoptSession(reopened.session);
        return true;
      }
      if (reopened.kind === "keyloss") {
        keylossVaultRef.current = id;
        goPhase({ kind: "keyloss" });
      } else {
        goPhase({ kind: "loadfailed" });
      }
      return false;
    } catch {
      goPhase({ kind: "loadfailed" });
      return false;
    }
  }, [adoptSession, goPhase]);

  /**
   * Settings → Import backup: pick a file, then hand it to the shell's
   * ImportSheet as the App-held draft. §83's rule applies in full — the
   * picker backgrounds the app (mask ⇒ every screen unmounts), so the
   * picked bytes live HERE and the flow owns the return transition; a
   * cancelled pick just comes home; a failed pick/read becomes the draft's
   * own error card; nothing on disk changes until the owner answers
   * Replace/Merge (the sheet's dispatch).
   */
  const handleSettingsImport = useCallback(() => {
    if (settingsImportBusyRef.current || bootstrapBusyRef.current) {
      return;
    }
    settingsImportBusyRef.current = true;
    setSettingsImportBusy(true);
    void (async () => {
      try {
        const picked = await pickAndReadBackup();
        if (!(await reopenAfterPicker())) {
          return; // a terminal screen owns the app now (the finally cleans up)
        }
        if (picked.kind === "ok") {
          setImportDraft({ fileName: picked.name, text: picked.text, pickError: null, appliedSummary: null });
        } else if (picked.kind === "failed") {
          setImportDraft({ fileName: "", text: "", pickError: picked.error, appliedSummary: null });
        }
        // cancelled: home again, no draft — nothing to show
      } finally {
        settingsImportBusyRef.current = false;
        setSettingsImportBusy(false);
      }
    })();
  }, [reopenAfterPicker]);

  /** §113: an applied import's summary lands in the draft itself — the
   *  sheet's Done stage then survives a background-cycle remount (a fresh
   *  modal would otherwise resurrect the choice buttons over an import
   *  that already applied; re-applying is idempotent, but confusing). */
  const handleImportApplied = useCallback((summary: ImportSummary) => {
    setImportDraft((d) => (d === null ? d : { ...d, appliedSummary: summary }));
  }, []);

  /* ── W5 A6: the multi-file .md/.txt import (§127 — Settings → Data tools
   *   → "Import Markdown / TXT") ─────────────────────────────────────────── */

  /**
   * Opens the SAF multi-pick — the row's one tap. §83's rule in full: the
   * picker backgrounds the app (the session drops, the shell unmounts), so
   * this flow owns the return (the ACTIVE vault reopens — reopenAfterPicker)
   * and the draft settles HERE: the picked files + the preview's counts and
   * conflicts (G3: the real text crosses only through the import verbs —
   * the draft carries names, conflicts and counts, never values). A
   * cancelled pick is NOT an error — home again, draft unchanged (the empty
   * sheet stays for another pick or a close). A failed pick/read lands as
   * the draft's pickError. The sheet is ALREADY open when this runs (the
   * row opens it; the sheet's own onPick calls here), so the draft writes
   * into a live modal — App re-renders it through the cycle (the sheet is
   * conditionally mounted per draft, the EditorSheet pattern).
   */
  const handleFilesImportPick = useCallback(async (): Promise<void> => {
    if (filesImportBusyRef.current || bootstrapBusyRef.current) {
      return;
    }
    filesImportBusyRef.current = true;
    try {
      const picked = await pickImportFiles();
      if (picked.kind === "cancelled") {
        return; // home again — no draft change, no toast
      }
      if (!(await reopenAfterPicker())) {
        return; // a terminal screen owns the app now
      }
      if (picked.kind === "failed") {
        setFilesImportDraft((d) =>
          d === null ? d : { ...d, pickError: picked.error, files: [], parsedCount: 0, conflicts: [] },
        );
        return;
      }
      const wire = toWireFiles(picked.files);
      try {
        const r = sessionRef.current?.dispatch("importFilesPreview", { files: wire }) ?? null;
        const preview = parseFilesPreview(r ?? {});
        if (preview.parsedCount === 0) {
          setFilesImportDraft((d) =>
            d === null
              ? d
              : {
                  ...d,
                  files: picked.files,
                  pickError: null,
                  parsedCount: 0,
                  conflicts: [],
                },
          );
          return;
        }
        setFilesImportDraft((d) =>
          d === null
            ? d
            : {
                ...d,
                files: picked.files,
                pickError: null,
                parsedCount: preview.parsedCount,
                conflicts: preview.conflicts,
                globalChoice: "reuse",
                choices: {},
              },
        );
      } catch {
        // The dispatch itself refused to run — the preview never fails in
        // the core; treat it as the pick's own read failure (the house
        // one-sentence recovery voice).
        setFilesImportDraft((d) =>
          d === null
            ? d
            : {
                ...d,
                pickError: appStringsFor(locale).importFlow.readFailed,
                files: [],
                parsedCount: 0,
                conflicts: [],
              },
        );
      }
    } finally {
      filesImportBusyRef.current = false;
    }
  }, [locale, reopenAfterPicker]);

  /** The row's one tap: open the sheet at its empty state, then let the
   *  sheet's pick button drive (the frozen design: the explainer + the pick
   *  button render INSIDE the sheet). */
  const handleFilesImportStart = useCallback(() => {
    setFilesImportDraft(emptyFilesImportDraft());
  }, []);

  /** The applied import: close, toast the summary (the desktop's imported
   *  sentence — added/updated/skipped), re-read the model — the App
   *  re-render re-seats getModel, every tab follows (the §86 idiom). */
  const handleFilesImportApplied = useCallback(
    (summary: ImportSummary) => {
      setFilesImportDraft(null);
      showFilesToast(appStringsFor(locale).dataTools.imported(summary.added, summary.updated, summary.skipped), {
        check: true,
      });
    },
    [locale, showFilesToast],
  );

  const filesImportApi = useMemo<FilesImportApi>(
    () => ({ start: handleFilesImportStart }),
    [handleFilesImportStart],
  );

  /* ── M1: the folder import (the desktop S3 wiring's mobile twin — the
   *   folder's action-card row, "Import files…") ─────────────────────────── */

  /**
   * The guarded pick — handleFilesImportPick's folder-shaped twin. §83's
   * rule in full: the picker backgrounds the app (the session drops, the
   * shell unmounts), so this flow owns the return (reopenAfterPicker) and
   * the draft settles HERE, folder intact (the draft is App's; it never
   * loses its folder — every settle spreads `...d`). A cancelled pick is
   * NOT an error — home again, no draft change, no toast. A failed
   * pick/read lands as the draft's pickError. The preview rides the LIVE
   * draft's folder id; a null preview (the envelope carried an error — e.g.
   * an unknown folder) settles pickError with the house one-sentence
   * recovery voice, never a fabricated review. G3 (the envelope law): the
   * real file text crosses the service boundary only through
   * importFolderPreview/importFolderApply — the draft carries names and
   * the review's rows.
   */
  const handleFolderImportPick = useCallback(async (): Promise<void> => {
    if (folderImportBusyRef.current || bootstrapBusyRef.current) {
      return;
    }
    const folder = folderImportDraft?.folder;
    if (folder === undefined) {
      return; // no flow in flight (the sheet calls this only while open)
    }
    folderImportBusyRef.current = true;
    try {
      const picked = await pickImportFiles();
      if (picked.kind === "cancelled") {
        return; // home again — no draft change, no toast
      }
      if (!(await reopenAfterPicker())) {
        return; // a terminal screen owns the app now
      }
      if (picked.kind === "failed") {
        setFolderImportDraft((d) =>
          d === null ? d : { ...d, pickError: picked.error, files: [], preview: null },
        );
        return;
      }
      const wire = toFolderImportFiles(picked.files);
      try {
        const r =
          sessionRef.current?.dispatch("importFolderPreview", {
            folderId: folder.id,
            files: wire,
          }) ?? null;
        const preview = parseFolderImportPreview(r ?? {});
        if (preview === null) {
          // The envelope carried an error (e.g. an unknown folder) — the
          // house one-sentence recovery voice, never a fabricated review.
          setFolderImportDraft((d) =>
            d === null
              ? d
              : {
                  ...d,
                  pickError: appStringsFor(locale).importFlow.readFailed,
                  files: [],
                  preview: null,
                },
          );
          return;
        }
        setFolderImportDraft((d) =>
          d === null
            ? d
            : {
                ...d,
                files: picked.files,
                pickError: null,
                preview,
                applyAll: false,
                globalChoice: "skip",
                choices: {},
              },
        );
      } catch {
        // The dispatch itself refused to run — treat it as the pick's own
        // read failure (the house one-sentence recovery voice).
        setFolderImportDraft((d) =>
          d === null
            ? d
            : {
                ...d,
                pickError: appStringsFor(locale).importFlow.readFailed,
                files: [],
                preview: null,
              },
        );
      }
    } finally {
      folderImportBusyRef.current = false;
    }
  }, [folderImportDraft, locale, reopenAfterPicker]);

  /** The folder card's row: open the sheet at its empty state for that
   *  folder, then let the sheet's pick button drive (the FilesImportSheet
   *  idiom — the explainer + the pick button render INSIDE the sheet). */
  const handleFolderImportStart = useCallback((folder: { id: string; name: string }) => {
    setFolderImportDraft(emptyFolderImportDraft(folder));
  }, []);

  /** The applied import: close, toast the summary (added/replaced/skipped —
   *  the desktop's own sentence, the check glyph riding the copy
   *  confirmation voice), re-read the model — the App re-render re-seats
   *  getModel, every tab follows (the §86 idiom). */
  const handleFolderImportApplied = useCallback(
    (summary: FolderImportSummaryUI) => {
      setFolderImportDraft(null);
      showFilesToast(
        appStringsFor(locale).folderImport.importedToast(
          summary.added,
          summary.replaced,
          summary.skipped,
        ),
        { check: true },
      );
    },
    [locale, showFilesToast],
  );

  const folderImportApi = useMemo<FolderImportApi>(
    () => ({ start: handleFolderImportStart }),
    [handleFolderImportStart],
  );

  /* ── §124: the vault switcher's verbs (the multi-vault round) ────────── */

  /** The registry's name for an id (the switched notice's sentence). */
  const vaultNameFor = useCallback((id: string): string => {
    const active = activeVaultRef.current;
    if (active?.id === id) {
      return active.name;
    }
    return listVaults().find((e) => e.id === id)?.name ?? id;
  }, []);

  /**
   * Switch vaults — the switcher's one tap (§5/§124). The session drops
   * (D18: the key zeroes, the mask owns the in-between), the chosen vault
   * boots through the SAME open path as a cold start (§82's empty-vault
   * landing included — an empty vault is pre-setup; the landing's create
   * re-keys THAT vault in place), and the switched notice rides the §85
   * banner. The other vaults' keys and data are never touched (sealed
   * worlds).
   */
  const handleVaultSwitch = useCallback(
    (id: string) => {
      if (bootstrapBusyRef.current || id === activeVaultRef.current?.id) {
        return;
      }
      bootstrapBusyRef.current = true;
      setBootstrapBusy(true);
      dropSession();
      goPhase({ kind: "boot" }); // the mask while the vault opens
      const name = vaultNameFor(id);
      void (async () => {
        try {
          await openAndAdopt(id, appStringsFor(locale).vaults.switched(name));
        } finally {
          bootstrapBusyRef.current = false;
          setBootstrapBusy(false);
        }
      })();
    },
    [dropSession, goPhase, locale, openAndAdopt],
  );

  /**
   * The switcher's "New vault…" (§124): a NEW registry entry + folder +
   * fresh per-vault key + the starter vault, switched to in one action —
   * `explicitSetupRef` answers §82 in this process (a just-created vault
   * is empty by construction; never bounce its creator to the landing).
   * The created notice rides the §85 banner.
   */
  const handleVaultCreate = useCallback(
    (name: string) => {
      if (bootstrapBusyRef.current) {
        return;
      }
      bootstrapBusyRef.current = true;
      setBootstrapBusy(true);
      dropSession(); // a create IS a switch — the old session's key zeroes
      goPhase({ kind: "boot" }); // the mask while the vault is created
      void (async () => {
        try {
          const outcome = await createAdditionalVault(name.trim());
          if (outcome.ok) {
            explicitSetupRef.current = true; // §82: answered in this process
            refreshVaultState(outcome.session.vaultId);
            adoptSession(outcome.session, appStringsFor(locale).vaults.created(outcome.session.vaultName));
            return;
          }
          goPhase({ kind: "loadfailed" });
        } catch {
          goPhase({ kind: "loadfailed" });
        } finally {
          bootstrapBusyRef.current = false;
          setBootstrapBusy(false);
        }
      })();
    },
    [adoptSession, goPhase, locale, refreshVaultState],
  );

  /**
   * Rename — registry-only, instant (Q2=A: no file moves, the vault file
   * format untouched). A rename of the ACTIVE vault refreshes the header
   * chip + the Settings row; the renamed notice rides the §85 banner. The
   * verb's refusals return to the sheet's inline line.
   */
  const handleVaultRename = useCallback(
    (id: string, name: string): VerbOutcome => {
      const outcome = renameVaultEntry(id, name);
      if (outcome.ok) {
        setVaultEntries(listVaults());
        const active = activeVaultRef.current;
        if (active !== null && active.id === id) {
          const next = { id, name: name.trim() };
          setActiveVault(next);
          activeVaultRef.current = next;
        }
        setImportNotice(appStringsFor(locale).vaults.renamed);
      }
      return outcome;
    },
    [locale],
  );

  /**
   * Remove from list (the Obsidian wording: the folder and files stay on
   * this device — nothing is deleted). The active and the last vault are
   * refused by the registry verb (the sheet shows the sentence); a
   * successful remove refreshes the switcher's list, the removed notice
   * rides the §85 banner.
   */
  const handleVaultRemove = useCallback(
    (id: string): VerbOutcome => {
      const outcome = removeVaultEntry(id, activeVaultRef.current?.id ?? null);
      if (outcome.ok) {
        setVaultEntries(listVaults());
        setImportNotice(appStringsFor(locale).vaults.removed);
      }
      return outcome;
    },
    [locale],
  );

  /**
   * §139 A7 — the real Delete vault: the registry entry AND the vault's
   * whole folder go (unrecoverable — the delete confirm names exactly
   * that). The active and the last vault are refused by the registry verb
   * (the sentence renders inside the confirm dialog); a successful
   * delete refreshes the switcher's list, the deleted notice rides the
   * §85 banner.
   */
  const handleVaultDelete = useCallback(
    (id: string): VerbOutcome => {
      const outcome = deleteVaultEntry(id, activeVaultRef.current?.id ?? null);
      if (outcome.ok) {
        setVaultEntries(listVaults());
        setImportNotice(appStringsFor(locale).vaults.deleted);
      }
      return outcome;
    },
    [locale],
  );

  /** §174 (the v0.46.0 device report's performance round): the model
   *  getter is IDENTITY-STABLE across unrelated App renders. The first
   *  draft passed an inline `() => session.libraryView()` — a NEW closure
   *  every App re-render (theme, locale, an import notice, the boot phases),
   *  and BOTH the tab shell and the Library re-read the whole model on
   *  every getModel identity change (`useEffect([getModel])` in each):
   *  two full model rebuilds (rows + four indexes) per unrelated state
   *  change, on the JS thread. The useCallback keys on the SESSION — the
   *  one thing that actually changes the model's source. */
  const getModel = useCallback(() => {
    /* Unreachable in practice — the tab shell renders only under a live
     * session (the render's own guard); the guard keeps the type honest
     * without a lie (a dummy model) or a non-null assertion. */
    if (session === null) {
      throw new Error("getModel: no session");
    }
    return session.libraryView();
  }, [session]);

  /* §176 P0-4: the locale context's value memoized — an App re-render (a
   * vault switch, an import notice, the files toast) must not mint a fresh
   * value object and re-render every useLocale() consumer with it. (The
   * strings table needs no such care: appStringsFor returns the module
   * constants, so the StringsContext value is already identity-stable.) */
  const localeValue = useMemo(
    () => ({
      locale,
      setLocale: handleLocaleChange,
      rtl: locale === "fa",
      bootLocale: startLocaleRef.current,
      faNumerals,
      setFaNumerals: handleFaNumeralsChange,
    }),
    [locale, handleLocaleChange, faNumerals, handleFaNumeralsChange],
  );

  /* ── render ───────────────────────────────────────────────────────────── */

  /* §86/§87: the carrier wrapper holds the `dark` class — kept for the
   *  web pipeline and the §87 structural guard (a carrier is the LAYOUT
   *  ROOT of its host and must fill it: flex-1, always). §88 moved the
   *  NATIVE dark resolution to the Appearance override above; the class is
   *  belt-and-braces, not the mechanism. */
  /* §137 M2: the root render follows the pure rootRender decision — the
   *  identity rule lives there, tested in appState.test.ts: a masked
   *  phase with a LIVE session answers "shell-masked" (the tree stays
   *  mounted, the mask overlays), never a swap to the standalone mask. */
  const root = rootRender(phase.kind, session !== null);
  return (
    /* §174 (the v0.46.0 device report's ask 3: the bottom bar "moves and
     * shifts, from the real edge of screen to its appropriate place,
     * sometimes"): the ONE safe-area provider mounts at the root with the
     * SYNCHRONOUS initial window metrics — the native module's own
     * constant, read from the activity at module load. The tab shell (and
     * every future insets consumer) therefore paints its first frame with
     * the TRUE insets instead of waiting on the native inset dispatch
     * that can land one or more frames late on the device — the source of
     * the visible edge→place jump. The provider still listens for live
     * changes (rotation, foldables) after mount. */
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <LocaleContext.Provider value={localeValue}>
      <StringsContext.Provider value={appStringsFor(locale)}>
        {/* The ui-scale round (SPEC §4): the scale's ONE provider, on the
         *  app root — a React context flows through an RN Modal's content
         *  (the same React tree), so every Modal-mounted seat resolves sc()
         *  from here; the belt-and-braces the theme's dark CLASS needed
         *  does not apply (that was a NativeWind class-carrier concern —
         *  sc()'s strings are complete), proven in the harness. */}
        <UiScaleContext.Provider value={uiScale}>
        {/* §180 ask 4: the module flag for every item surface (the detail
         * pages read it through useSharedModule — one device-wide truth). */}
        <SharedModuleProvider on={sharedModuleOn(sharedModulePref)}>
        <FilesImportContext.Provider value={filesImportApi}>
        {/* M1: the folder import's own seam — the folder card's "Import
         * files…" row (deep inside the tree) reaches App's flow through
         * the context, exactly the FilesImportContext pattern. */}
        <FolderImportContext.Provider value={folderImportApi}>
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <View className="flex-1 bg-canvas dark:bg-canvas-night">
            <StatusBar style={dark ? "light" : "dark"} />
            {/* §137 M2 — the identity rule (core/appStateModel.ts's
             *  rootRender): a masked phase with a LIVE session renders the
             *  shell with the mask painted OVER it — the tree never unmounts
             *  for the mask; only a masked phase with no session (the grace
             *  drop, boot) swaps to the standalone mask. */}
            {phase.kind === "welcome" ? (
              <WelcomeScreen
                busy={bootstrapBusy}
                error={bootstrapError}
                onCreate={handleCreateNew}
                onImportBackup={handleImportBackup}
              />
            ) : phase.kind === "keyloss" ? (
              <KeyLossScreen
                busy={bootstrapBusy}
                error={bootstrapError}
                onStartFresh={handleCreateNew}
                onImportBackup={handleImportBackup}
              />
            ) : phase.kind === "loadfailed" ? (
              <LoadFailedScreen onRetry={handleRetry} />
            ) : root === "mask" ? (
              /* rootRender's standalone mask: the boot phase, or a masked
               *  phase with NO live session (the grace drop's deliberate
               *  re-lock) — the pre-§137 behavior, exactly. */
              <MaskScreen />
            ) : session !== null ? (
              <>
              {/* §112: the tab shell (SPEC §3.1's bar — Library/Trash/Settings,
               *  X-04 confirmed; the §99 key affordance + the hoisted Quick
               *  sheet and editor live there). §137 M2: the shell renders for
               *  BOTH the ready phase and the masked-with-live-session one
               *  (rootRender's "shell" and "shell-masked") — the mask rides
               *  as an OVERLAY so the editor/draft/tab survive the quick
               *  switch in place (a remount would lose them); restoredUiState
               *  is the one-shot cold-boot restore's hand-off. */}
              <TabShell
                getModel={getModel}
                dispatch={session.dispatch}
                importNotice={importNotice}
                onDismissImportNotice={() => setImportNotice(null)}
                themePref={themePref}
                onThemeChange={handleThemeChange}
                uiScale={uiScale}
                onUiScaleChange={handleUiScaleChange}
                onExport={() =>
                  session !== null
                    ? exportAndShareBackup(session)
                    : Promise.resolve({ ok: false, error: "build" })
                }
                importDraft={importDraft}
                onImportStart={handleSettingsImport}
                onImportDismiss={() => setImportDraft(null)}
                onImportApplied={handleImportApplied}
                importBusy={settingsImportBusy}
                vaultEntries={vaultEntries}
                activeVaultId={activeVault?.id ?? ""}
                activeVaultName={activeVault?.name ?? ""}
                onVaultSwitch={handleVaultSwitch}
                onVaultCreate={handleVaultCreate}
                onVaultRename={handleVaultRename}
                onVaultRemove={handleVaultRemove}
                onVaultDelete={handleVaultDelete}
                onToggleSearchRedact={(next) => session.setSearchRedact(next)}
                sharedModule={sharedModuleOn(sharedModulePref)}
                onSharedModuleChange={handleSharedModuleChange}
                restored={restoredUiState}
                dark={dark}
              />
              {root === "shell-masked" ? (
                /* §137 M2: the mask OVER the mounted tree — the quick switch
                 *  keeps every editor state alive underneath it. */
                <MaskOverlay />
              ) : null}
              </>
            ) : (
              // "ready" without a session can only be a raced re-lock — mask.
              <MaskScreen />
            )}
          </View>
        </View>
        {/* W5 A6 (§127): the multi-file import — the App-held draft rendered
         *  as an App-level modal (conditionally mounted per draft, the
         *  EditorSheet pattern) so it overlays whatever tab is active and
         *  survives the picker's background cycle (the §113 backup idiom).
         *  The dispatch reaches the LIVE session (the flow reopens it). */}
        {filesImportDraft !== null ? (
          <FilesImportSheet
            draft={filesImportDraft}
            dispatch={(action, payload) => {
              const s = sessionRef.current;
              if (s === null) {
                return { ok: false, error: "no session" };
              }
              return s.dispatch(action, payload);
            }}
            dark={dark}
            onPick={handleFilesImportPick}
            onDraftChange={setFilesImportDraft}
            onApplied={handleFilesImportApplied}
            onClose={() => setFilesImportDraft(null)}
          />
        ) : null}
        {/* M1: the folder import review sheet — the FilesImportSheet's own
         *  mount pattern (conditional per draft, the EditorSheet pattern;
         *  the dispatch reaches the LIVE session — the flow reopens it).
         *  readOnly rides the live model's own flag (LibraryModel.readOnly
         *  — the store's read-only truth LibraryHome passes the tree); the
         *  mid-pick sessionless window answers false, and no Import button
         *  renders then anyway (the draft holds no preview mid-pick). */}
        {folderImportDraft !== null ? (
          <FolderImportSheet
            draft={folderImportDraft}
            dispatch={(action, payload) => {
              const s = sessionRef.current;
              if (s === null) {
                return { ok: false, error: "no session" };
              }
              return s.dispatch(action, payload);
            }}
            dark={dark}
            readOnly={session !== null ? getModel().readOnly : false}
            onPick={handleFolderImportPick}
            onDraftChange={setFolderImportDraft}
            onApplied={handleFolderImportApplied}
            onClose={() => setFolderImportDraft(null)}
          />
        ) : null}
        {/* W5 A6: the applied import's summary toast — App-level (it
         *  outlives the sheet's unmount; the check mark rides the copy
         *  confirmation voice). */}
        <Toast toast={filesToast} onDismiss={dismissFilesToast} />
        </FolderImportContext.Provider>
        </FilesImportContext.Provider>
        </SharedModuleProvider>
        </UiScaleContext.Provider>
      </StringsContext.Provider>
    </LocaleContext.Provider>
    </SafeAreaProvider>
  );
}