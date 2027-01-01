/**
 * UX Round 17 (§194 ask 2) — what a create hands back. Every create lands
 * on the created thing's page: an item / login / group opens its detail
 * (a member's detail opens INSIDE its group), a folder stays on the tree
 * with its parent expanded and its row revealed. The toast still shows.
 *
 * Node-pure (D36): no react-native imports — pinned here like its model
 * siblings, testable without RN.
 */

export type Created =
  | {
      readonly kind: "item";
      readonly id: string;
      /** A member's group (newMember) — the detail opens inside it. */
      readonly groupId?: string;
    }
  | { readonly kind: "group"; readonly id: string }
  | { readonly kind: "category"; readonly id: string };

/**
 * The created thing's handle from a create verb's result — every create
 * verb answers `{ ok: true, id }` (the service's done({ id })). null = the
 * verb made nothing (an edit, or a malformed result) — the caller lands
 * nowhere and only toasts, exactly as before the round.
 */
export function createdFrom(
  result: Record<string, unknown>,
  kind: Created["kind"],
  groupId: string | null = null,
): Created | null {
  const id = result["id"];
  if (typeof id !== "string" || id === "") {
    return null;
  }
  if (kind === "item" && groupId !== null) {
    return { kind, id, groupId };
  }
  return { kind, id };
}

/** The editor mode → the thing it creates (null = an edit creates nothing). */
export function createdKindOf(mode: string): Created["kind"] | null {
  switch (mode) {
    case "newItem":
    case "newMember":
    case "newLogin":
      return "item";
    case "newGroup":
      return "group";
    case "newFolder":
      return "category";
    default:
      return null;
  }
}
