/**
 * The Library tree list (v0.15.0, DECISIONS §118 — the lockstep pair with
 * the desktop's v1.18.0): folders nest and expand, groups open to their
 * member items in `itemIds` order, items sit under their folder AND under
 * every group referencing it (reference semantics — the owner's sketch).
 *
 * The drag engine (Q3=C, the audit's finding 6 — NO new dependency): every
 * row carries a drag grip; long-pressing it lifts the row through RN's own
 * PanResponder + Animated. The finger's page-Y hit-tests the rows'
 * measured window rectangles (hitTestRow — the pure half, tested headlessly);
 * the hovered target highlights (the chip selected recipe); release resolves
 * through `resolveDrop` (the desktop's own shape: verb+payload+toast /
 * noop / refuse) and dispatches the EXISTING verb. The "move to the top
 * level" strip renders at the list's foot only while dragging — and the
 * void below the rows hit-tests to it too (the desktop's empty-area rule).
 * Read-only hides every grip (§114: the affordances agree with the
 * dispatches). A folder long-press opens the "New subfolder in …" sheet —
 * `createCategory {name, parentId}` — closing the nested-folder gap.
 *
 * The library-UX round lands the touch-drag repairs: the FOLDER rows
 * indent by their tree depth (subfolders read as subfolders at last), the
 * grip whispers in the faint ink, resting the finger on a closed folder
 * for ~600 ms auto-expands it (the desktop's hover-expand analog), and
 * holding the drag near the list's top/bottom edge auto-scrolls it — the
 * "barely drags a folder into another folder" report answered on every
 * axis. The tree also takes the sort mode now (the same five the desktop
 * header gained — a per-device choice, never in the vault).
 */

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  PanResponder,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { AppText as Text } from "./AppText";
import { EntryRow } from "./EntryRow";
import { EntryTile } from "./TypeGlyph";
import { IcChevronDown, IcChevronRight, IcGripVertical } from "./icons";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import {
  acceptsDrop,
  buildTreeRows,
  hitTestRow,
  hoveredTargetKey,
  landingHint,
  planDrop,
  type DragDescriptor,
  type DropTarget,
  type LandingHint,
  type RowRect,
  type SortMode,
  type TreeRow,
} from "../core/libraryTree";
import { useStrings } from "../strings";
import type { useTopAlignedScroll } from "./useTopAlignedScroll";
import { perfMark } from "../core/perf";

/** Long-press hold that arms a drag (the Quick sheet's drill beat). */
const DRAG_HOLD = 350;
/** Wiggle that cancels an arming drag before the hold lands. */
const DRAG_CANCEL_SLOP = 12;
/** The tree's indent per depth level (dp) + the row's own base padding. */
const INDENT_PER_LEVEL = 16;
/** The root strip's synthetic rect covers the void below the rows. */
const ROOT_VOID_HEIGHT = 600;
/** Resting the drag on a closed folder this long expands it (the desktop's
 *  hover-expand analog, voiced for touch). */
const HOVER_EXPAND_MS = 600;
/** The auto-scroll edge band (dp from the topmost/bottom-most mounted row)
 *  and the step it scrolls per beat. */
const AUTOSCROLL_EDGE = 64;
const AUTOSCROLL_STEP = 56;
const AUTOSCROLL_BEAT = 180;

/** A registered row element (RN's new typing hands refs back as opaque
 *  elements; `measureInWindow` is the runtime contract we rely on). */
interface MeasurableElement {
  measureInWindow: (cb: (x: number, y: number, width: number, height: number) => void) => void;
}

export interface TreeListProps {
  model: LibraryModel;
  dispatch: DispatchFn;
  /** §114/§118: read-only hides every grip (browsing stays). */
  readOnly: boolean;
  /** §86: the effective theme (the subfolder sheet is an RN Modal — its
   *  own root needs the dark class carried in). */
  dark: boolean;
  /** The ✓ copy feedback's live row id. */
  copiedId: string | null;
  /** The library-UX round: the tree's sort mode (the header picker's
   *  choice — Manual · A→Z · Z→A · Recently used · Recently added). */
  sortMode: SortMode;
  onOpenRow: (row: LibraryRow) => void;
  onCopyRow: (row: LibraryRow) => void;
  onLongPressRow: (row: LibraryRow) => void;
  /** After a successful drag / subfolder creation — the model re-reads. */
  onModelChanged: () => void;
  /** §122: a committed position/member drop IS a Custom-order statement
   *  — the host switches the tree to Custom (and persists the custom
   *  mark). Under a finding sort the new position would otherwise be
   *  invisible (the rows re-render in that sort's order) and the drop
   *  would read as "didn't work"; the plan's freeze step (§122) already
   *  wrote the displayed order into the ranks, so the Custom view is
   *  exactly the screen plus the drop. */
  onCustomOrderCommitted: () => void;
  showToast: (text: string) => void;
  /** §89: the top-aligned scroll hook + the list-interactive mark. */
  top: ReturnType<typeof useTopAlignedScroll>;
}

