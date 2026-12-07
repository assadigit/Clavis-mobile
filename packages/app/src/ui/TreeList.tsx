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
  resolveDrop,
  type DragDescriptor,
  type DropTarget,
  type RowRect,
  type SortMode,
  type TreeRow,
} from "../core/libraryTree";
import { library, tree as treeStrings } from "../strings";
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
  showToast: (text: string) => void;
  /** §89: the top-aligned scroll hook + the list-interactive mark. */
  top: ReturnType<typeof useTopAlignedScroll>;
}

interface DragState {
  readonly drag: DragDescriptor;
  readonly rowKey: string;
  hoverKey: string | null;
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
  onDragMove: (pageY: number) => void;
  onDragEnd: (completed: boolean) => void;
}) {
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
          onDragMove(_e.nativeEvent.pageY);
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
      accessibilityLabel={treeStrings.dragGrip(name)}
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

/** The insertion line between rows while a drag is live (v1.21.0): a
 * thin brand bar in the hovered gap — the mobile twin of the desktop's
 * GapStrip. Rendered as its own measured row so hitTestRow finds it. */
function GapLine({
  highlight,
  register,
}: {
  highlight: boolean;
  register: (el: unknown) => void;
}) {
  return (
    <View ref={register} style={{ height: 10, justifyContent: "center" }} collapsable={false}>
      <View
        className={highlight ? "h-0.5 rounded-full bg-brand" : "h-px bg-line dark:bg-line-night"}
        style={{ marginHorizontal: 4 }}
      />
    </View>
  );
}

export function TreeList(props: TreeListProps) {
  const { model, dispatch, readOnly, dark, copiedId, sortMode, onOpenRow, onCopyRow, onLongPressRow, onModelChanged, showToast, top } = props;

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
  /* The live rows, read by the stable move handler (rows re-derive on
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
   * "mgap:<rowKey>") map to position / member-position targets (v1.21.0). */
  const targetOfKey = useCallback(
    (key: string | null): DropTarget | null => {
      if (key === null) return null;
      if (key === "root-drop") return { kind: "root" };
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
      const st: DragState = { drag, rowKey, hoverKey: null };
      dragRef.current = st;
      setDragState(st);
      measureRows();
    },
    [rows, measureRows],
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
    (pageY: number) => {
      const st = dragRef.current;
      if (st === null) return;
      lastPageY.current = pageY;
      const hovered = hitTestRow(rects.current, pageY);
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
      /* Auto-scroll: inside the top/bottom edge band of the mounted rows
       * (the root strip's synthetic rect counts — the void below the last
       * row scrolls too, exactly like the desktop's empty area). */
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
      if (hovered !== st.hoverKey) {
        st.hoverKey = hovered;
        /* Only re-render when the hover actually changes — 60 move events
         * with one state change each is the jank the §3.5 budgets refuse. */
        setDragState({ drag: st.drag, rowKey: st.rowKey, hoverKey: hovered });
      }
    },
    [armHoverExpand, setAutoScroll],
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
      const action = resolveDrop(model, st.drag, target);
      if (action.toast === "") {
        return; /* the silent self-drop */
      }
      if (action.op === "move") {
        try {
          const r = dispatch(action.verb, action.payload);
          if (r["ok"] === true) {
            showToast(action.toast);
            onModelChanged();
          } else {
            showToast(typeof r["error"] === "string" ? (r["error"] as string) : library.moveFailed);
          }
        } catch {
          showToast(library.moveFailed);
        }
        return;
      }
      showToast(action.toast); /* the no-op explanation / the refusal */
    },
    [model, dispatch, showToast, onModelChanged, targetOfKey, armHoverExpand, setAutoScroll],
  );

  /* ── the subfolder sheet (§118: createCategory with parentId) ────────── */

  const createSubfolder = useCallback(() => {
    if (subfolderOf === null) return;
    const name = subfolderName.trim();
    if (name === "") {
      showToast(treeStrings.subfolderNameEmpty);
      return;
    }
    try {
      const r = dispatch("createCategory", { name, parentId: subfolderOf.id });
      if (r["ok"] === true) {
        showToast(treeStrings.subfolderCreated(name, subfolderOf.name));
        setSubfolderOf(null);
        setSubfolderName("");
        onModelChanged();
      } else {
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : treeStrings.subfolderFailed);
      }
    } catch {
      showToast(treeStrings.subfolderFailed);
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
    /* v1.21.0: the insertion lines render while a drag is live — a gap
     * above every row of the dragged kind's own segment (position), and
     * above member rows for item drags (member-position). The dragged
     * row's own gap hides (never drop onto your own slot). */
    const showPositionGap =
      dragState !== null &&
      !readOnly &&
      item.rowKind === dragState.drag.kind &&
      item.rowKind !== "folder" &&
      item.memberOf === null &&
      item.key !== dragState.rowKey;
    const showMemberGap =
      dragState !== null &&
      !readOnly &&
      dragState.drag.kind === "item" &&
      item.rowKind === "item" &&
      item.memberOf !== null &&
      item.key !== dragState.rowKey;
    const folderGap =
      dragState !== null &&
      !readOnly &&
      dragState.drag.kind === "folder" &&
      item.rowKind === "folder" &&
      item.key !== dragState.rowKey;
    const gaps = (
      <>
        {showPositionGap || showMemberGap ? (
          <GapLine
            highlight={
              showMemberGap && !showPositionGap
                ? dragState!.hoverKey === `mgap:${item.key}`
                : dragState!.hoverKey === `gap:${item.key}`
            }
            register={registerRow(showMemberGap && !showPositionGap ? `mgap:${item.key}` : `gap:${item.key}`)}
          />
        ) : null}
        {folderGap ? (
          <GapLine
            highlight={dragState!.hoverKey === `gap:${item.key}`}
            register={registerRow(`gap:${item.key}`)}
          />
        ) : null}
      </>
    );

    if (item.rowKind === "folder") {
      return (
        <View ref={register}>
          {folderGap ? gaps : null}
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
             * child (the owner's sketch). */
            style={{
              paddingLeft: 12 + item.depth * INDENT_PER_LEVEL,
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
                {treeStrings.folderCount(item.count)}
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
            accessibilityLabel={item.expanded ? treeStrings.collapse(row.name) : treeStrings.expand(row.name)}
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
      <View ref={register}>
        {showPositionGap || showMemberGap ? gaps : null}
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

  return (
    <>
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
                {treeStrings.rootDrop}
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center gap-4 py-12">
            <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
              {library.noResultsPlain}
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
              {subfolderOf !== null ? treeStrings.newSubfolderTitle(subfolderOf.name) : ""}
            </Text>
            <TextInput
              accessibilityLabel={treeStrings.subfolderPlaceholder}
              placeholder={treeStrings.subfolderPlaceholder}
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
                accessibilityLabel={treeStrings.subfolderCancel}
                onPress={() => setSubfolderOf(null)}
                className="min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
              >
                <Text className="text-base text-ink dark:text-ink-night">{treeStrings.subfolderCancel}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={treeStrings.subfolderCreate}
                onPress={createSubfolder}
                className="min-h-11 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
              >
                <Text className="text-base font-medium text-onBrand">{treeStrings.subfolderCreate}</Text>
              </Pressable>
            </View>
          </View>
        </View>
        </View>
      </Modal>
    </>
  );
}
