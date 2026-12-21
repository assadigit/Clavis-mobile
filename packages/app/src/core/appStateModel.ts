/**
 * The §137 keep-my-edit state machine (M2 — the owner's 2026-12-21 ask 17:
 * "A user tried to jump from Clavis app to their note app, but then that
 * edit page of Clavis disappeared so user had to start from scratch").
 *
 * The app-switch behavior's decision core, PURE and unit-tested (the D36
 * discipline — no React Native imports): App.tsx's AppState listener reads
 * its live state, calls `appSwitchDecision`, and applies the returned
 * decisions; the ROOT RENDER follows `rootRender`. The two rules this
 * module owns:
 *
 * 1. MASK WITHOUT DROPPING (the quick switch): on background the session
 *    and the whole UI tree SURVIVE under the mask — the editor target, the
 *    open sheet, the draft, the tab all stay mounted; on the return
 *    (within grace) the mask simply lifts. The tree is NEVER remounted by
 *    the mask cycle — `rootRender("mask", alive)` answers "shell-masked",
 *    and a regression that swaps the shell out for the mask fails the
 *    suite's identity pin (a remount is a failure, not a pass).
 *
 * 2. THE GRACE BOUND (D18 kept as a bound, not removed): after
 *    BACKGROUND_GRACE (5 minutes) in background the existing
 *    dropSession() + mask fires — returning after a drop is today's
 *    re-boot path. The quick switch is seamless; the exposure is finite.
 *    The drop is a deliberate re-lock: the persisted snapshot is cleared
 *    with it (DECISIONS §137).
 */

/* ── the grace bound ──────────────────────────────────────────────────── */

/** §137 M2: the background grace period — 5 minutes (the named constant;
 *  a Settings surface for it is out of scope by the spec). */
export const BACKGROUND_GRACE_MS = 5 * 60 * 1000;

/* ── the listener's decision machine ──────────────────────────────────── */

/** What the listener knows when an AppState event lands. */
export interface AppListenerState {
  /** Is a vault session alive in memory? (dropped ⇒ false) */
  readonly sessionAlive: boolean;
  /** The current phase kind. */
  readonly phaseKind: "boot" | "mask" | "welcome" | "keyloss" | "loadfailed" | "ready";
}

/** The events the listener reacts to (AppState "background"/"active"; the
 *  grace timer's expiry arrives as its own event). */
export type AppListenerEvent =
  | { readonly type: "background" }
  | { readonly type: "active" }
  | { readonly type: "graceExpired" };

/** What the listener must do — one object, applied in order. */
export interface AppSwitchDecision {
  /** goPhase("mask") — the mask paints (as an overlay over a live tree,
   *  or the standalone screen when nothing is alive). */
  readonly mask: boolean;
  /** dropSession() — ONLY the grace expiry ever drops (the quick switch
   *  never does). */
  readonly dropSession: boolean;
  /** goPhase("ready") — the mask lifts: the tree that survived underneath
   *  is back, untouched. */
  readonly liftToReady: boolean;
  /** Today's re-boot path (App applies its §83 busy guards before boot). */
  readonly reboot: boolean;
  /** Capture the editor state to secure-store (the process-death net). */
  readonly captureSnapshot: boolean;
  /** Delete the persisted snapshot (it is stale: in-memory wins, or the
   *  drop consumed it). */
  readonly clearSnapshot: boolean;
  /** Arm the background grace timer. */
  readonly startGrace: boolean;
  /** Disarm the grace timer. */
  readonly cancelGrace: boolean;
}

const NO_OP: AppSwitchDecision = {
  mask: false,
  dropSession: false,
  liftToReady: false,
  reboot: false,
  captureSnapshot: false,
  clearSnapshot: false,
  startGrace: false,
  cancelGrace: false,
};

/**
 * The decision table. background ⇒ mask + capture + grace armed, NEVER a
 * drop. active ⇒ within grace (session alive, masked): the mask lifts and
 * the persisted copy clears (in-memory wins — the snapshot only serves
 * process death); beyond grace / raced re-lock (masked, no session):
 * today's guarded re-boot. graceExpired ⇒ the deliberate re-lock: drop +
 * mask stays + the snapshot clears (D18's bound owns the edit's end).
 */
export function appSwitchDecision(state: AppListenerState, event: AppListenerEvent): AppSwitchDecision {
  if (event.type === "background") {
    return {
      ...NO_OP,
      mask: true,
      captureSnapshot: true,
      startGrace: true,
    };
  }
  if (event.type === "graceExpired") {
    return {
      ...NO_OP,
      mask: true,
      dropSession: true,
      clearSnapshot: true,
    };
  }
  // active
  if (state.sessionAlive && state.phaseKind === "mask") {
    // The quick switch's whole point: the tree survived under the mask —
    // lift it; the persisted copy is stale the moment memory wins.
    return {
      ...NO_OP,
      liftToReady: true,
      clearSnapshot: true,
      cancelGrace: true,
    };
  }
  if (state.phaseKind === "mask") {
    // Masked with no session: the grace expired while away (the timer
    // dropped it), or a raced re-lock — today's re-boot path (App guards
    // it against in-flight bootstrap flows, §83).
    return {
      ...NO_OP,
      reboot: true,
      cancelGrace: true,
    };
  }
  // A stray active with nothing masked: disarm any stray timer, no-op.
  return { ...NO_OP, cancelGrace: true };
}

/* ── the root render decision (the identity rule) ─────────────────────── */

/** The root render's answer: which node owns the screen. */
export type RootRender =
  | "mask" // the standalone mask (boot, or masked with no session)
  | "welcome"
  | "keyloss"
  | "loadfailed"
  | "shell" // the tab shell, unmasked
  /** §137 M2: the shell STAYS MOUNTED with the mask painted OVER it. */
  | "shell-masked";

/**
 * The root render decision. THE IDENTITY RULE: a masked phase with a live
 * session answers "shell-masked" — the TabShell keeps its mount (the
 * editor target, the draft, the tab, the open sheet all live under the
 * mask); the mask is an OVERLAY, never a swap. Any answer that unmounts
 * the shell for the mask is the pre-§137 behavior and fails the suite's
 * pin. "ready" without a session is a raced re-lock — the mask owns it.
 */
export function rootRender(
  phaseKind: AppListenerState["phaseKind"],
  sessionAlive: boolean,
): RootRender {
  switch (phaseKind) {
    case "boot":
      return "mask";
    case "welcome":
      return "welcome";
    case "keyloss":
      return "keyloss";
    case "loadfailed":
      return "loadfailed";
    case "mask":
      return sessionAlive ? "shell-masked" : "mask";
    case "ready":
      return sessionAlive ? "shell" : "mask";
  }
}