interface DragState {
  readonly drag: DragDescriptor;
  readonly rowKey: string;
  hoverKey: string | null;
  /** v0.19.0: the landing hint the docked pill reads — recomputed ONLY
   * when the hovered target changes (never per move). Null while the
   * finger is over nothing droppable. */
  landing: LandingHint | null;
}

/** The insertion line at a hovered gap (v1.21.0; strengthened v0.19.0;
 * the v0.20.0 bottom edge): a 3 dp brand bar with a centered grabber
 * knob, rendered absolutely INSIDE the row's own container — no layout
 * shift (the measured rects stay valid), no extra mounted rows to
 * measure. The knob gives the "it will land HERE" reading the 2 dp
 * hairline could not carry on its own. `edge` picks the row's top
 * ("insert before") or bottom ("insert after" — the reorder's other
 * half). */
function InsertLine({ active, edge = "top" }: { active: boolean; edge?: "top" | "bottom" }) {
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 top-0 h-3 items-center justify-center"
      style={{
        opacity: active ? 1 : 0,
        /* The whole 12 dp band sits flush against the hovered edge. */
        transform: [{ translateY: edge === "top" ? 0 : -12 }],
      }}
    >
      <View
        className="absolute inset-x-1 rounded-full bg-brand"
        style={{ top: 5, height: 3 }}
      />
      <View className="h-3 w-3 rounded-full border-2 border-brand bg-surface dark:bg-surface-night" />
    </View>
  );
}

/**
 * The landing shade (v0.19.0): a translucent brand wash filling the
 * hovered GAP SLOT — the band between the insertion line and the next
 * row — so the final landing place reads as a place, not just a line.
 * Purely decorative + absolutely positioned; it never affects layout
 * or hit-testing. Only rendered while a gap is actually hovered.
 */
function GapShade() {
  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 rounded-lg bg-brandSoft dark:bg-brandSoft-night"
      style={{ opacity: 0.45 }}
    />
  );
}

/** The drag grip — a labeled button view carrying the PanResponder (the
 *  row itself keeps its own press; the grip never fights it). */
function DragGrip({
  name,
  drag,
  rowKey,
  disabled,
  onDragStart,
  onDragMove,
  onDragEnd,
}: {
  name: string;
  drag: DragDescriptor;
  rowKey: string;
  disabled: boolean;
  onDragStart: (drag: DragDescriptor, rowKey: string) => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDragEnd: (completed: boolean) => void;
}) {
  const t = useStrings();

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* armed: the press landed, the hold is pending; started: the hold landed
   * and the drag is live (moves now hit-test). */
  const armed = useRef(false);
  const started = useRef(false);
  const handlers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => false,
        onPanResponderGrant: () => {
          armed.current = true;
          started.current = false;
          timer.current = setTimeout(() => {
            if (armed.current) {
              started.current = true;
              onDragStart(drag, rowKey);
            }
          }, DRAG_HOLD);
        },
        onPanResponderMove: (_e, g) => {
          if (!started.current) {
            /* A real scroll/swipe before the hold lands disarms the drag. */
            if (Math.abs(g.dy) > DRAG_CANCEL_SLOP || Math.abs(g.dx) > DRAG_CANCEL_SLOP) {
              armed.current = false;
              if (timer.current !== null) {
                clearTimeout(timer.current);
                timer.current = null;
              }
            }
            return;
          }
          onDragMove(_e.nativeEvent.pageX, _e.nativeEvent.pageY);
        },
        onPanResponderRelease: () => {
          if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
          }
          armed.current = false;
          if (started.current) {
            started.current = false;
            onDragEnd(true);
          }
        },
        onPanResponderTerminate: () => {
          if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
          }
          armed.current = false;
          if (started.current) {
            started.current = false;
            onDragEnd(false);
          }
        },
      }),
    [drag, rowKey, onDragStart, onDragMove, onDragEnd],
  );
  if (disabled) {
    return null;
  }
  return (
    <View
      accessibilityRole="button"
      accessibilityLabel={t.tree.dragGrip(name)}
      className="min-h-11 min-w-11 items-center justify-center"
      {...handlers.panHandlers}
    >
      {/* The faint ink: the grip is an affordance, not content — it
          whispers until the finger finds it (the "too dark" ask). */}
      <IcGripVertical
        className="h-5 w-5 text-ink-faint dark:text-ink-faint-night"
        accessibilityElementsHidden
      />
    </View>
  );
}

