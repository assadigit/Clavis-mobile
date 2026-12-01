/**
 * The app state machine (§79; the kick-off item-4 slice as amended by the
 * owner's v0.1.0 device report).
 *
 *   BOOT ──probe──┬─ no vault ────────────▶ WELCOME ──create──▶ READY
 *                 ├─ vault + lock OFF ───▶ READY (silent open, no prompt)
 *                 └─ vault + lock ON ────▶ LOCKED ──gate──▶ READY
 *   KEY_LOSS ──start fresh / import──▶ READY      (D21)
 *   LOAD_FAILED ──retry──▶ BOOT
 *   any state, AppState → background ──▶ MASK (D18: session dropped,
 *     key zeroed) ──active──▶ BOOT (lock on ⇒ LOCKED, off ⇒ silent reopen)
 *
 * - The app opens NORMALLY by default (§79): no PIN, no fingerprint — the
 *   lock is the Settings toggle, off unless the owner turns it on.
 * - First run is the Welcome landing: "Import from Backup" / "Create new
 *   Clavis" (the owner's exact shape) — nothing is auto-created.
 * - Backgrounding disposes the session (zeroing the in-memory key) before
 *   the mask renders in BOTH lock modes (D18); the prompt on return is
 *   what the toggle decides.
 * - Busy/error state lives HERE, not in the screens: the file picker and
 *   the MIUI-class fingerprint overlay background the app (mask ⇒ the
 *   screen unmounts) — screen-local state would silently drop the
 *   in-flight result of the very action the user started.
 * - Dark mode follows the OS (userInterfaceStyle "automatic" + NativeWind
 *   `dark:` variants); the status bar follows the theme; safe areas are
 *   respected on every screen.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { createNewVault, importFromBackup, openVault, type VaultSession } from "./core/session";
import { pickAndReadBackup } from "./core/backupImport";
import { envelopeFileExists } from "./core/persistPort";
import { type AppSettings, readSettings, writeSettings } from "./core/settings";
import { KeyLossScreen } from "./ui/KeyLossScreen";
import { LibraryHome } from "./ui/LibraryHome";
import { LoadFailedScreen } from "./ui/LoadFailedScreen";
import { LockScreen } from "./ui/LockScreen";
import { MaskScreen } from "./ui/MaskScreen";
import { SettingsScreen } from "./ui/SettingsScreen";
import { WelcomeScreen } from "./ui/WelcomeScreen";

type Phase =
  | { readonly kind: "boot" } // deciding / silently opening (renders the mask)
  | { readonly kind: "welcome" }
  | { readonly kind: "locked" }
  | { readonly kind: "ready" }
  | { readonly kind: "keyloss" }
  | { readonly kind: "loadfailed" }
  | { readonly kind: "mask" };

export default function App() {
  const [phase, setPhase] = useState<Phase>({ kind: "boot" });
  const [session, setSession] = useState<VaultSession | null>(null);
  const [settings, setSettings] = useState<AppSettings>({ biometricLock: false });
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const sessionRef = useRef<VaultSession | null>(null);
  const phaseRef = useRef<Phase>({ kind: "boot" });
  const settingsRef = useRef<AppSettings>({ biometricLock: false });
  const unlockBusyRef = useRef(false);
  const bootstrapBusyRef = useRef(false);

  /** The single phase setter — keeps the ref mirror honest for listeners. */
  const goPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const adoptSession = useCallback(
    (next: VaultSession) => {
      sessionRef.current = next;
      setSession(next);
      setSettingsVisible(false);
      setBootstrapError(null);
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

  /* ── boot: the §79 decision tree (cold start, retry, mask→active) ────── */

  const boot = useCallback(async () => {
    goPhase({ kind: "boot" });
    setBootstrapError(null);
    const current = readSettings();
    settingsRef.current = current;
    setSettings(current);
    if (!envelopeFileExists()) {
      goPhase({ kind: "welcome" });
      return;
    }
    if (current.biometricLock) {
      goPhase({ kind: "locked" });
      return;
    }
    const outcome = await openVault({ gate: false }); // §79: straight in
    if (outcome.ok) {
      adoptSession(outcome.session);
    } else if (outcome.kind === "keyloss") {
      goPhase({ kind: "keyloss" });
    } else if (outcome.kind === "loadfailed") {
      goPhase({ kind: "loadfailed" });
    }
    // "auth" is impossible with gate: false.
  }, [adoptSession, goPhase]);

  useEffect(() => {
    void boot();
  }, [boot]);

  /* ── re-lock on background (D18, both lock modes) ─────────────────────── */

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") {
        dropSession();
        setSettingsVisible(false);
        goPhase({ kind: "mask" });
      } else if (next === "active") {
        // Only the mask → active transition re-runs boot (an overlay — the
        // document picker, the biometric prompt — must not disturb a
        // session that was never backgrounded away).
        if (phaseRef.current.kind === "mask") {
          void boot();
        }
      }
    });
    return () => subscription.remove();
  }, [boot, dropSession, goPhase]);

  /* ── handlers ─────────────────────────────────────────────────────────── */

  /** LOCKED → Unlock: the single opt-in gate, then the open. */
  const handleUnlock = useCallback(() => {
    if (unlockBusyRef.current) {
      return; // one prompt at a time
    }
    unlockBusyRef.current = true;
    setUnlockBusy(true);
    void (async () => {
      try {
        const outcome = await openVault({ gate: true });
        if (outcome.ok) {
          adoptSession(outcome.session);
          return;
        }
        switch (outcome.kind) {
          case "auth":
            break; // prompt failed/cancelled — stay LOCKED, the button re-enables
          case "keyloss":
            goPhase({ kind: "keyloss" });
            break;
          case "loadfailed":
            goPhase({ kind: "loadfailed" });
            break;
        }
      } finally {
        unlockBusyRef.current = false;
        setUnlockBusy(false);
      }
    })();
  }, [adoptSession, goPhase]);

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
          adoptSession(outcome.session);
          return;
        }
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
   */
  const handleImportBackup = useCallback(() => {
    if (bootstrapBusyRef.current) {
      return;
    }
    bootstrapBusyRef.current = true;
    setBootstrapBusy(true);
    setBootstrapError(null);
    void (async () => {
      try {
        const picked = await pickAndReadBackup();
        if (picked.kind === "cancelled") {
          return;
        }
        if (picked.kind === "failed") {
          setBootstrapError(picked.error);
          return;
        }
        const outcome = await importFromBackup(picked.text);
        if (outcome.ok) {
          adoptSession(outcome.session);
          return;
        }
        if (outcome.kind === "import") {
          setBootstrapError(outcome.error);
          return;
        }
        goPhase({ kind: "loadfailed" });
      } finally {
        bootstrapBusyRef.current = false;
        setBootstrapBusy(false);
      }
    })();
  }, [adoptSession, goPhase]);

  /** LOAD_FAILED → Try again: the honest retry re-runs the whole boot. */
  const handleRetry = useCallback(() => {
    void boot();
  }, [boot]);

  /** Settings → the lock toggle (§79): state + ref + the settings file. */
  const handleToggleBiometricLock = useCallback(
    (on: boolean) => {
      const next = { biometricLock: on };
      settingsRef.current = next;
      setSettings(next);
      try {
        writeSettings(next);
      } catch {
        // Best-effort persist: the in-memory value governs this session; a
        // failed write re-reads the old value on the next cold start.
      }
      if (!on && phaseRef.current.kind === "locked") {
        // The lock screen's own escape (§74 unavailable state): disabling
        // from there opens the vault the user came for.
        void boot();
      }
    },
    [boot],
  );

  /* ── render ───────────────────────────────────────────────────────────── */

  return (
    <>
      <StatusBar style="auto" />
      {phase.kind === "boot" || phase.kind === "mask" ? (
        <MaskScreen />
      ) : phase.kind === "welcome" ? (
        <WelcomeScreen
          busy={bootstrapBusy}
          error={bootstrapError}
          onCreate={handleCreateNew}
          onImportBackup={handleImportBackup}
        />
      ) : phase.kind === "locked" ? (
        <LockScreen
          busy={unlockBusy}
          onUnlock={handleUnlock}
          onDisableLock={() => handleToggleBiometricLock(false)}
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
          biometricLock={settings.biometricLock}
          onToggleBiometricLock={handleToggleBiometricLock}
          onClose={() => setSettingsVisible(false)}
        />
      ) : session !== null ? (
        <LibraryHome view={session.libraryView()} onOpenSettings={() => setSettingsVisible(true)} />
      ) : (
        // "ready" without a session can only be a raced re-lock — mask.
        <MaskScreen />
      )}
    </>
  );
}
