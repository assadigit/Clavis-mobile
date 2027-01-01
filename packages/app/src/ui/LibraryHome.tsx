/**
 * The Library home v3 (§85's list + §86's DNA pass, Build Session 10 — the
 * v0.8.0 device report: "switching between tabs they become over-sized and
 * messed up", "there is no + button to add new items", and the DNA ask).
 *
 * The chip glitch, fixed at the root: the v0.8.0 chips carried only
 * min-h-touch (a floor, not a size) inside a horizontal ScrollView whose
 * content container STRETCHES children cross-axis; any re-layout after a
 * filter switch (the FlatList's new content re-measures the column) could
 * hand the ScrollView a bogus height and the chips ballooned into the tall
 * blocks the report screenshotted. The chips are now FIXED-height pills
 * (h-11 — a set height defeats the stretch) and the ScrollView itself is
 * height-bounded: the row can no longer blow up, whatever measures it.
 *
 * The desktop DNA (the Bitwarden recipe set, D26/D27):
 * - chips are PILLS (radius 999) — selected = the desktop sidebar's tinted
 *   selected state (brandSoft fill + brand border + brand text), not a
 *   solid fill; unselected = surface + 1px line;
 * - the search + "+ New" toolbar row (the desktop manager's middle column);
 * - rows carry the EntryTile (key/text/layers in a recessed well) and the
 *   brand pin mark;
 * - rows/buttons/inputs are radius 8 (rounded-lg, --radius-row); cards and
 *   sheets stay 12 (rounded-xl, --radius-panel).
 *
 * §86's editor wiring: the + button (and the empty state's buttons) open
 * the NewSheet → EditorSheet; saves refresh the model and rebuild the
 * detail stack; deletes (from the details) pop with an Undo toast (the
 * core's undoToken, §5.7's 8 s window).
 *
 * §81 discipline: NO accessibilityRole beyond the Android whitelist
 * (button/header/alert). Virtualized list (D29): FlatList. Tokens only.
 *
 * §112 (Roadmap Phase 2): the tab shell owns the editor — this
 * component opens it through `onOpenEditor`, follows shell-side mutations
 * through `vaultVersion`
 * (model re-read + detail-stack heal), and renders inside the shell's
 * safe area (its roots are plain Views). Settings is a tab — the header's
 * Settings button is retired with the swap-over screen.
 *
 * The library-UX round lands: the sort picker (the tree's five modes, the
 * same set the desktop's list header gained — persisted per device), the
 * copy toast's ✓ mark, the favorite star on the details, the document
 * editor's hand-off, and the pendingOpen hand-off (Favorites/Recent open
 * an entry's detail HERE — the shell switches the tab and hands the row).
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState, useDeferredValue } from "react";
import {
  BackHandler,
  FlatList,
  Modal,
  Pressable,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import {
  filterAndRank,
  matchInfoForRows,
  type LibraryModel,
  type LibraryRow,
} from "../core/libraryModel";
import { buildTreeRows, DEFAULT_SORT_MODE, pinRefused, type SortMode } from "../core/libraryTree";
import { loadTreeCustom, loadTreeSort, saveTreeCustom, saveTreeSort } from "../core/sortPref";
import { ActionCard, ActionCardHeader, ActionRow } from "./ActionCard";
import { ConfirmDialog } from "./ConfirmDialog";
import type { DispatchFn } from "./EntryDetail";
import { GroupDetail, ItemDetail, copyToastText } from "./EntryDetail";
import type { EditorTarget } from "./EditorSheet";
import { EmptyHeroIllustration, EmptyIllustration } from "./EmptyIllustration";
import { EntryRow } from "./EntryRow";
import { RecoveryBannerX } from "./EntryRowsW5";
import { IcArrowDownUp, IcCheck, IcChevronsDownUp, IcPlus, IcX } from "./icons";
import { NewSheet } from "./NewSheet";
import { onTogglePin } from "../core/pinToggle";
import { TreeList } from "./TreeList";
import { VaultChip } from "./VaultSwitcher";
import { SearchGlyph } from "./TypeGlyph";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { perfMark } from "../core/perf";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The copy-feedback hold (§3.3's row ✓ window, ~1.4 s). */
const COPIED_FEEDBACK_MS = 1400;
/** §5.7 → UX Round 15 (§157, the desktop j.png delete rule): the Undo window is 5 s (was 8 s — the desktop shortened its own the same round: the shorter beat is the undo-snackbar convention, and the toast now carries a close ✕). */
const UNDO_MS = 5000;

/** W5 A3: one detail-stack frame — the row plus its OPENING context. The
 *  context is the group whose member row was tapped (null on the root
 *  rows): EntryDetail's shared sheets need it to know which group "Only
 *  for 'X'" / "Remove from this group only" act on. A shared item opened
 *  from its OWN row carries nulls — the sheets still show (the gate is on
 *  the item, not the context), only the context-bound rows hide, mirroring
 *  the desktop's currentGroupName ? … : null. */
interface DetailFrame {
  readonly row: LibraryRow;
  readonly groupId: string | null;
  readonly groupName: string | null;
}

/* The tree's sort picker (the modes live in libraryTree.ts — one source;
 * the labels in t.strings.ts). The set mirrors the desktop's list header
 * verbatim: Manual · A → Z · Z → A · Recently used · Recently added. */