export function TreeList(props: TreeListProps) {
  const t = useStrings();

  const { model, dispatch, readOnly, dark, copiedId, sortMode, onOpenRow, onCopyRow, onLongPressRow, onModelChanged, onCustomOrderCommitted, showToast, top } = props;

  /* Session-only expand state — starts fully expanded, never written to
   * the vault (the desktop's own rule). */
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [dragState, setDragState] = useState<DragState | null>(null);
  /* The subfolder sheet's target folder (§118: the nested-folder gap). */
  const [subfolderOf, setSubfolderOf] = useState<{ id: string; name: string } | null>(null);
  const [subfolderName, setSubfolderName] = useState("");

  /* The measured row rectangles (window coords; filled at drag start) and
   * the live row refs (FlatList virtualization keeps only the mounted —
   * exactly the rows a finger can hover). */
  const rects = useRef<RowRect[]>([]);
  const rowRefs = useRef<Map<string, MeasurableElement>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const dragRowRef = useRef<TreeRow | null>(null);
  /* v0.19.0 — the snappy engine: the chip's position is an Animated pair
   * driven by the NATIVE driver on every touch-move (60–120 Hz, zero
   * React renders), and React state carries only the discrete facts —
   * the hovered target + the landing hint — changing a handful of times
   * per drag. The whole list re-rendering per move was the lag. */
  const chipX = useRef(new Animated.Value(0)).current;
  const chipY = useRef(new Animated.Value(0)).current;
  /* The dock: while a landing resolves, the chip animates from
   * "following the finger" to "docked at the landing slot" (the pill's
   * confirmation). 1 = docked, 0 = free — one native-driven value. */
  const chipDock = useRef(new Animated.Value(0)).current;
  /* The drag's live rows, read by the stable move handler (rows re-derive on
   * every expand/collapse — the ref keeps onDragMove's identity still). */
  const rowsRef = useRef<TreeRow[]>([]);
  /* The list itself — the auto-scroll's scrollToOffset target — plus the
   * live scroll offset (window-coord hit-testing needs both). */
  const listRef = useRef<FlatList<TreeRow>>(null);
  const scrollY = useRef(0);
  /* Hover-to-expand: the closed folder under the finger + its pending
   * timer; auto-scroll: the live direction + its beat interval + the
   * last move's page-Y. */
  const hoverExpandId = useRef<string | null>(null);
  const hoverExpandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoScrollDir = useRef(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPageY = useRef(0);

  const rows = useMemo(() => buildTreeRows(model, collapsed, sortMode), [model, collapsed, sortMode]);
  rowsRef.current = rows;

  const toggle = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /* ── the drag engine ─────────────────────────────────────────────────── */

  /** The drop target a hovered key maps to (folder/group rows; the root
   * strip; null = an item row or a gap). Gap keys ("gap:<rowKey>" /
   * "mgap:<rowKey>") map to position / member-position targets
   * (v1.21.0); the v0.20.0 after keys ("after:<rowKey>" /
   * "mAfter:<rowKey>" — the append-at-end of a hovered last row) map
   * to the same shapes with beforeId null (the verbs' own "append at
   * the segment end" reading). */
  const targetOfKey = useCallback(
    (key: string | null): DropTarget | null => {
      if (key === null) return null;
      if (key === "root-drop") return { kind: "root" };
      if (key.startsWith("after:") || key.startsWith("mAfter:")) {
        const member = key.startsWith("mAfter:");
        const rowKey = key.slice(member ? "mAfter:".length : "after:".length);
        const row = rows.find((r) => r.key === rowKey);
        if (row === undefined) return null;
        if (member) {
          if (row.rowKind !== "item" || row.memberOf === null) return null;
          return { kind: "member-position", groupId: row.memberOf, beforeId: null };
        }
        if (row.rowKind === "folder") {
          return { kind: "position", parentId: row.parentId, beforeId: null };
        }
        return { kind: "position", parentId: row.parentId, beforeId: null };
      }
      if (key.startsWith("gap:") || key.startsWith("mgap:")) {
        const member = key.startsWith("mgap:");
        const rowKey = key.slice(member ? 5 : 4);
        const row = rows.find((r) => r.key === rowKey);
        if (row === undefined) return null;
        if (member) {
          if (row.rowKind !== "item" || row.memberOf === null) return null;
          return { kind: "member-position", groupId: row.memberOf, beforeId: row.row.id };
        }
        if (row.rowKind === "folder") {
          return { kind: "position", parentId: row.parentId, beforeId: row.id };
        }
        return { kind: "position", parentId: row.parentId, beforeId: row.row.id };
      }
      const row = rows.find((r) => r.key === key);
      if (row === undefined) return null;
      if (row.rowKind === "folder") return { kind: "folder", id: row.id };
      if (row.rowKind === "group" && !row.row.isDocument) return { kind: "group", id: row.row.id };
      return null;
    },
    [rows],
  );

  /** Measure every mounted row (and the strip) into window rectangles. */
  const measureRows = useCallback(() => {
    const measured: RowRect[] = [];
    let pending = rowRefs.current.size;
    let maxBottom = -Infinity;
    const finish = () => {
      if (measured.length === 0) return;
      /* The void below the last row hit-tests to the root strip (the
       * desktop's empty-area rule — offscreen footers included). */
      for (const r of measured) maxBottom = Math.max(maxBottom, r.y + r.height);
      if (maxBottom !== -Infinity) {
        measured.push({ key: "root-drop", y: maxBottom, height: ROOT_VOID_HEIGHT });
      }
      rects.current = measured;
    };
    if (pending === 0) {
      finish();
      return;
    }
    for (const [key, view] of rowRefs.current) {
      view.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        if (h > 0) {
          measured.push({ key, y, height: h });
        }
        pending--;
        if (pending === 0) finish();
      });
    }
  }, []);

  const onDragStart = useCallback(
    (drag: DragDescriptor, rowKey: string) => {
      dragRowRef.current = rows.find((r) => r.key === rowKey) ?? null;
      const st: DragState = { drag, rowKey, hoverKey: null, landing: null };
      dragRef.current = st;
      chipDock.setValue(0);
      setDragState(st);
      measureRows();
    },
    [rows, measureRows, chipDock],
  );

  /* Hover-to-expand: rest the finger on a closed folder row for a beat and
   * it opens — the touch analog of the desktop's hover-expand; moving on
   * or dropping cancels the pending expand. */
  const armHoverExpand = useCallback(
    (folderId: string | null) => {
      if (hoverExpandId.current === folderId) {
        return;
      }
      hoverExpandId.current = folderId;
      if (hoverExpandTimer.current !== null) {
        clearTimeout(hoverExpandTimer.current);
        hoverExpandTimer.current = null;
      }
      if (folderId !== null) {
        hoverExpandTimer.current = setTimeout(() => {
          hoverExpandTimer.current = null;
          toggle(folderId);
          /* The rows re-derive on the next render — re-measure once the
           * new layout lands (twice: once for the row swap, once for the
           * settle; cheap either way — the mounted set is small). */
          setTimeout(measureRows, 150);
          setTimeout(measureRows, 350);
        }, HOVER_EXPAND_MS);
      }
    },
    [toggle, measureRows],
  );

  /* Auto-scroll: holding the drag inside the top/bottom edge band scrolls
   * the list one step per beat (and re-measures — the finger's window
   * coordinate is fixed, the content moves under it). */
  const setAutoScroll = useCallback(
    (dir: number) => {
      if (autoScrollDir.current === dir) {
        return;
      }
      autoScrollDir.current = dir;
      if (autoScrollTimer.current !== null) {
        clearInterval(autoScrollTimer.current);
        autoScrollTimer.current = null;
      }
      if (dir !== 0) {
        autoScrollTimer.current = setInterval(() => {
          const next = Math.max(0, scrollY.current + dir * AUTOSCROLL_STEP);
          listRef.current?.scrollToOffset({ offset: next, animated: false });
          measureRows();
        }, AUTOSCROLL_BEAT);
      }
    },
    [measureRows],
  );

  const onDragMove = useCallback(
    (pageX: number, pageY: number) => {
      const st = dragRef.current;
      if (st === null) return;
      lastPageY.current = pageY;
      /* The chip follows the finger on the NATIVE driver — no React
       * state, no re-render, no reconciliation: the lag killer. */
      chipX.setValue(pageX);
      chipY.setValue(pageY);
      const hit = hitTestRow(rects.current, pageY);
      const hovered = hoveredTargetKey(hit, rowsRef.current, st.drag, st.rowKey);
      /* Auto-scroll runs on EVERY move (the finger's edge proximity is
       * continuous, not discrete) — but on refs only, never state. */
      let minY = Infinity;
      let maxBottom = -Infinity;
      for (const r of rects.current) {
        if (r.y < minY) minY = r.y;
        if (r.y + r.height > maxBottom) maxBottom = r.y + r.height;
      }
      let dir = 0;
      if (minY !== Infinity && pageY < minY + AUTOSCROLL_EDGE) dir = -1;
      else if (maxBottom !== -Infinity && pageY > maxBottom - AUTOSCROLL_EDGE) dir = 1;
      setAutoScroll(dir);
      /* v0.19.0: setState only when the hovered target CHANGES — a
       * handful of renders per drag instead of one per touch-move.
       * The highlight, the insert line, the gap shade and the landing
       * pill all read this one discrete fact. */
      if (hovered === st.hoverKey) {
        return;
      }
      const landing = landingHint(hovered, rowsRef.current, st.drag, rects.current);
      st.hoverKey = hovered;
      st.landing = landing;
      /* Dock the chip to the landing slot (native spring — the
       * confirmation), or let it run free again. */
      Animated.timing(chipDock, {
        toValue: landing !== null ? 1 : 0,
        duration: 140,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
      /* Hover-to-expand: over a CLOSED folder row → arm the timer. */
      let expandId: string | null = null;
      const hoveredRow = rowsRef.current.find((r) => r.key === hovered);
      if (
        hoveredRow !== undefined &&
        hoveredRow.rowKind === "folder" &&
        !hoveredRow.expanded
      ) {
        expandId = hoveredRow.id;
      }
      armHoverExpand(expandId);
      setDragState({ drag: st.drag, rowKey: st.rowKey, hoverKey: hovered, landing: st.landing });
    },
    [armHoverExpand, setAutoScroll, chipX, chipY, chipDock],
  );

  const onDragEnd = useCallback(
    (completed: boolean) => {
      const st = dragRef.current;
      dragRef.current = null;
      setDragState(null);
      armHoverExpand(null);
      setAutoScroll(0);
      if (!completed || st === null) return;
      const target = targetOfKey(st.hoverKey);
      if (target === null) return; /* released in a gap / on an item row */
      /* §122: the drop plans against the rows ON SCREEN. Under a finding
       * sort the plan first FREEZES the displayed order into the ranks
       * (applyTreeOrder), then re-anchors the move's index to the
       * displayed segment — the row lands where the finger left it and
       * the Custom switch reveals exactly the screen plus the drop. In
       * manual mode the display IS the ranks: resolveDrop verbatim. */
      const plan = planDrop(model, rowsRef.current, sortMode, st.drag, target);
      const freeze = plan.freeze;
      const flipping = freeze !== null;
      const run = (verb: string, payload: Record<string, unknown>): boolean => {
        try {
          const r = dispatch(verb, payload);
          if (r["ok"] === true) return true;
          showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.library.moveFailed);
        } catch {
          showToast(t.library.moveFailed);
        }
        return false;
      };
      if (plan.action.op !== "move") {
        if (flipping && freeze !== null) {
          /* The visual same-slot drop under a finding sort: no move verb,
           * but the freeze still rewrote the ranks to the displayed
           * order — the Custom switch rides it (the view never moves). */
          if (run("applyTreeOrder", { categories: freeze.categories, entries: freeze.entries })) {
            onCustomOrderCommitted();
            onModelChanged();
            showToast(t.sortMenu.switchedToCustom);
          }
        } else if (plan.action.toast !== "") {
          showToast(plan.action.toast); /* the no-op explanation / the refusal */
        }
        return;
      }
      if (flipping && freeze !== null) {
        /* Best effort: a refused freeze leaves the move to land on the
         * old ranks — the flip may jolt, but the move itself stands. */
        run("applyTreeOrder", { categories: freeze.categories, entries: freeze.entries });
      }
      if (target.kind === "position" || target.kind === "member-position") {
        onCustomOrderCommitted();
      }
      if (run(plan.action.verb, plan.action.payload)) {
        showToast(
          flipping ? `${plan.action.toast} ${t.sortMenu.switchedToCustom}` : plan.action.toast,
        );
        onModelChanged();
      }
    },
    [model, dispatch, showToast, onModelChanged, onCustomOrderCommitted, targetOfKey, armHoverExpand, setAutoScroll, sortMode],
  );

  /* ── the subfolder sheet (§118: createCategory with parentId) ────────── */

  const createSubfolder = useCallback(() => {
    if (subfolderOf === null) return;
    const name = subfolderName.trim();
    if (name === "") {
      showToast(t.tree.subfolderNameEmpty);
      return;
    }
    try {
      const r = dispatch("createCategory", { name, parentId: subfolderOf.id });
      if (r["ok"] === true) {
        showToast(t.tree.subfolderCreated(name, subfolderOf.name));
        setSubfolderOf(null);
        setSubfolderName("");
        onModelChanged();
      } else {
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.tree.subfolderFailed);
      }
    } catch {
      showToast(t.tree.subfolderFailed);
    }
  }, [subfolderOf, subfolderName, dispatch, showToast, onModelChanged]);

  /* ── the rows ────────────────────────────────────────────────────────── */

  const registerRow = useCallback((key: string) => {
    return (el: unknown) => {
      if (el !== null && el !== undefined) {
        rowRefs.current.set(key, el as MeasurableElement);
      } else {
        rowRefs.current.delete(key);
      }
    };
  }, []);

  const highlightOf = useCallback(
    (key: string): boolean => {
      if (dragState === null || dragState.hoverKey !== key) return false;
      const target = targetOfKey(key);
      return target !== null && acceptsDrop(dragState.drag, target);
    },
    [dragState, targetOfKey],
  );

  const renderItem = ({ item }: { item: TreeRow }) => {
    const isDragged = dragState !== null && dragState.rowKey === item.key;
    const register = registerRow(item.key);
    /* v1.21.0 → v0.20.0: the insertion line rides the row's own TOP edge
     * while its gap is hovered ("insert before me") or its BOTTOM edge
     * while its after-gap is hovered ("insert after me" — the line under
     * the row, the reorder's other half). An absolute overlay either way
     * (no layout shift, so the rects measured at drag start stay valid
     * for the whole drag). The lines exist only where the drag kind
     * gaps: folders around folder rows, entries around their own kind's
     * loose rows, item drags around member rows too. The dragged row's
     * own edges never show one (own slot). */
    const gapKeyOf = (): string | null => {
      if (dragState === null || isDragged) return null;
      if (dragState.drag.kind === "folder") {
        return item.rowKind === "folder" ? `gap:${item.key}` : null;
      }
      if (item.rowKind === dragState.drag.kind && item.memberOf === null) {
        return `gap:${item.key}`;
      }
      if (dragState.drag.kind === "item" && item.rowKind === "item" && item.memberOf !== null) {
        return `mgap:${item.key}`;
      }
      return null;
    };
    const gapKey = gapKeyOf();
    const hover = dragState?.hoverKey ?? null;
    const insertLine = gapKey !== null && hover === gapKey;
    /* The after line: this row's bottom edge while "after:<this row>"
     * (or mAfter:) is hovered — the append-at-end landing named after
     * the LAST row of the segment. Only the rows that gap can anchor
     * an after (same families). */
    const afterKeyOf = (): string | null => {
      if (dragState === null || isDragged) return null;
      if (dragState.drag.kind === "folder") {
        return item.rowKind === "folder" ? `after:${item.key}` : null;
      }
      if (item.rowKind === dragState.drag.kind && item.memberOf === null) {
        return `after:${item.key}`;
      }
      if (dragState.drag.kind === "item" && item.rowKind === "item" && item.memberOf !== null) {
        return `mAfter:${item.key}`;
      }
      return null;
    };
    const afterKey = afterKeyOf();
    const afterLine = afterKey !== null && hover === afterKey;

    if (item.rowKind === "folder") {
      return (
        <View ref={register} collapsable={false}>
          {insertLine || afterLine ? <GapShade /> : null}
          <InsertLine active={insertLine} />
          <InsertLine active={afterLine} edge="bottom" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            onPress={() => toggle(item.id)}
            onLongPress={() => (readOnly ? undefined : setSubfolderOf({ id: item.id, name: item.name }))}
            className={`min-h-14 flex-row items-center gap-2 rounded-lg border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night ${
              highlightOf(item.key)
                ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                : "border-line bg-surface"
            }`}
            /* The library-UX round: subfolders indent by their depth —
             * "Folder Main" and "Folder-sub" finally read as parent and
             * child (the owner's sketch). §120: paddingStart — the indent
             * follows the layout direction (mirrored under RTL). */
            style={{
              paddingStart: 12 + item.depth * INDENT_PER_LEVEL,
              ...(isDragged ? { opacity: 0.6 } : undefined),
            }}
          >
            <View className="min-w-6 items-center justify-center">
              {item.expanded ? (
                <IcChevronDown
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              ) : (
                <IcChevronRight
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              )}
            </View>
            <EntryTile kind="category" isSecret={false} />
            <View className="min-w-0 flex-1 gap-1">
              <Text numberOfLines={1} className="text-base font-medium text-ink dark:text-ink-night">
                {item.name}
              </Text>
              <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
                {t.tree.folderCount(item.count)}
              </Text>
            </View>
            <DragGrip
              name={item.name}
              drag={{ kind: "folder", id: item.id }}
              rowKey={item.key}
              disabled={readOnly}
              onDragStart={onDragStart}
              onDragMove={onDragMove}
              onDragEnd={onDragEnd}
            />
          </Pressable>
        </View>
      );
    }

    /* Item and group rows (a group's member items included) — the same
     * EntryRow anatomy, indented by depth, with the leading cluster. */
    const row = item.row;
    const expandable = item.expandable;
    const leading = (
      <>
        {expandable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.expanded ? t.tree.collapse(row.name) : t.tree.expand(row.name)}
            onPress={() => toggle(row.id)}
            className="min-h-11 min-w-6 items-center justify-center"
          >
            {item.expanded ? (
              <IcChevronDown
                className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                accessibilityElementsHidden
              />
            ) : (
              <IcChevronRight
                className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                accessibilityElementsHidden
              />
            )}
          </Pressable>
        ) : (
          <View className="min-w-6" />
        )}
        <DragGrip
          name={row.name}
          drag={{ kind: item.rowKind, id: row.id }}
          rowKey={item.key}
          disabled={readOnly}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
      </>
    );
    return (
      <View ref={register} collapsable={false}>
        {insertLine || afterLine ? <GapShade /> : null}
        <InsertLine active={insertLine} />
        <InsertLine active={afterLine} edge="bottom" />
        <EntryRow
          row={row}
          copied={copiedId === row.id}
          onOpen={() => onOpenRow(row)}
          onCopy={() => onCopyRow(row)}
          onLongPress={() => onLongPressRow(row)}
          leading={leading}
          padLeft={12 + item.depth * INDENT_PER_LEVEL}
          highlight={highlightOf(item.key)}
          dimmed={isDragged}
        />
      </View>
    );
  };

  /* The floating chip / the docked landing pill (v0.19.0): the dragged
   * row's name riding the finger on the NATIVE driver (chipX/chipY —
   * zero React renders per move), and when a landing resolves, the
   * chipDock interpolation slides + scales it into a pill docked at
   * the landing slot with the explicit label — "Before “X”" / "After
   * “X”" / "Into “Y”" / "To the top level" — the visual confirmation
   * of the final landing place. Free position (window coords):
   * translateY(-28) so the finger never covers it. */
  const previewName =
    dragState !== null && dragRowRef.current !== null
      ? dragRowRef.current.rowKind === "folder"
        ? dragRowRef.current.name
        : dragRowRef.current.row.name
      : null;
  const landing = dragState !== null ? dragState.landing : null;
  const landingLabel =
    landing === null
      ? null
      : landing.kind === "before"
        ? t.tree.landingBefore(landing.anchorName)
        : landing.kind === "after"
          ? t.tree.landingAfter(landing.anchorName)
          : landing.kind === "into"
            ? t.tree.landingInto(landing.anchorName)
            : t.tree.landingRoot;
  /* The dock position: the chip centers on the landing slot's top edge
   * (a "before" gap), the row's bottom edge (an "after" gap), or in
   * the row's middle (an "Into"). */
  const dockX = 16;
  const dockY =
    landing !== null
      ? landing.slotY +
        (landing.kind === "before" ? 6 : landing.kind === "after" ? landing.slotH - 6 : landing.slotH / 2)
      : 0;

  return (
    <>
      {dragState !== null && previewName !== null ? (
        /* Two stacked animated layers (the interpolation trick): the
         * outer follows the finger (chipX/chipY, set per move on the
         * native driver); the inner slides from that free position to
         * the docked slot as chipDock goes 0→1 — interpolation between
         * two ANIMATED positions, which interpolate() alone can't do. */
        <Animated.View
          pointerEvents="none"
          style={{
            transform: [{ translateX: Animated.subtract(chipX, Animated.multiply(chipDock, chipX)) }, { translateY: Animated.subtract(chipY, Animated.multiply(chipDock, chipY)) }],
            position: "absolute",
            left: 0,
            top: 0,
            zIndex: 50,
            elevation: 50,
          }}
        >
          <Animated.View
            className="flex-row items-center gap-1.5 rounded-lg border border-brand bg-surface px-3 py-1.5 shadow-lg dark:border-brand dark:bg-surface-night"
            style={{
              transform: [
                { translateX: Animated.multiply(chipDock, dockX) },
                { translateY: Animated.multiply(chipDock, dockY) },
                { scale: chipDock.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) },
              ],
            }}
          >
            <IcGripVertical className="h-4 w-4 text-ink-faint dark:text-ink-faint-night" />
            <Text numberOfLines={1} className="text-sm font-medium text-ink dark:text-ink-night">
              {previewName}
            </Text>
            {landingLabel !== null ? (
              <View className="ms-1 flex-row items-center gap-1 rounded-md bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
                <Text numberOfLines={1} className="text-xs font-medium text-brand dark:text-brand-night">
                  {landingLabel}
                </Text>
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      ) : null}
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        onLayout={(event) => {
          top.onLayout(event);
          perfMark("list-interactive");
        }}
        contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
        renderItem={renderItem}
        ListFooterComponent={
          dragState !== null ? (
            <View
              ref={registerRow("root-drop")}
              className={`items-center justify-center rounded-lg border px-3 py-4 ${
                highlightOf("root-drop")
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-dashed border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {t.tree.rootDrop}
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center gap-4 py-12">
            <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
              {t.library.noResultsPlain}
            </Text>
          </View>
        }
      />
      {/* §118: the nested-folder sheet — one TextInput + Create, through
       * createCategory {name, parentId} (the core has had the verb since
       * Phase 1; the tree finally sends the parent). */}
      <Modal
        transparent
        animationType="fade"
        visible={subfolderOf !== null}
        onRequestClose={() => setSubfolderOf(null)}
      >
        {/* §86: the carrier holds the dark class (an RN Modal is its own
         *  native root — descendant-scoped dark variants need it). */}
        <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night">
          <View className="w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
            <Text className="text-base font-semibold text-ink dark:text-ink-night">
              {subfolderOf !== null ? t.tree.newSubfolderTitle(subfolderOf.name) : ""}
            </Text>
            <TextInput
              accessibilityLabel={t.tree.subfolderPlaceholder}
              placeholder={t.tree.subfolderPlaceholder}
              value={subfolderName}
              onChangeText={setSubfolderName}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={createSubfolder}
              className="min-h-12 rounded-lg border border-line bg-surface px-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
            />
            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.tree.subfolderCancel}
                onPress={() => setSubfolderOf(null)}
                className="min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
              >
                <Text className="text-base text-ink dark:text-ink-night">{t.tree.subfolderCancel}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.tree.subfolderCreate}
                onPress={createSubfolder}
                className="min-h-11 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
              >
                <Text className="text-base font-medium text-onBrand">{t.tree.subfolderCreate}</Text>
              </Pressable>
            </View>
          </View>
        </View>
        </View>
      </Modal>
    </>
  );
}
