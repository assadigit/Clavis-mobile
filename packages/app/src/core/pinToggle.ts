/**
 * UX Round 16 A2 (§171) — the pin toggle, relocated from ui/QuickSheet.tsx
 * (:715, the §103.5 verb) before the sheet retired (the owner's "totally
 * redundant" ask). The verb itself is unchanged — the same inverted
 * `pinned` patch through the entry's update action (the desktop row
 * toggle's semantics); folders pin through setCategoryPinned (§111.5: the
 * row shape is structural — the Library's, Favorites' and Recent's
 * long-press cards all reuse it).
 *
 * Node-pure (D36): no react-native imports — pinned here like its model
 * siblings, testable without RN.
 */

/** The dispatch seam (EntryDetail's DispatchFn, spelled locally so this
 *  module never imports UI — structurally identical, one shape). */
export type PinDispatch = (action: string, payload: Record<string, unknown>) => Record<string, unknown>;

/**
 * The pin toggle: the inverted `pinned` patch through the entry's update
 * action; folders pin through setCategoryPinned. A failed pin is a no-op —
 * the row's glyph is the only feedback (the read-only vaults' banners are
 * the refusal's own voice).
 */
export function onTogglePin(
  dispatch: PinDispatch,
  row: { readonly kind: "category" | "item" | "group"; readonly id: string; readonly pinned: boolean },
): void {
  const next = !row.pinned;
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
