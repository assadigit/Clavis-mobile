/**
 * The app state machine (kick-off item 4: the lock-screen vertical slice).
 *
 *   LOCKED ──unlock──▶ READY (LibraryHome)
 *     │  ╲──key loss──▶ KEY_LOSS ──start fresh──▶ READY
 *     │  ╲──load fail─▶ LOAD_FAILED ──retry──▶ LOCKED
 *     └── any state, AppState → background ──▶ MASK (D18) ──active──▶ LOCKED
 *
 * - Every cold start opens LOCKED (D17); first-run vs unlock is decided
 *   inside the session wiring by the envelope file's existence (the lock
 *   screen renders identically for both).
 * - Backgrounding disposes the session — zeroing the in-memory key and
 *   dropping the store — before the mask renders (D18: lock clears every
 *   in-memory secret).
 * - Returning to active lands on LOCKED with no grace; unlock always needs
 *   a fresh auth event (D20).
 *
 * Dark mode follows the OS (userInterfaceStyle "automatic" + NativeWind
 * `dark:` variants); the status bar follows the theme; safe areas are
 * respected on every screen.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { restartAfterKeyLoss, unlockVault, type VaultSession } from "./core/session";
import { KeyLossScreen } from "./ui/KeyLossScreen";
import { LibraryHome } from "./ui/LibraryHome";
import { LoadFailedScreen } from "./ui/LoadFailedScreen";
import { LockScreen } from "./ui/LockScreen";
import { MaskScreen } from "./ui/MaskScreen";

type Phase =
  | { readonly kind: "locked" }
  | { readonly kind: "ready" }
  | { readonly kind: "keyloss" }
  | { readonly kind: "loadfailed" }
  | { readonly kind: "mask" };

export default function App() {
  const [phase, setPhase] = useState<Phase>({ kind: "locked" });
  const [session, setSession] = useState<VaultSession | null>(null);
  const sessionRef = useRef<VaultSession | null>(null);

  const adoptSession = useCallback((next: VaultSession) => {
    sessionRef.current = next;
    setSession(next);
    setPhase({ kind: "ready" });
  }, []);

  /** D18: zero the key, drop the store — every in-memory secret goes. */
  const dropSession = useCallback(() => {
    sessionRef.current?.dispose();
    sessionRef.current = null;
    setSession(null);
  }, []);

  // Re-lock on background (D18): mask in the app switcher, LOCKED on return.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") {
        dropSession();
        setPhase({ kind: "mask" });
      } else if (next === "active") {
        // No grace: active again means locked again.
        setPhase((current) => (current.kind === "mask" ? { kind: "locked" } : current));
      }
    });
    return () => subscription.remove();
  }, [dropSession]);

  const handleUnlock = useCallback(async () => {
    const outcome = await unlockVault();
    if (outcome.ok) {
      adoptSession(outcome.session);
      return;
    }
    switch (outcome.kind) {
      case "auth":
        break; // prompt failed/cancelled — stay LOCKED, button re-enables
      case "keyloss":
        setPhase({ kind: "keyloss" });
        break;
      case "loadfailed":
        setPhase({ kind: "loadfailed" });
        break;
    }
  }, [adoptSession]);

  const handleStartFresh = useCallback(async () => {
    const outcome = await restartAfterKeyLoss();
    if (outcome.ok) {
      adoptSession(outcome.session);
      return;
    }
    if (outcome.kind !== "auth") {
      setPhase({ kind: "loadfailed" });
    }
    // auth-cancelled: stay on the key-loss screen (the vault is untouched).
  }, [adoptSession]);

  const handleRetry = useCallback(() => {
    // The retry re-runs the whole unlock flow, gate included (D20).
    setPhase({ kind: "locked" });
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      {phase.kind === "mask" ? (
        <MaskScreen />
      ) : phase.kind === "locked" ? (
        <LockScreen onUnlock={handleUnlock} />
      ) : phase.kind === "keyloss" ? (
        <KeyLossScreen onStartFresh={handleStartFresh} />
      ) : phase.kind === "loadfailed" ? (
        <LoadFailedScreen onRetry={handleRetry} />
      ) : session !== null ? (
        <LibraryHome view={session.libraryView()} />
      ) : (
        // "ready" without a session can only be a raced re-lock — mask.
        <MaskScreen />
      )}
    </>
  );
}
