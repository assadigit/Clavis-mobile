/**
 * The D53 measurement tool (SPEC §11.2; DECISIONS §53 spec'd it, §100 built
 * it — Roadmap Phase 0, Build Session 15). The §3.5 budgets were never
 * measured because this module never existed (audit X-05); it is the
 * instrument of record for them.
 *
 * Marks (§11.2's lifecycle, adapted to the §80 no-lock posture by §100):
 *
 *   app-entry        first execution of the App module — the earliest stable
 *                    JS point (the stylesheet + crypto polyfill side effects
 *                    of index.ts run just before it; the NATIVE prefix,
 *                    process spawn → JS entry, is invisible to JS marks and
 *                    is `adb shell am start -W` TotalTime's half — recorded
 *                    alongside, never silently conflated).
 *   boot-visible     the first CONTENT screen committed (Library, Welcome,
 *                    key-loss, or the load-failure panel — anything but the
 *                    boot mask). Under §80 there is no lock screen, so this
 *                    is the honest reinterpretation of "lock screen
 *                    visible"; when Roadmap Phase 8's lock lands, the mark
 *                    moves to the lock screen and §3.5's unlock→list budget
 *                    reactivates (recorded in §100, not a silent edit).
 *   list-interactive the Library entry list's first layout commit (the
 *                    budget's "first row rendered & tappable" proxy).
 *   quick-sheet-open / quick-first-frame — wired with the Quick sheet
 *                    (Roadmap Phase 1); the names exist now so the surface
 *                    and the report need no later vocabulary change.
 *
 * Semantics — first occurrence wins: the §11.2 protocol measures COLD START
 * (kill, relaunch — not resume), so each lifecycle mark records once per
 * process; later re-entries (background→active re-boots, Settings unmounts)
 * are not budget events and are ignored, deterministically.
 *
 * Gating (§100): enabled only when the bundle was built with the flag —
 * `EXPO_PUBLIC_CLAVIS_PERF=1` (Expo's bundle-time inline channel, SDK 50+)
 * or plain `CLAVIS_PERF=1` (Node runners: vitest). Un-instrumented builds
 * compile every call to a no-op: no marks, no log lines, no Diagnostics
 * card. The operator-facing name stays `CLAVIS_PERF=1` per §11.2 — §78
 * instrumented builds export both (see §100).
 *
 * §0.5 invariant: marks are NAMES AND TIMESTAMPS ONLY. No value, name, key,
 * note, or any vault datum ever passes through this module.
 */

/** The §11.2 lifecycle mark names (see the header for semantics). */
export type PerfMarkName =
  | "app-entry"
  | "boot-visible"
  | "list-interactive"
  | "quick-sheet-open"
  | "quick-first-frame";

/** One recorded lifecycle mark: the name and the epoch-ms timestamp. */
export interface PerfMark {
  readonly name: PerfMarkName;
  readonly at: number;
}

/** The canonical report order (boot lifecycle first, sheet marks after). */
export const PERF_LIFECYCLE: readonly PerfMarkName[] = [
  "app-entry",
  "boot-visible",
  "list-interactive",
  "quick-sheet-open",
  "quick-first-frame",
];

/* The RN/Hermes `process` global is shaped like Node's (initializeCore
 * installs it with env.NODE_ENV); babel-preset-expo additionally replaces
 * `process.env.EXPO_PUBLIC_*` member expressions at bundle time. Declaring
 * the narrow shape locally keeps this module node-pure (D36) and typed
 * without importing node types into the app workspace. */
declare const process: { env: Record<string, string | undefined> };

/** The build-time flag, read at call time (tests flip it per case). */
function perfFlag(): string | undefined {
  return process.env.EXPO_PUBLIC_CLAVIS_PERF ?? process.env.CLAVIS_PERF;
}

/** True only in bundles built with the perf flag (§100 gating). */
export function perfEnabled(): boolean {
  return perfFlag() === "1";
}

/** The recorded marks, first-wins per name (module state, per process). */
const marks = new Map<PerfMarkName, number>();

/**
 * Record a lifecycle mark. Returns whether it was recorded (false when the
 * build is un-instrumented, or the name already fired — first wins, §11.2).
 * `at` defaults to Date.now() and is injectable so the suite owns the clock.
 */
export function perfMark(name: PerfMarkName, at: number = Date.now()): boolean {
  if (!perfEnabled() || marks.has(name)) {
    return false;
  }
  marks.set(name, at);
  return true;
}

/** Every recorded mark, in time order (the Diagnostics table's rows). */
export function perfMarks(): readonly PerfMark[] {
  return [...marks.entries()]
    .map(([name, at]) => ({ name, at }))
    .sort((a, b) => a.at - b.at);
}

/**
 * A mark's offset from `app-entry` in ms — the number the §3.5 gates are
 * judged on. Null when either end is missing (an un-instrumented build, or
 * a mark that never fired — e.g. list-interactive on the Welcome landing).
 */
export function perfDelta(name: PerfMarkName): number | null {
  const entry = marks.get("app-entry");
  const mark = marks.get(name);
  if (entry === undefined || mark === undefined) {
    return null;
  }
  return mark - entry;
}

/** `name  +123 ms` (or `name  —` when the mark never fired this process). */
export function perfLine(name: PerfMarkName): string {
  const delta = perfDelta(name);
  return `${name.padEnd(18)} ${delta === null ? "—" : `+${delta} ms`}`;
}

/** The §11.2 table — every lifecycle mark, one per line, `—` for the absent. */
export function perfReport(): string {
  return PERF_LIFECYCLE.map(perfLine).join("\n");
}

/** Test-only: wipe the per-process mark state between cases. */
export function __resetPerfForTests(): void {
  marks.clear();
}
