/**
 * UX Round 16 A2 (§171) — the pin toggle, relocated from ui/QuickSheet.tsx
 * (:715, the §103.5 verb) before the sheet retired (the owner's "totally
 * redundant" ask). The verb itself is unchanged — the same inverted
 * `pinned` patch through the entry's update action (the desktop row
 * toggle's semantics); folders pin through setCategoryPinned (§111.5: the
 * row shape is structural — the Library's, Favorites' and Recent's
 * long-press cards all reuse it).
 *
 * UX Round 17 (§194 ask 5) — the CAP: a NEW pin at a level that already
 * holds PIN_CAP pinned siblings refuses through the seat's own toast
 * (libraryTree's pinRefused, the pure half). Unpinning never refuses; an
 * already-pinned row never refuses; the app never un-pins data. The guard
 * is an optional third argument — a seat without a model dispatches the
 * bare verb exactly as before the round.
 *
 * Node-pure (D36): no react-native imports — pinned here like its model
 * siblings, testable without RN.
 */

import { pinRefused } from "./libraryTree";
import type { LibraryModel } from "./libraryModel";

/** The dispatch seam (EntryDetail's DispatchFn, spelled locally so this
 *  module never imports UI — structurally identical, one shape). */
export type PinDispatch = (action: string, payload: Record<string, unknown>) => Record<string, unknown>;

export interface PinTarget {
  readonly kind: "category" | "item" | "group";
  readonly id: string;
  readonly pinned: boolean;
}

/** The cap's seat-side half: the live model the pure refusal reads, and
 *  the refusal's voice (the house toast with the pin-cap sentence). */
export interface PinGuard {
  readonly model: LibraryModel;
  readonly refused: () => void;
}

/**
 * The pin toggle: the inverted `pinned` patch through the entry's update
 * action; folders pin through setCategoryPinned. A failed pin is a no-op —
 * the row's glyph is the only feedback (the read-only vaults' banners are
 * the refusal's own voice).
 */
export function onTogglePin(
  dispatch: PinDispatch,
  row: PinTarget,
  guard?: PinGuard,
): void {
  const next = !row.pinned;
  if (next && guard !== undefined && pinRefused(guard.model, row)) {
    guard.refused();
    return;
  }
  try {
    if (row.kind === "category") {
      dispatch("setCategoryPinned", { id: row.id, pinned: next });
      return;
    }
    const action = row.kind === "group" ? "updateGroup" : "updateItem";
    dispatch(action, { id: row.id, patch: { pinned: next } });
  } catch {
    // A failed pin is a no-op — the row's glyph is the only feedback.
  }
}
