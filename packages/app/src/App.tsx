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

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, I18nManager, View, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import type { Locale } from "@clavis/strings";
import {
  createNewVault,
  importFromBackup,
  openVault,
  type VaultSession,
} from "./core/session";
import { exportAndShareBackup } from "./core/backupExport";
import { pickAndReadBackup, type ImportDraft, type ImportSummary } from "./core/backupImport";
import { envelopeFileExists } from "./core/persistPort";
import { loadLocale, saveLocale, setMirrorLocale } from "./core/locale";
import { effectiveDark, loadThemePref, saveThemePref, type ThemePref } from "./core/theme";
import { KeyLossScreen } from "./ui/KeyLossScreen";
import { LoadFailedScreen } from "./ui/LoadFailedScreen";
import { MaskScreen } from "./ui/MaskScreen";
import { TabShell } from "./ui/TabShell";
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
  /** §86: the Appearance choice (theme.ts — System/Light/Dark, persisted
   *  app-locally; "system" is the pre-§86 behavior). Until the stored
   *  preference loads, "system" is the safe default. */
  const [themePref, setThemePref] = useState<ThemePref>("system");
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
   *  screen (anything but the boot mask). Under §80's no-lock posture this is
   *  the honest “lock screen visible” stand-in; Phase 8's lock moves the mark
   *  to the lock screen and reactivates §3.5's unlock→list budget (§100). */
  const bootVisibleMarkedRef = useRef(false);
  /** §82: this process already created/imported a vault — a background→
   *  return cycle re-opens an empty vault straight in (never re-asks the
   *  user who just answered). A cold start resets it with the process. */
  const explicitSetupRef = useRef(false);

  useEffect(() => {
    void loadThemePref().then(setThemePref);
    // §120: the persisted language loads beside the theme (per-device,
    // never the vault); "en" is the safe default until it lands. The
    // value this process STARTED with is kept for the restart notice —
    // a fresh boot with fa persisted is already laid out RTL (no notice).
    void loadLocale().then((loaded) => {
      startLocaleRef.current = loaded;
      setLocale(loaded);
    });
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

  const boot = useCallback(async () => {
    goPhase({ kind: "boot" });
    setBootstrapError(null);
    if (!envelopeFileExists()) {
      goPhase({ kind: "welcome" });
      return;
    }
    const outcome = await openVault(); // §80: straight in, no prompt
    if (outcome.ok) {
      // §82: an empty vault (no items, no groups) is pre-setup — the
      // landing shows instead of the dead library page, unless this
      // process already created/imported it (no re-asking mid-session).
      if (outcome.session.libraryView().firstRun && !explicitSetupRef.current) {
        outcome.session.dispose();
        goPhase({ kind: "welcome" });
        return;
      }
      adoptSession(outcome.session);
    } else if (outcome.kind === "keyloss") {
      goPhase({ kind: "keyloss" });
    } else if (outcome.kind === "loadfailed") {
      goPhase({ kind: "loadfailed" });
    }
  }, [adoptSession, goPhase]);

  useEffect(() => {
    void boot();
  }, [boot]);

  /* §100 (D53): the boot-visible mark — fires on the first commit of any
   *  content phase (welcome / ready / keyloss / loadfailed); boot and mask
   *  are placeholder screens, never the budget's end point. */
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

  /* ── drop the session on background (D18) ─────────────────────────────── */

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") {
        dropSession();
        goPhase({ kind: "mask" });
      } else if (next === "active") {
        // Only the mask → active transition re-runs boot (an overlay — the
        // document picker — must not disturb a session that was never
        // backgrounded away). §83: a bootstrap flow in flight owns the next
        // transition instead — re-booting here raced the in-flight import's
        // re-key window (wipe → new key → rewrite): the concurrent
        // openVault() read the pre-wipe key and hit the wiped envelope, and
        // a good import ended on the load-failed panel (the v0.5.0 device
        // report). §113: the Settings import's picker flow holds the same
        // ownership (its reopen is not a re-key, but the race would still
        // double-open the vault). The flow restores the app itself.
        if (
          phaseRef.current.kind === "mask" &&
          !bootstrapBusyRef.current &&
          !settingsImportBusyRef.current
        ) {
          void boot();
        }
      }
    });
    return () => subscription.remove();
  }, [boot, dropSession, goPhase]);

  /* ── handlers ─────────────────────────────────────────────────────────── */

  /** WELCOME "Create new Clavis" and KEY_LOSS "Start a new vault" — one flow. */
  const handleCreateNew = useCallback(() => {
    if (bootstrapBusyRef.current) {
      return;
    }
    bootstrapBusyRef.current = true;
    setBootstrapBusy(true);
    setBootstrapError(null);
    void (async () => {
      try {
        const outcome = await createNewVault();
        if (outcome.ok) {
          explicitSetupRef.current = true; // §82: answered in this process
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
  }, [adoptSession, goPhase]);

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
          const outcome = await importFromBackup(picked.text);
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
  }, [adoptSession, goPhase, locale]);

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
      const reopened = await openVault();
      if (reopened.ok) {
        adoptSession(reopened.session);
        return true;
      }
      goPhase(reopened.kind === "keyloss" ? { kind: "keyloss" } : { kind: "loadfailed" });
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

  /* ── render ───────────────────────────────────────────────────────────── */

  /* §86/§87: the carrier wrapper holds the `dark` class — kept for the
   *  web pipeline and the §87 structural guard (a carrier is the LAYOUT
   *  ROOT of its host and must fill it: flex-1, always). §88 moved the
   *  NATIVE dark resolution to the Appearance override above; the class is
   *  belt-and-braces, not the mechanism. */
  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale: handleLocaleChange,
        rtl: locale === "fa",
        bootLocale: startLocaleRef.current,
      }}
    >
      <StringsContext.Provider value={appStringsFor(locale)}>
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <View className="flex-1 bg-canvas dark:bg-canvas-night">
            <StatusBar style={dark ? "light" : "dark"} />
            {phase.kind === "boot" || phase.kind === "mask" ? (
              <MaskScreen />
            ) : phase.kind === "welcome" ? (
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
            ) : session !== null ? (
              /* §112: the tab shell (SPEC §3.1's bar — Library/Trash/Settings,
               *  X-04 confirmed; the §99 key affordance + the hoisted Quick
               *  sheet and editor live there). */
              <TabShell
                getModel={() => session.libraryView()}
                dispatch={session.dispatch}
                importNotice={importNotice}
                onDismissImportNotice={() => setImportNotice(null)}
                themePref={themePref}
                onThemeChange={handleThemeChange}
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
                dark={dark}
              />
            ) : (
              // "ready" without a session can only be a raced re-lock — mask.
              <MaskScreen />
            )}
          </View>
        </View>
      </StringsContext.Provider>
    </LocaleContext.Provider>
  );
}
