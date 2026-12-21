/**
 * §137 M3 (ask 13/15 — the desktop's U46 copyText twin's app half): a raw
 * STRING copy (a custom field's value, an item's name) through the core's
 * copyText verb — the SAME privacy seam the entry copy rides.
 *
 * Node-pure under the D36 discipline (a pure DispatchFn call — the reason
 * this lives HERE and not beside EntryDetail's runCopy: that module's
 * import graph carries React Native, which the suite cannot load; the
 * twin's behavior stays testable here).
 */

import type { DispatchFn } from "../ui/EntryDetail";

/** One raw-string copy attempt: ok + the refusal's own voice. */
export interface CopyTextOutcome {
  readonly ok: boolean;
  /** The core's error string on refusal (the §8.1 pass-through voice), or
   *  null when the dispatch itself failed (an invented string is never
   *  substituted). */
  readonly error: string | null;
}

export function runCopyText(dispatch: DispatchFn, text: string, secret: boolean): CopyTextOutcome {
  try {
    const r = dispatch("copyText", { text, secret });
    if (r["ok"] === true && r["copied"] === true) {
      return { ok: true, error: null };
    }
    return { ok: false, error: typeof r["error"] === "string" ? r["error"] : null };
  } catch {
    return { ok: false, error: null };
  }
}