const SORT_MODES = ["manual", "name-asc", "name-desc", "recent-used", "recent-added"] as const;

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const LibraryHome = memo(function LibraryHome({
  getModel,
  dispatch,
  dark,
  onOpenEditor,
  editorOpen,
  vaultVersion,
  onVaultMutation,
  vaultName,
  onOpenVaultSwitcher,
  importNotice,
  onDismissImportNotice,
  pendingOpen,
  onPendingOpenHandled,
  pendingCreated,
  onPendingCreatedHandled,
  revealRequest,
  onRevealHandled,
  onOpenDocEditor,
}: {
  /** Fresh model reads (the session seam — refreshes after every dispatch). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §86: the effective theme (NewSheet is an RN Modal — a separate root). */
  dark: boolean;
  /** §112: opens the editor (the editor lives at the tab shell). */
  onOpenEditor: (target: EditorTarget) => void;
  /** §112: true while the shell's editor Modal is open (back defers to it). */
  editorOpen: boolean;
  /** §112: bumped by the shell after every shell-side vault mutation —
   *  the model re-reads and the detail stack heals (rows re-read by id). */
  vaultVersion: number;
  /** §174 (the v0.46.0 device report's favorites delay): the SHELL's
   *  refresh — a model re-read at the shell AND a vaultVersion bump (the
   *  effect above then re-reads locally and heals the detail stack). The
   *  Library's own mutations (the detail star, copies, deletes, the
   *  tree's drags) speak THIS verb, not only the local re-read: before
   *  §174 the star tap healed the Home stack alone, and the shell's
   *  model — which the Favorites/Recent/Shared tabs render — stayed
   *  stale until some unrelated event refreshed it (the owner's
   *  "added to favorites after a refresh between pages, 1-2 minutes"). */
  onVaultMutation: () => void;
  /** §124: the ACTIVE vault's name — the header chip (the one-tap
   *  switcher surface; App's state, refreshed on rename). */
  vaultName: string;
  /** §124: opens the vault switcher (the sheet lives at the tab shell). */
  onOpenVaultSwitcher: () => void;
  /** §85: "Imported N entries." — shown once after a completed import. */
  importNotice: string | null;
  onDismissImportNotice: () => void;
  /** The library-UX round: a row handed over from another tab (Favorites /
   *  Recent) — pushed onto the detail stack once, then reported back. */
  pendingOpen?: LibraryRow | null;
  onPendingOpenHandled?: () => void;
  /** UX Round 17 (§194 ask 2 — every create lands on the created thing's
   *  page): a just-created item / login / group handed over by the shell —
   *  resolved by id against the LIVE model, then its detail opens (a
   *  member's inside its group: `groupId` carries the opening context). */
  pendingCreated?: { readonly id: string; readonly groupId: string | null } | null;
  onPendingCreatedHandled?: () => void;
  /** UX Round 17 (§194 ask 2): a folder created through the editor —
   *  the tree reveals it (ancestors expand, the row scrolls into view). */
  revealRequest?: { readonly id: string; readonly nonce: number } | null;
  onRevealHandled?: () => void;
  /** The library-UX round: open a document group's content editor (the
   *  DocumentEditorSheet lives at the shell). */
  onOpenDocEditor?: (row: LibraryRow) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  const SORT_LABELS: Record<SortMode, string> = {
    manual: t.sortMenu.manual,
    "name-asc": t.sortMenu.nameAsc,
    "name-desc": t.sortMenu.nameDesc,
    "recent-used": t.sortMenu.recentUsed,
    "recent-added": t.sortMenu.recentAdded,
  };

  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [query, setQuery] = useState("");
  /* W5 A3: the detail stack holds row + opening-context frames — the
   * item details' shared sheets read the context off the top frame. */
  const [detailStack, setDetailStack] = useState<DetailFrame[]>([]);
  /* §89: the measured top-pin — the frame's own height as the content
   * container's minHeight (the v0.11.0 report: a justify alone left a
   * short container floating mid-frame). */
  const top = useTopAlignedScroll();
  /* §112: the toast surface (extracted — the tab shell and the Trash view
   * share it); `show` keeps the old showToast name at the call sites. */
  const { toast, show: showToast, dismiss } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  /** §111.5: the long-press action card's row (null = closed) — the
   *  sheet's card pattern, reused on the Library's own rows. */
  const [actionRow, setActionRow] = useState<LibraryRow | null>(null);
  /** §86: the + menu (NewSheet picks the editor target — the editor itself
   *  opens at the tab shell, §112). */
  const [newSheetOpen, setNewSheetOpen] = useState(false);
  /* The library-UX round: the tree's sort mode (per-device, persisted —
   * loaded once, saved on every pick) + the picker sheet's open state.
   * §122: the custom-order mark — true once a drag has committed, false
   * again when a finding sort is applied (the override modal's trigger);
   * `sortConfirm` holds the mode awaiting the modal's answer. */
  const [sortMode, setSortMode] = useState<SortMode>(DEFAULT_SORT_MODE);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [customActive, setCustomActive] = useState(false);
  const [sortConfirm, setSortConfirm] = useState<SortMode | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* The eleven asks A1: the tree's session-only expand state, LIFTED here
   * from TreeList (the desktop's own U3 lift — the header's collapse-all
   * owns the same set the row chevrons flip). Starts fully expanded,
   * never written to the vault. `preCollapseRef` is the two-tap verb's
   * memory: tap 1 snapshots the previous expansion set before flattening;
   * tap 2 restores it exactly (a hand-collapsed folder stays collapsed
   * after the round trip — the desktop's pinned nuance). */
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const preCollapseRef = useRef<ReadonlySet<string> | null>(null);

  /* A1: one row's toggle — the lifted setter's single-id verb (TreeList's
   * chevrons and hover-expand speak it; the collapse-all verb speaks the
   * set directly). */
  const toggleCollapsed = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /* The model follows the session: a new session (App re-render) or an
   * explicit refresh after a dispatch re-reads the redacted snapshot. */
  useEffect(() => {
    setModel(getModel());
  }, [getModel]);

  /* The sort preference loads once (SecureStore read — async, never
   * blocking; the tree renders in its manual order until it lands). §122:
   * the custom-order mark rides the same pattern. */
  useEffect(() => {
    void loadTreeSort().then(setSortMode);
    void loadTreeCustom().then(setCustomActive);
  }, []);

  /* §112: the editor and the Quick sheet live at the tab shell — their
   * saves, copies, and deletes mutate the vault out there. The shell's
   * version counter follows: re-read the model and heal the detail stack
   * (each row re-read by id — §86's rebuild, relocated). */


  /* UX Round 16 A7 (§171) — THE STALE-STACK FIX: one shared re-read that
   * re-resolves the detail stack's rows from the fresh model (the W5 A3
   * heal, folded out of the vaultVersion effect). The owner's report —
   * the item page's star "does not work" — was this stack holding frozen
   * row objects across a refresh: toggleFavorite dispatched the patch
   * and called refresh(), which re-readed ONLY the model state, so
   * `favorite={top.row.pinned}` kept rendering the pre-tap row and the
   * star never flipped (reproduced live in the harness before the fix:
   * the tap left the label at "Favorite"). Every refresh now heals —
   * the star, the pins, the stats, all of it follow the live model. */
  const reRead = useCallback(() => {
    const fresh = getModel();
    setModel(fresh);
    /* W5 A3: the heal re-reads each frame's ROW by id; the opening
     * context (groupId/groupName) is stable across a save — the group
     * itself re-reads below so its name stays fresh after a rename. */
    setDetailStack((stack) =>
      stack.map((frame) => {
        const row = fresh.rowById.get(frame.row.id) ?? frame.row;
        const group = frame.groupId !== null ? fresh.rowById.get(frame.groupId) : undefined;
        return {
          row,
          groupId: frame.groupId,
          groupName: group !== undefined && group.kind === "group" ? group.name : frame.groupName,
        };
      }),
    );
  }, [getModel]);

  useEffect(() => {
    if (vaultVersion === 0) {
      return;
    }
    reRead();
  }, [vaultVersion, reRead]);

  /* §174 (the v0.46.0 device report's favorites delay): the local
   * `refresh` RETIRES — every mutation site below (the detail star, the
   * copies, the deletes, the tree's drags, the recovery banner) now
   * speaks the SHELL's `onVaultMutation` prop: a model re-read at the
   * shell AND a vaultVersion bump, and the effect above then re-reads
   * locally and heals the detail stack. Before §174 the star tap healed
   * only the Home stack — the shell's model (the Favorites/Recent/Shared
   * tabs' own source) stayed stale until an unrelated refresh, which the
   * owner read as "added to favorites after 1-2 minutes". */

  /** §122 — the Custom-order commit: a committed position/member drop IS
   *  a Custom-order statement (the owner's rule: drag once, the tree is
   *  Custom until a sort is picked and confirmed). The mode flips (the
   *  freeze already wrote the displayed order into the ranks — the view
   *  never jolts) and the custom mark persists, arming the override
   *  modal for the next sort pick. Idempotent. */
  const commitCustomOrder = useCallback(() => {
    setSortMode((prev) => {
      if (prev !== "manual") {
        void saveTreeSort("manual");
      }
      return "manual";
    });
    setCustomActive((prev) => {
      if (!prev) {
        void saveTreeCustom(true);
      }
      return true;
    });
  }, []);

  /** §122 — a sort pick: re-picking the active mode just closes the
   *  sheet; a finding sort under a live Custom order opens the override
   *  modal instead of applying (a silent switch would discard the order
   *  the owner's drags built); everything else applies directly. */
  const pickSort = (mode: SortMode) => {
    if (mode === sortMode) {
      setSortMenuOpen(false);
      return;
    }
    if (mode !== "manual" && customActive) {
      setSortMenuOpen(false);
      setSortConfirm(mode);
      return;
    }
    applySort(mode);
  };

  /** The applied pick: the mode persists, and a finding sort retires the
   *  custom mark (Custom itself keeps it — re-picking Custom shows the
   *  frozen ranks; only the modal's Yes or a direct finding sort says
   *  the custom order is no longer the view). */
  const applySort = (mode: SortMode) => {
    setSortMode(mode);
    void saveTreeSort(mode);
    if (mode !== "manual") {
      setCustomActive(false);
      void saveTreeCustom(false);
    }
    setSortMenuOpen(false);
    setSortConfirm(null);
  };

  /* The library-UX round: a row handed over from another tab — open its
   * detail once, then tell the shell the hand-off landed (it clears the
   * pending row so a return visit doesn't replay it). */
  useEffect(() => {
    if (pendingOpen !== null && pendingOpen !== undefined && onPendingOpenHandled !== undefined) {
      openDetail(pendingOpen);
      onPendingOpenHandled();
    }
    // openDetail is stable (a setState closure); the effect runs on the
    // hand-off, not on every render.
  }, [pendingOpen, onPendingOpenHandled]);

  /* UX Round 17 (§194 ask 2): a just-created thing handed over by the
   * shell lands on its OWN page — an item / login / group opens its
   * detail (the stack resets to that one frame: every create path starts
   * at the root), a member opens INSIDE its group (the group frame below,
   * the opening context carried). The row resolves by id against the LIVE
   * model: the create's vaultVersion re-read lands a render later, so the
   * effect waits on the model and reports the hand-off only once the row
   * is there. A detail stack already holding a frame (the group page the
   * member was added from) gives way to the fresh [group, member] pair. */
  useEffect(() => {
    if (pendingCreated === null || pendingCreated === undefined || onPendingCreatedHandled === undefined) {
      return;
    }
    const row = model.rowById.get(pendingCreated.id);
    if (row === undefined) {
      return; // the fresh model lands a render later
    }
    const groupId = pendingCreated.groupId;
    const group = groupId !== null ? model.rowById.get(groupId) : undefined;
    const groupRow = group !== undefined && group.kind === "group" ? group : null;
    const groupName = groupRow !== null ? groupRow.name : null;
    setDetailStack(
      groupRow !== null
        ? [{ row: groupRow, groupId: null, groupName: null }, { row, groupId, groupName }]
        : [{ row, groupId, groupName }],
    );
    onPendingCreatedHandled();
  }, [pendingCreated, model, onPendingCreatedHandled]);

  /* §118 (v0.15.0): with an empty query the list IS the tree — the chips
   * are retired (folders render as disclosure rows); a query keeps today's
   * flat ranked list exactly. The query is the toggle (desktop parity).
   *
   * §178 P1-F: the query is DEFERRED — the input echoes in the keystroke's
   * own frame; the filterAndRank + matchInfo walks render at transition
   * priority (useDeferredValue — React 18's own answer to exactly this
   * pattern). At 2,000 entries each keystroke's synchronous walk was the
   * typing lag the §176 round left behind. */
  const dq = useDeferredValue(query);
  const rows = useMemo(() => filterAndRank(model, { view: "all" }, dq), [model, dq]);

  /* The eleven asks A6: the query rows' match info (the name accents +
   * the snippet lines / the neutral secret labels) — derived beside the
   * ranked rows over the SAME pool (the content-bearing index when the
   * scope allows it). The empty query keeps an empty map: the tree and
   * the ranked list render exactly as before. */
  const matchMap = useMemo(() => matchInfoForRows(model, dq, rows), [model, dq, rows]);

  /* The eleven asks A1: the set of ids that CAN expand (the desktop's
   * expandableIds) — derived from the same tree rows TreeList renders
   * (the folder/group rows' own expandable marks), so the trigger's
   * visibility gate and the collapse verb read one truth. Memoized on
   * the model + sort mode (the collapsed set cannot change who is
   * expandable, so it stays out of the deps — the derivation walks the
   * FULLY-EXPANDED tree shape via a null collapsed set). */
  const expandableIds = useMemo(() => {
    const ids = new Set<string>();
    for (const row of buildTreeRows(model, new Set(), sortMode)) {
      /* The row shapes' own id seat: a folder row's `id`, an entry row's
       * `row.id` (TreeRow is the union — the discriminated access). */
      if (row.expandable) {
        ids.add(row.rowKind === "folder" ? row.id : row.row.id);
      }
    }
    return ids;
  }, [model, sortMode]);

  /* A1: the two-tap verb — the desktop's collapseAll verbatim in shape:
   * not-yet-all-collapsed → snapshot the live set, flatten every
   * expandable id; already flat → restore the snapshot exactly (the ref
   * spent, a fresh snapshot next round). Session-only: no vault verb,
   * no persistence. */
  const allCollapsed =
    [...expandableIds].every((id) => collapsed.has(id));
  const collapseAll = useCallback(() => {
    /* The ref write sits OUTSIDE the state updater (updaters must stay
     * pure — StrictMode double-invokes them; the snapshot would be taken
     * twice against the same prev, harmless but impure). */
    if (!allCollapsed) {
      preCollapseRef.current = collapsed;
      setCollapsed(new Set(expandableIds));
    } else {
      setCollapsed(preCollapseRef.current ?? new Set<string>());
      preCollapseRef.current = null;
    }
  }, [allCollapsed, expandableIds, collapsed]);

  /** §5.7's delete toast — 8 s, with Undo wired to the core's undoToken. */
  const showUndoToast = useCallback(
    (text: string, undoToken: string) => {
      showToast(text, {
        actionLabel: t.strings.undo.toast("").action,
        onAction: () => {
          try {
            dispatch("undoDelete", { undoToken });
            onVaultMutation();
          } catch {
            // An expired/failed undo lands as a no-op; the toast is gone.
          }
        },
        duration: UNDO_MS,
      });
    },
    [dispatch, onVaultMutation, showToast],
  );

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  /* §3.2: system back pops one level of the detail stack (then the sheets,
   * most recent first); on the root it falls through (the tab shell's own
   * handler returns to the Library from the other tabs, then out). The
   * editor check defers to the editor Modal — §112: it lives at the shell
   * now, so the flag travels in. */
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (editorOpen) {
        return false; // the Modal's own onRequestClose handles it
      }
      if (actionRow !== null) {
        setActionRow(null); // §111.5: the card is the topmost sheet-level surface
        return true;
      }
      if (sortMenuOpen) {
        setSortMenuOpen(false);
        return true;
      }
      if (sortConfirm !== null) {
        setSortConfirm(null);
        return true;
      }
      if (newSheetOpen) {
        setNewSheetOpen(false);
        return true;
      }
      if (detailStack.length > 0) {
        setDetailStack((stack) => stack.slice(0, -1));
        return true;
      }
      /* Redesign "Comfortable" (SPEC §4.1): Android Back also used to leave
       * reorder mode (after the detail stack — the mode was a root-level
       * state). The ui-scale round (SPEC §7, Fix D) retired the mode with
       * its whole purpose (handle visibility — the grips draw always now),
       * so this arm goes with it; the Back chain above is untouched. */
      return false;
    });
    return () => sub.remove();
  }, [actionRow, detailStack.length, editorOpen, newSheetOpen, sortMenuOpen, sortConfirm]);

  /** W5 A3: pushes a row with its OPENING context — root rows carry no
   *  group (own-row case), a group's member tap carries that group. */
  const openDetail = useCallback(
    (row: LibraryRow, groupId: string | null = null, groupName: string | null = null) => {
      setDetailStack((stack) => [...stack, { row, groupId, groupName }]);
    },
    [],
  );

  /* UX Round 17 (§194 ask 4): the folder card's Edit row → the shell's
   * editCategory sheet (stable — the tree's row card reads it per mount). */
  const editCategory = useCallback(
    (folder: { id: string; name: string }) => onOpenEditor({ mode: "editCategory", categoryId: folder.id }),
    [onOpenEditor],
  );

  /** W5 A3: a member tap inside a group detail — the group IS the opening
   *  context for the pushed item detail (the shared sheets act on it). */
  const openItemInGroup = useCallback(
    (groupId: string, groupName: string) => (id: string) => {
      const row = model.rowById.get(id);
      if (row !== undefined) {
        openDetail(row, groupId, groupName);
      }
    },
    [model, openDetail],
  );

  const copyEntry = useCallback(
    (row: LibraryRow) => {
      const r = dispatch("copy", { kind: row.kind, id: row.id });
      const outcome = {
        ok: r["ok"] === true && r["copied"] === true,
        containsSecret: r["containsSecret"] === true,
        lineCount: typeof r["lineCount"] === "number" ? (r["lineCount"] as number) : 1,
      };
      /* The library-UX round: the ✓ mark rides the toast — the in-app
       * confirmation, never only the OS clipboard hint. */
      showToast(copyToastText(outcome), { check: outcome.ok });
      if (outcome.ok) {
        setCopiedId(row.id);
        if (copiedTimer.current !== null) {
          clearTimeout(copiedTimer.current);
        }
        copiedTimer.current = setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS);
      }
      onVaultMutation(); // copies bump useCount → the ranking may move
    },
    [dispatch, onVaultMutation, showToast],
  );

  /* The library-UX round: the details' favorite star — the pinned flag
   * through the same updateItem/updateGroup patches the editor uses.
   *
   * §178 P0-D (the v0.46.2 report: "Favorite/Unfavorite is still delayed
   * and lagging"): the OPTIMISTIC FLIP. The verb is synchronous and cannot
   * half-apply (a refusal throws), so the moment it returns OK the top
   * detail row is patched LOCALLY — the star paints in the tap's own
   * frame, before the model rebuild's refresh lands. The reRead heal that
   * follows reconciles to the same value (idempotent); a refused write
   * never patches, so the star stays honest. */
  const toggleFavorite = useCallback(
    (row: LibraryRow, next: boolean) => {
      /* UX Round 17 (§194 ask 5): the cap at the detail's own star — a
       * sixth favorite in one level refuses with the house sentence before
       * any dispatch (the star stays where it was; un-favoriting never
       * refuses). */
      if (next && pinRefused(model, row)) {
        showToast(t.quick.pinCapToast);
        return;
      }
      try {
        dispatch(row.kind === "group" ? "updateGroup" : "updateItem", {
          id: row.id,
          patch: { pinned: next },
        });
        setDetailStack((stack) => {
          if (stack.length === 0 || stack[stack.length - 1]!.row.id !== row.id) {
            return stack;
          }
          const top = stack[stack.length - 1]!;
          return [...stack.slice(0, -1), { ...top, row: { ...top.row, pinned: next } }];
        });
        onVaultMutation();
      } catch {
        // A refused write leaves the star where it was; the vault's own
        // banners (read-only) already explain why.
      }
    },
    [dispatch, model, showToast, onVaultMutation],
  );

  /* ── §86: the editor lifecycle (§112: the sheet itself lives at the tab
   *    shell — this component opens it through onOpenEditor; the save's
   *    model re-read + stack heal ride the shell's vaultVersion) ───────── */

  /** §111.5: a delete from the long-press action card (over the LIST, not
   *  a detail) — dispatch, the §5.7 Undo toast, the model re-read; there is
   *  no detail row to pop. The sheet's Delete twin. */
  const handleRowDelete = useCallback(
    (row: LibraryRow) => {
      setActionRow(null);
      try {
        const r = dispatch("deleteEntry", { kind: row.kind, id: row.id });
        if (r["ok"] === true && typeof r["undoToken"] === "string") {
          onVaultMutation();
          showUndoToast(t.editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          onVaultMutation();
          return;
        }
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
      } catch {
        showToast(t.editorToasts.deleteFailed);
      }
    },
    [dispatch, onVaultMutation, showToast, showUndoToast],
  );

  /** A delete from a detail screen: dispatch, pop, Undo toast (§5.7). */
  const handleDelete = useCallback(
    (row: LibraryRow) => {
      try {
        const r = dispatch("deleteEntry", { kind: row.kind, id: row.id });
        if (r["ok"] === true && typeof r["undoToken"] === "string") {
          setDetailStack((stack) => stack.slice(0, -1));
          onVaultMutation();
          showUndoToast(t.editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          setDetailStack((stack) => stack.slice(0, -1));
          onVaultMutation();
          return;
        }
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
      } catch {
        showToast(t.editorToasts.deleteFailed);
      }
    },
    [dispatch, onVaultMutation, showToast, showUndoToast],
  );

  /* ── the detail stack renders instead of the list when non-empty ─────── */

  if (detailStack.length > 0) {
    const top = detailStack[detailStack.length - 1]!;
    const pop = () => setDetailStack((stack) => stack.slice(0, -1));
    return (
      <View className="flex-1">
        {top.row.kind === "group" ? (
          <GroupDetail
            row={top.row}
            model={model}
            dispatch={dispatch}
            onBack={pop}
            onOpenItem={openItemInGroup(top.row.id, top.row.name)}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => onOpenEditor({ mode: "editGroup", row: top.row })}
            onDelete={() => handleDelete(top.row)}
            onAddMember={() => onOpenEditor({ mode: "newMember", groupId: top.row.id })}
            favorite={top.row.pinned}
            onToggleFavorite={(next) => toggleFavorite(top.row, next)}
            onEditDocument={
              top.row.isDocument && onOpenDocEditor !== undefined
                ? () => onOpenDocEditor(top.row)
                : undefined
            }
          />
        ) : (
          <ItemDetail
            row={top.row}
            dispatch={dispatch}
            onBack={pop}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => onOpenEditor({ mode: "editItem", row: top.row })}
            onDelete={() => handleDelete(top.row)}
            favorite={top.row.pinned}
            onToggleFavorite={(next) => toggleFavorite(top.row, next)}
            dark={dark}
            model={model}
            currentGroupId={top.groupId}
            currentGroupName={top.groupName}
            onModelChanged={onVaultMutation}
          />
        )}
        <Toast toast={toast} onDismiss={dismiss} />
      </View>
    );
  }

  /* ── the list ─────────────────────────────────────────────────────────── */

  return (
    /* Redesign "Comfortable" (SPEC §4.1): `relative` — the floating New /
     * Done button used to anchor to THIS root. A no-op on the device (Yoga
     * positions absolute children against the parent always); it existed
     * for the web harness, where CSS absolute needs a positioned
     * ancestor (the button otherwise anchored to the page's full scroll
     * height and floated below the fold in every capture). UX Round 17
     * (§194 ask 1, decision D-1): the floating button RETIRED into the
     * toolbar's New square; the `relative` stays as the positioned
     * ancestor the harness mirror still reads. */
    <View className="relative flex-1">
      <View className={sc("flex-1 gap-3 px-screen py-screen")}>
        {/* header — §124: the title IS the vault chip (the active vault's
         *  name + chevron, the one-tap switcher surface; the Obsidian
         *  vault-profile position; the app name lives on the Welcome
         *  screen and Settings). */}
        <View className="flex-row items-center justify-between">
          <VaultChip name={vaultName} onOpen={onOpenVaultSwitcher} />
          {/* UX Round 16 A2 (§171): the header key summon RETIRES (the
           *  owner's "totally redundant" — the Recent tab and the
           *  Library's own search are the honest replacements); the
           *  tab-bar twin dies the same round, and the QuickSheet goes
           *  with them (unreachable by design). */}
        </View>

        {/* the banners (core constants, passed through unwrapped — §8.2) */}
        {model.readOnly && model.readOnlyReason !== null ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{model.readOnlyReason}</Text>
          </View>
        ) : null}
        {model.recoveredNotice !== null ? (
          <View
            accessibilityRole="alert"
            className="flex-row items-center gap-2 rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="flex-1 text-sm text-ink dark:text-ink-night">{model.recoveredNotice}</Text>
            {/* W5 A7: the banner's X — the desktop shell's dismiss
             * sentence (en.ts:538); the clear + re-read make it vanish. */}
            <RecoveryBannerX
              onDismiss={() => {
                dispatch("clearRecoveredNotice", {});
                onVaultMutation();
              }}
              ariaLabel={t.library.dismissNotice}
            />
          </View>
        ) : null}

        {/* §85: the import notice — the completed import, counted */}
        {importNotice !== null ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
            <Text className="flex-1 text-sm text-ink dark:text-ink-night">{importNotice}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.back}
              onPress={onDismissImportNotice}
              className="min-h-touch min-w-touch items-center justify-center rounded-lg active:opacity-80"
            >
              <IcX
                className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                accessibilityElementsHidden
              />
            </Pressable>
          </View>
        ) : null}

        {model.firstRun ? null : (
          <>
            {/* the desktop's middle-column toolbar: search + sort (redesign
             * "Comfortable", SPEC §4.1: sort + collapse-all at 52).
             * UX Round 17 (§194 ask 1 — the owner's drawn row
             * [Search][sort][collapse][New]): the ui-scale round's searchMax
             * cap (208, docs/ui-scale/SPEC.md §6 Fix C) RETIRES on this row —
             * it was the deadspace the owner photographed: a capped flex-1
             * field left the row's leftover as a gap between the field and
             * the buttons. The field now flexes to fill exactly the space
             * the three squares leave (one gap-2 between the field and the
             * group, gap-2 inside it — no gap wider than gap-2 anywhere; the
             * token itself stays in the layout record for any other seat).
             * The squares ride one wrapper so they can never split; a live
             * query unmounts all three and the field owns the row (its
             * flex-1 geometry never jumps beyond the ✕ padding swap). */}
            <View className="flex-row items-center gap-2">
              <View className={sc("relative min-h-toolbar flex-1 justify-center")}>
                <View
                  className="absolute start-3 top-0 bottom-0 justify-center"
                  accessibilityElementsHidden
                >
                  <SearchGlyph />
                </View>
                <TextInput
                  accessibilityLabel={t.strings.search.ariaLabel}
                  placeholder={t.strings.search.placeholder}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  /* The 2027-01-01 round (the owner's order): a live query
                   * pads its END edge for the ✕ clear lane (the paddings
                   * are LOGICAL — ps/pe — so فارسی mirrors the whole
                   * geometry: the glyph stays at the start edge, the ✕ at
                   * the end, the text never runs under either). The empty
                   * field keeps its own geometry (pe-screen) — the field
                   * never jumps on the first keystroke beyond the padding
                   * swap the ✕ needs. */
                  className={sc(`min-h-toolbar rounded-control border border-line bg-surface ps-10 ${
                    query !== "" ? "pe-10" : "pe-screen"
                  } text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night`)}
                />
                {/* The 2027-01-01 round (the owner's order: "a small X must
                 * appear, so user can click it and search field be
                 * deleted"): the clear lane — a 48-wide full-height
                 * Pressable at the field's END edge, visible only while a
                 * query is live, one tap empties the box (the keyboard
                 * follows the platform's own tap-outside rule — the field
                 * is empty either way). The D28 floor rides the lane's
                 * own geometry (48×48), no hitSlop needed. */}
                {query !== "" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.strings.search.clear}
                    onPress={() => setQuery("")}
                    className="absolute end-0 top-0 bottom-0 w-12 items-center justify-center active:opacity-80"
                  >
                    <IcX
                      className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                      accessibilityElementsHidden
                    />
                  </Pressable>
                ) : null}
              </View>
              {/* The eleven asks A2: the §126 scope hint is RETIRED here
               * (it squeezed the box; the scope stays visible in Settings
               * beside its own toggle) — the field takes the freed row. */}
              {/* The library-UX round: the tree's sort picker — visible
               *  while the tree is (an empty query), the same five modes
               *  the desktop's list header gained. The eleven asks A1: the
               *  collapse-all trigger (the desktop's U3) — BESIDE the
               *  sort picker, the owner's "new sort and collapse all"
               *  row. The live-state a11y pair flips with the tree; hidden
               *  when a query is live (the flat ranked list has no folders
               *  to collapse) or when nothing can expand (the desktop's
               *  gate). The ui-scale round (Fix C): BOTH ride the pair
               *  wrapper that anchors the row's end edge — sort always
               *  first, collapse after it, gap-2 between them, never
               *  split by the row's leftover. UX Round 17 (§194 ask 1):
               * the New square JOINS the group after collapse — same square
               * family, the brand glyph — opening the same NewSheet the
               * retired floating button opened; ONE creation entry point on
               * the main screen (decision D-1). */}
              {dq === "" ? (
                <View className="flex-row items-center gap-2">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.sortMenu.title}
                    onPress={() => setSortMenuOpen(true)}
                    className={sc("h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                  >
                    <IcArrowDownUp
                      className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
                      accessibilityElementsHidden
                    />
                  </Pressable>
                  {expandableIds.size > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={allCollapsed ? t.collapseMenu.expandAll : t.collapseMenu.collapseAll}
                      onPress={collapseAll}
                      className={sc("h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                    >
                      <IcChevronsDownUp
                        className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
                        accessibilityElementsHidden
                      />
                    </Pressable>
                  ) : null}
                  {/* UX Round 17 (§194 ask 1): the toolbar's New square — the
                   * owner's drawn row puts New beside sort/collapse; the
                   * floating button retires with it (D-1). A writable vault
                   * alone gates it (the §114 affordance rule). */}
                  {model.readOnly ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.newMenu.title}
                      onPress={() => setNewSheetOpen(true)}
                      className={sc("h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                    >
                      <IcPlus className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
                    </Pressable>
                  )}
                </View>
              ) : null}
            </View>

            {/* §118 (v0.15.0): the chips are RETIRED — the empty-query
             *  list IS the tree now (folders render as disclosure rows; the
             *  desktop's v1.18.0 lockstep pair, the owner's Q1=A). A query
             *  keeps the flat ranked list; the query is the toggle. */}
          </>
        )}

        {/* the list / the empty states */}
        {model.firstRun ? (
          /* The in-process empty vault (§82: a just-created/imported empty
           * vault stays open) — the desktop's empty-vault state: hint plus
           * the two creates (§86: the vault must be able to GAIN content).
           * The 2026-12-26 artist commission (IL-01): the first-run
           * welcome gains the stately-key-in-vault HERO — the one
           * large/high-DPI seat, the enlargement round's 2.75x step
           * (160 → 440, viewport-capped; the corrected rendering) on the
           * 1024 px master; the title, hint and the two creates are
           * untouched below it. */
          <View className="flex-1 items-center justify-center gap-4">
            <EmptyHeroIllustration />
            <Text
              accessibilityRole="header"
              className="text-2xl font-semibold text-center text-ink dark:text-ink-night"
            >
              {t.strings.welcome.title}
            </Text>
            <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
              {t.strings.welcome.emptyHint}
            </Text>
            {model.readOnly ? null : (
              <View className={sc("gap-2 self-stretch px-screen")}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.newMenu.item}
                  onPress={() => onOpenEditor({ mode: "newItem" })}
                  className={sc("min-h-cta items-center justify-center rounded-control bg-brand px-screen active:opacity-80")}
                >
                  <Text className={sc("text-button text-onBrand")}>{t.newMenu.item}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.newMenu.group}
                  onPress={() => onOpenEditor({ mode: "newGroup" })}
                  className={sc("min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                >
                  <Text className={sc("text-body font-medium text-ink dark:text-ink-night")}>
                    {t.newMenu.group}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : dq === "" ? (
          /* §118 (v0.15.0): the empty-query Library renders the TREE — the
           * folders, groups with their members, drag-and-drop moves, and
           * the nested-folder sheet; the §89 top-align + §100 list-interactive
           * marks carry through TreeList's own FlatList. The library-UX
           * round threads the sort mode through (the picker above). */
          <TreeList
            model={model}
            dispatch={dispatch}
            readOnly={model.readOnly}
            dark={dark}
            copiedId={copiedId}
            sortMode={sortMode}
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            onOpenRow={openDetail}
            onCopyRow={copyEntry}
            onLongPressRow={setActionRow}
            onModelChanged={onVaultMutation}
            onCustomOrderCommitted={commitCustomOrder}
            showToast={showToast}
            /* UX Round 17 (§194 ask 4): the folder card's Edit row opens the
             * editCategory sheet at the shell (the same router every editor
             * target speaks). */
            onEditCategory={editCategory}
            /* UX Round 17 (§194 ask 2): a folder created through the editor
             * reveals itself here (the tree's own subfolder sheet reveals
             * through its internal twin of the same effect). */
            revealRequest={revealRequest ?? null}
            onRevealHandled={onRevealHandled}
            top={top}
          />
        ) : (
          <FlatList
            /* §176 P1-6: a smaller render window — the default 21 keeps ~3 screens of rows
             *  mounted and re-rendering on every mutation; 9 holds the scroll smooth
             *  while bounding the per-mutation row work. */
            windowSize={9}
            data={rows}
            keyExtractor={(row) => row.id}
            keyboardShouldPersistTaps="handled"
            /* §89 (the v0.11.0 device report: "Align from the top, not
             * center"): §88 pinned the justify but never made the
             * container TALL — on the New Architecture the scroll
             * content's flexGrow resolves against indefinite main-axis
             * space, a short container stayed content-sized, and the
             * platform centered it (a ~790px void above the single
             * Credentials row, ~890px below — measured off the report's
             * screenshot). The hook adds the measured minHeight: the
             * container can never be smaller than its frame, so there is
             * no slack to center in, and the grown box is what lets the
             * empty states' own justify-center land mid-screen (§88).
             *
             * §100 (D53): the same onLayout carries the list-interactive
             * mark — the entry list's first layout commit, the §3.5
             * "first row rendered & tappable" proxy. First-wins per
             * process; a no-op in un-instrumented builds (core/perf.ts). */
            onLayout={(event: LayoutChangeEvent) => {
              top.onLayout(event);
              perfMark("list-interactive");
            }}
            contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, { paddingBottom: 96 }, top.contentContainerStyle]}
            renderItem={({ item }) => (
              <EntryRow
                row={item}
                copied={copiedId === item.id}
                /* §174: the stable verbs ride straight through (the memo's
                 * precondition — a per-row closure would defeat it). */
                onOpen={openDetail}
                onCopy={copyEntry}
                onLongPress={setActionRow}
                match={matchMap.get(item.id)}
                /* UX Round 17 (§194 ask 5): the pin mark on the pinned
                 * rows of the main view's query list. */
                pinnedMark={item.pinned}
              />
            )}
            ListEmptyComponent={
              dq !== "" ? (
                <View className="flex-1 items-center justify-center gap-2 py-12">
                  {/* The 2026-12-26 artist commission (IL-07): the searched
                      no-results gains the honest magnifier above the line. */}
                  <EmptyIllustration name="search" />
                  <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
                    {t.strings.search.noResults(dq)}
                  </Text>
                </View>
              ) : (
                <View className="flex-1 items-center justify-center gap-4 py-12">
                  <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
                    {t.library.noResultsPlain}
                  </Text>
                  {model.readOnly ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.newMenu.item}
                      onPress={() => onOpenEditor({ mode: "newItem" })}
                      className={sc("min-h-cta items-center justify-center rounded-control bg-brand px-screen active:opacity-80")}
                    >
                      <Text className={sc("text-button text-onBrand")}>{t.newMenu.item}</Text>
                    </Pressable>
                  )}
                </View>
              )
            }
          />
        )}
      </View>
      <Toast toast={toast} onDismiss={dismiss} />
      {/* Redesign "Comfortable" (SPEC §4.1) floated an extended "New" button
       * here (icon + label, 56 high, above the bottom bar at the end side).
       * UX Round 17 (§194 ask 1, decision D-1): it RETIRES — the owner's
       * drawn toolbar row puts New beside sort/collapse, and two creation
       * buttons on one screen would duplicate. The lists keep their bottom
       * foot (the toast lands there; no row hides under it). A one-hunk
       * revert if the owner vetoes D-1. */}
      {/* §111.5: the long-press action card — the sheet's pattern
       *  (ui/ActionCard.tsx) reused on the Library's own rows: copy /
       *  favorite / edit / delete, the destructive one in the pastel danger
       *  voice. */}
      {actionRow !== null ? (
        <ActionCard closeLabel={t.quick.close} onClose={() => setActionRow(null)}>
          <ActionCardHeader
            kind={actionRow.kind}
            isSecret={actionRow.isSecret}
            isDocument={actionRow.isDocument}
            icon={actionRow.icon}
            iconName={actionRow.iconName}
            name={actionRow.name}
          />
          <View className="pb-2">
            <ActionRow
              label={actionRow.kind === "group" ? t.quick.copyGroup : t.quick.actionCopy}
              onPress={() => {
                const row = actionRow;
                setActionRow(null);
                copyEntry(row);
              }}
            />
            {/* §114 (the ledger decision): the write actions hide in
             * read-only vaults (the Library's card mirrors the sheet's —
             * one rule, every surface; the dispatches refused before, now
             * the affordances agree too). Copy is a read — it stays. */}
            {model.readOnly ? null : (
              <>
                <ActionRow
                  label={actionRow.pinned ? t.quick.actionUnpin : t.quick.actionPin}
                  onPress={() => {
                    /* UX Round 17 (§194 ask 5): the cap — a sixth pin at
                     * one level refuses with the house sentence (the
                     * un-pin arm never refuses). */
                    const row = actionRow;
                    onTogglePin(dispatch, row, { model, refused: () => showToast(t.quick.pinCapToast) });
                    setActionRow(null);
                    onVaultMutation();
                  }}
                />
                <ActionRow
                  label={t.quick.actionEdit}
                  onPress={() => {
                    const row = actionRow;
                    setActionRow(null);
                    onOpenEditor(row.kind === "group" ? { mode: "editGroup", row } : { mode: "editItem", row });
                  }}
                />
                <ActionRow label={t.quick.actionDelete} destructive onPress={() => handleRowDelete(actionRow)} />
              </>
            )}
          </View>
        </ActionCard>
      ) : null}
      {/* §86: the + menu — its target opens the editor at the tab shell
       *  (§112: the sheet + the editor live there, over any tab). */}
      <NewSheet
        visible={newSheetOpen}
        dark={dark}
        onClose={() => setNewSheetOpen(false)}
        onPick={(target) => {
          setNewSheetOpen(false);
          onOpenEditor(target);
        }}
      />
      {/* The library-UX round: the tree's sort picker — the same five
       *  modes as the desktop's list header, one sheet, a checkmark on
       *  the active one. Per device, never in the vault. */}
      <Modal
        transparent
        animationType="fade"
        visible={sortMenuOpen}
        onRequestClose={() => setSortMenuOpen(false)}
      >
        {/* §86: the carrier holds the dark class (an RN Modal is its own
         *  native root — descendant-scoped dark variants need it). */}
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <Pressable
            accessibilityLabel={t.strings.editor.cancel}
            className="absolute inset-0 bg-scrim dark:bg-scrim-night"
            onPress={() => setSortMenuOpen(false)}
          />
          <View className="flex-1 items-center justify-center px-8">
            <View className={sc("w-full max-w-sm gap-2 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
              <Text
                accessibilityRole="header"
                className={sc("text-section text-ink dark:text-ink-night")}
              >
                {t.sortMenu.title}
              </Text>
              {SORT_MODES.map((mode) => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityLabel={SORT_LABELS[mode]}
                  accessibilityState={{ selected: sortMode === mode }}
                  onPress={() => pickSort(mode)}
                  className={sc(`min-h-menu flex-row items-center justify-between rounded-control border px-screen active:opacity-80 ${
                    sortMode === mode
                      ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                      : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                  }`)}
                >
                  <Text
                    className={sc(sortMode === mode
                        ? "text-body font-medium text-brand"
                        : "text-body text-ink dark:text-ink-night")}
                  >
                    {SORT_LABELS[mode]}
                  </Text>
                  {sortMode === mode ? (
                    <IcCheck
                      className="h-4 w-4 text-brand dark:text-brandNight"
                      accessibilityElementsHidden
                    />
                  ) : null}
                </Pressable>
              ))}
              {/* Redesign "Comfortable" (SPEC §4.1): the drag handles used
               * to hide by default; this row switched the tree to reorder
               * mode — handles appeared, copy buttons hid, a Done button
               * replaced the floating New. The ui-scale round
               * (docs/ui-scale/SPEC.md §7, Fix D) retired the whole mode
               * (its purpose was handle visibility, which the grips now
               * carry on every row themselves): the row, its Done button
               * and the Back arm went with it. The grips' screen-reader
               * path — their own button role + t.tree.dragGrip label —
               * stays as it always was. */}
            </View>
          </View>
        </View>
      </Modal>
      {/* §122: the override modal — a finding sort picked while a Custom
          order is live asks first ("override custom sorting?"); Keep
          custom closes it and the custom order stands, the sort's Yes
          applies the chosen order. The body names the picked mode so the
          question reads as a sentence, not a setting. */}
      {sortConfirm !== null ? (
        <ConfirmDialog
          dark={dark}
          title={t.sortMenu.overrideTitle}
          cancelLabel={t.sortMenu.overrideKeep}
          confirmLabel={t.sortMenu.overrideConfirm}
          onCancel={() => setSortConfirm(null)}
          onConfirm={() => applySort(sortConfirm)}
        >
          <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
            {t.sortMenu.overrideBody(SORT_LABELS[sortConfirm])}
          </Text>
        </ConfirmDialog>
      ) : null}
    </View>
  );
});
