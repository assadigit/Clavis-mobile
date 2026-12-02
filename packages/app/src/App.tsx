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
import { AppState, View, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import {
  createNewVault,
  importFromBackup,
  openVault,
  type LibraryModel,
  type VaultSession,
} from "./core/session";
import { exportAndShareBackup } from "./core/backupExport";
import { pickAndReadBackup } from "./core/backupImport";
import { envelopeFileExists } from "./core/persistPort";
import { effectiveDark, loadThemePref, saveThemePref, type ThemePref } from "./core/theme";
import { KeyLossScreen } from "./ui/KeyLossScreen";
import { LibraryHome } from "./ui/LibraryHome";
import { LoadFailedScreen } from "./ui/LoadFailedScreen";
import { MaskScreen } from "./ui/MaskScreen";
import { SettingsScreen } from "./ui/SettingsScreen";
import { WelcomeScreen } from "./ui/WelcomeScreen";
import { library } from "./strings";
import { perfMark } from "./core/perf";

/* §100 (D53, SPEC §11.2): the app-entry mark fires at App-module evaluation —
 * the earliest stable JS point (index.ts's stylesheet + crypto-polyfill side
 * effects run just before it; the native prefix is am-start -W's half). A
 * no-op in un-instrumented builds; first-wins per process (cold-start
 * protocol — see core/perf.ts). */
perfMark("app-entry");

type Phase =
  | { readonly kind: "boot" } // deciding / silently opening (renders the mask)
  | { readonly kind: "welcome" }
  | { readonly kind: "ready" }
  | { readonly kind: "keyloss" }
  | { readonly kind: "loadfailed" }
  | { readonly kind: "mask" };

/* §86: Settings' seam for the (impossible-in-practice) null-session render
 * — settingsVisible only turns true from the Library (a live session), but
 * the props must stay total; the type-honest fallbacks keep them so. */
function emptyModel(): LibraryModel {
  return {
    rows: [],
    rowById: new Map(),
    entries: [],
    searchIndex: [],
    categories: [],
    subtreeByCategory: new Map(),
    uncategorizedCount: 0,
    totalLive: 0,
    trashCount: 0,
    firstRun: true,
    readOnly: false,
    readOnlyReason: null,
    recoveredNotice: null,
    showLast4: true,
  };
}

function noopDispatch(): Record<string, unknown> {
  return { ok: false, error: "No vault." };
}

export default function App() {
  const [phase, setPhase] = useState<Phase>({ kind: "boot" });
  const [session, setSession] = useState<VaultSession | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  /** §85: "Imported N entries." — shown once on the Library after a
   *  completed import (the v0.7.0 report could not tell it worked). */
  const [importNotice, setImportNotice] = useState<string | null>(null);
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
  /* §100 (D53): boot-visible fires ONCE — the first commit of a CONTENT
   * screen (anything but the boot mask). Under §80's no-lock posture this is
   * the honest “lock screen visible” stand-in; Phase 8's lock moves the mark
   * to the lock screen and reactivates §3.5's unlock→list budget (§100). */
  const bootVisibleMarkedRef = useRef(false);
  /** §82: this process already created/imported a vault — a background→
   *  return cycle re-opens an empty vault straight in (never re-asks the
   *  user who just answered). A cold start resets it with the process. */
  const explicitSetupRef = useRef(false);

  useEffect(() => {
    void loadThemePref().then(setThemePref);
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
      setSettingsVisible(false);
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

  /* ── drop the session on background (D18) ─────────────────────────────── */

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") {
        dropSession();
        setSettingsVisible(false);
        goPhase({ kind: "mask" });
      } else if (next === "active") {
        // Only the mask → active transition re-runs boot (an overlay — the
        // document picker — must not disturb a session that was never
        // backgrounded away). §83: a bootstrap flow in flight owns the next
        // transition instead — re-booting here raced the in-flight import's
        // re-key window (wipe → new key → rewrite): the concurrent
        // openVault() read the pre-wipe key and hit the wiped envelope, and
        // a good import ended on the load-failed panel (the v0.5.0 device
        // report). The flow restores the asking screen itself (below).
        if (phaseRef.current.kind === "mask" && !bootstrapBusyRef.current) {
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
            adoptSession(
              outcome.session,
              outcome.importedCount !== null
                ? library.imported(outcome.importedCount)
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
  }, [adoptSession, goPhase]);

  /** LOAD_FAILED → Try again: the honest retry re-runs the whole boot. */
  const handleRetry = useCallback(() => {
    void boot();
  }, [boot]);

  /* ── render ───────────────────────────────────────────────────────────── */

  /* §86/§87: the carrier wrapper holds the `dark` class — kept for the
   *  web pipeline and the §87 structural guard (a carrier is the LAYOUT
   *  ROOT of its host and must fill it: flex-1, always). §88 moved the
   *  NATIVE dark resolution to the Appearance override above; the class is
   *  belt-and-braces, not the mechanism. */
  return (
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
        ) : settingsVisible ? (
          <SettingsScreen
            onClose={() => setSettingsVisible(false)}
            getModel={() => (session !== null ? session.libraryView() : emptyModel())}
            dispatch={session !== null ? session.dispatch : noopDispatch}
            themePref={themePref}
            onThemeChange={handleThemeChange}
            onExport={() =>
              session !== null
                ? exportAndShareBackup(session)
                : Promise.resolve({ ok: false, error: "build" })
            }
            dark={dark}
          />
        ) : session !== null ? (
          <LibraryHome
            getModel={() => session.libraryView()}
            dispatch={session.dispatch}
            onOpenSettings={() => setSettingsVisible(true)}
            importNotice={importNotice}
            onDismissImportNotice={() => setImportNotice(null)}
            dark={dark}
          />
        ) : (
          // "ready" without a session can only be a raced re-lock — mask.
          <MaskScreen />
        )}
      </View>
    </View>
  );
}
