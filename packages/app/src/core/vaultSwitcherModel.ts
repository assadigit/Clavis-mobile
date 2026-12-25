/**
 * The vault switcher's pure model (§124, the multi-vault round's UI half —
 * docs/specs/multi-vault.md §5/§9; §110 discipline: the UI logic that can
 * be node-pure lives here, the screens only render and dispatch).
 *
 * Three decisions, all pure:
 *
 * 1. `phaseAfterOpen` — the open outcome's phase route (§80's no-prompt
 *    straight-in, §82's empty-vault landing, D21's keyloss, §5.11's
 *    loadfailed): the ONE seam every open shares — cold boot, mask→active
 *    return, and a switch all route through it, so the §82 rule applies
 *    to switches exactly as it applies to boots ("unless this process
 *    just created/imported it" — `justAnswered`, App's explicitSetupRef).
 *
 * 2. `SwitcherSurface` + `switcherNext` — the switcher sheet's own
 *    back-stack (list ⇄ create / manage ⇄ rename / remove / delete), the
 *    §3.2 one-level-back rule, sheet-shaped: every sub-surface returns to
 *    its asker; the sheet itself closes.
 *
 * 3. `writeRefusal` — the registry verbs' refusals routed to the sheet's
 *    inline line (the §124 refusals + the blank-name refusal). A
 *    refusal that needs no words (not-found/corrupt — registry damage
 *    the reload heals) routes to null: the list refresh IS the answer.
 *    The A7 fix's rule: the REMOVE and DELETE confirm surfaces render the
 *    routed sentence INSIDE the ConfirmDialog themselves (the wordless
 *    refusal — the owner's bug — dies; the one-table routing unchanged).
 */

/* ── 1. the open outcome's phase route ─────────────────────────────── */

/** The shape of an open outcome the route reads (session.ts's
 *  VaultOpenOutcome, structurally — a pure module never imports the
 *  expo-wired session seam). */
export type OpenLike =
  | { readonly ok: true; readonly firstRun: boolean }
  | { readonly ok: false; readonly kind: "keyloss" | "loadfailed" };

/** The phase an open lands on (App's Phase, decision-shaped). */
export type AfterOpenPhase = "ready" | "welcome" | "keyloss" | "loadfailed";

/**
 * The §80/§82/§124 route. An empty vault (no items, no groups) is still
 * pre-setup — the Welcome landing shows instead of a dead library page,
 * UNLESS this process just created/imported that vault (`justAnswered` —
 * never re-ask the user who just answered). The failure kinds ride their
 * dedicated surfaces; an empty-but-answered vault opens straight in.
 */
export function phaseAfterOpen(opened: OpenLike, justAnswered: boolean): AfterOpenPhase {
  if (!opened.ok) {
    return opened.kind;
  }
  if (opened.firstRun && !justAnswered) {
    return "welcome";
  }
  return "ready";
}

/* ── 2. the sheet's back-stack ─────────────────────────────────────── */

/** The switcher sheet's surfaces (§3.2 one level back, sheet-shaped).
 *  §139 A7 grows `delete` — the real Delete vault's own confirm (its
 *  permanence-naming copy), asked from the manage page like rename. */
export type SwitcherSurface =
  | "list"
  | "create"
  | "manage"
  | "rename"
  | "remove"
  | "delete";

/** A surface change the sheet dispatches (the target id rides the call
 *  site's own state — a pure transition never carries it). */
export type SwitcherMove =
  | { readonly to: "list" }
  | { readonly to: "create" }
  | { readonly to: "manage" }
  | { readonly to: "rename" }
  | { readonly to: "remove" }
  | { readonly to: "delete" }
  | { readonly to: null }; // close

/**
 * The back rule: a sub-surface's back returns to its asker — create and
 * remove go back to the LIST (they ask from it), rename and delete go
 * back to the MANAGE page (they ask from there); the list's back CLOSES
 * the sheet. A null move closes whatever surface is showing.
 */
export function switcherNext(surface: SwitcherSurface, move: SwitcherMove): SwitcherSurface | null {
  if (move.to === null) {
    return null; // close — the caller unmounts the sheet
  }
  if (move.to !== "list") {
    return move.to; // every sub-surface opens directly over the sheet
  }
  if (surface === "rename" || surface === "delete") {
    return "manage"; // rename/delete asked from Manage — back returns there
  }
  return null; // list's back (create/remove dismissed) closes the sheet
}

/* ── 3. the write refusals routed to the inline line ────────────────── */

/** The registry verbs' error kinds (vaults.ts's VaultWriteOutcome error,
 *  structurally). */
export type WriteError = "empty-name" | "not-found" | "active" | "last" | "corrupt";

/** The inline refusal leaves the sheet can show (strings.vaults). */
export type InlineRefusal = "nameRequired" | "lastOneRefusal" | "switchAwayFirst";

/**
 * The refusal routing: the blank name (create/rename validation), the
 * last-vault rule (remove), and the active-vault rule (remove). The
 * registry-damage kinds (not-found/corrupt) route to null — the entry
 * list refresh is the answer there, no words needed (§8.1 honesty: never
 * invent a sentence the table does not carry).
 */
export function writeRefusal(error: WriteError): InlineRefusal | null {
  switch (error) {
    case "empty-name":
      return "nameRequired";
    case "active":
      return "switchAwayFirst";
    case "last":
      return "lastOneRefusal";
    default:
      return null;
  }
}
