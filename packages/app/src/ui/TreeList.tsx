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
 * dispatches). A folder long-press opens the action card (the W5 parity
 * round, §127 row 2): Import files… (M1 — the desktop right-click item's
 * direct twin, opening App's FolderImportSheet through the context; the
 * tree has no header on mobile, the tree IS the home), New subfolder
 * (`createCategory {name, parentId}`, the §118 flow preserved), Rename
 * (`renameCategory {id, name}`, a prefilled inline dialog) and Delete
 * (`deleteCategory {id}`, behind a confirm — the desktop sidebar's own
 * rows).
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

import { useCallback, useEffect, memo, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  PanResponder,
  Pressable,
  TextInput,
  Vibration,
  View,
} from "react-native";
import { AppText as Text } from "./AppText";
import { ActionCardHeader, ActionRow } from "./ActionCard";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyIllustration } from "./EmptyIllustration";
import { EntryRow } from "./EntryRow";
import { useFolderImport } from "./FolderImportSheet";
import { EntryTile, PinGlyph } from "./TypeGlyph";
import { IconPickerSheet } from "./IconPickerSheet";
import { IcChevronDown, IcChevronRight, IcGripVertical, IcPencil } from "./icons";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import {
  aboveAllRows,
  acceptsDrop,
  buildTreeRows,
  hitTestRow,
  hoveredTargetKey,
  isSectionStartRow,
  landingHint,
  planDrop,
  relativeRowPosition,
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
import { useSc } from "../core/uiScale";

/** Long-press hold that arms a drag (§126 W3: the Android long-press
 *  beat — 350 was the Quick sheet's drill, 250 is the platform's). */
const DRAG_HOLD = 250;
/** Wiggle that cancels an arming drag before the hold lands. */
const DRAG_CANCEL_SLOP = 12;
/** The tree's indent per depth level (dp) + the row's own base padding. */
const INDENT_PER_LEVEL = 16;
/** The root strip's synthetic rect covers the void below the rows. */
const ROOT_VOID_HEIGHT = 600;
/** Resting the drag on a closed folder this long expands it (the desktop's
 *  hover-expand analog, voiced for touch). */
const HOVER_EXPAND_MS = 600;
/** §126 W3 — the auto-scroll edge band (dp) and the SMOOTH cadence: ~20 dp
 *  per 60 ms frame (~333 dp/s in 16 fps steps), replacing the 56 dp/180 ms
 *  hop that read as a stutter. Content-relative rects (§126 W3 item 1)
 *  make the old mid-scroll re-measure unnecessary — the scroll offset is
 *  the only live number. */
const AUTOSCROLL_EDGE = 64;
const AUTOSCROLL_STEP = 20;
const AUTOSCROLL_BEAT = 60;
/** UX Round 15 (§157, the desktop's j.png delete rule): the folder delete's
 *  Undo window — 5 s, the same beat every delete toast rides this round (the
 *  tree's own copy of the four surfaces' constant; the surfaces keep their
 *  own per-file constants by the house idiom). */
const UNDO_MS = 5000;

/* UX Round 17 (§194 ask 3) — the drag's feel numbers:
 *   CHIP_LIFT  the chip floats this far ABOVE the touch point — the −28dp
 *              the v0.19.0 comment promised and the code never applied
 *              ("the finger never covers it" becomes true);
 *   SPRING     the short springs the chip and the line's knob animate
 *              with (stiffness ~400, damping ~35 — a slight lag that
 *              reads as weight, never a hard set);
 *   TICK_MS    the haptic tick: on drag-arm and on every landing-zone
 *              change (one tick per change, never per frame). */
const CHIP_LIFT = 28;
const SPRING = { stiffness: 400, damping: 35, mass: 1 } as const;
const TICK_MS = 10;

/* UX Round 17 (§194 ask 2): the reveal's hop-and-retry numbers — the hop
 * lands the estimated offset minus a half-viewport look-back, the retry
 * fires after the rows around it had a frame to measure. */
const REVEAL_RETRIES = 2;
const REVEAL_RETRY_MS = 160;
const REVEAL_HOP_BACK = 240;

/** A registered row element (RN's new typing hands refs back as opaque
 *  elements; `measureInWindow` is the runtime contract we rely on — plus
 *  `onLayout`'s layout event, the §126 W3 re-measure trigger). */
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
  /** The tree's toast seam — plain text by default; UX Round 15 (§157):
   *  the folder delete's Undo rides the §5.7 opts shape (action + duration)
   *  through the SAME prop the plain toasts use (the host's own useToast
   *  `show` carries both — the prop's type widened to the house shape). */
  showToast: (text: string, opts?: { actionLabel?: string; onAction?: () => void; duration?: number }) => void;
  /** The eleven asks A1: the LIFTED session-only expand state (the
   * collapse-all verb's own set) — starts fully expanded, never written
   * to the vault (the desktop's own rule). */
  collapsed: ReadonlySet<string>;
  /** The row-toggle verb (the lifted state's setter — one tap flips one
   * folder/group; the header's collapse-all speaks the same verb N times
   * through the set itself). */
  onToggleCollapsed: (id: string) => void;
  /** UX Round 17 (§194 ask 4): the folder card's Edit row — the pressable
   *  header tile of the editCategory sheet (name + mark). Absent = the
   *  row hides (a host that never edits folders). */
  onEditCategory?: (folder: { id: string; name: string }) => void;
  /** UX Round 17 (§194 ask 2 — every create lands on the created thing):
   *  a folder created through the EDITOR (the shell's NewSheet path) asks
   *  the tree to reveal itself — its ancestors expand and the row scrolls
   *  into view. `{ id, nonce }` — the nonce re-arms a repeated id; null =
   *  nothing pending. */
  revealRequest?: { readonly id: string; readonly nonce: number } | null;
  /** The reveal landed (or the id never resolves) — the host clears the
   *  request so a later rows change never replays the scroll. */
  onRevealHandled?: () => void;
  /** §89: the top-aligned scroll hook + the list-interactive mark. */
  top: ReturnType<typeof useTopAlignedScroll>;
}

/** UX Round 17 (§194 ask 4): what a folder's long-press hands around —
 *  its id, name and mark (the card's header tile + the Edit sheet). */
interface FolderTarget {
  id: string;
  name: string;
  icon: string;
  iconName: string;
}

interface DragState {
  readonly drag: DragDescriptor;
  readonly rowKey: string;
  hoverKey: string | null;
  /** v0.19.0: the landing hint the docked pill reads — recomputed ONLY
   * when the hovered target changes (never per move). Null while the
   * finger is over nothing droppable. */
  landing: LandingHint | null;
  /** §126 W3 (the preview): while armed, the dragged row's content
   * collapses to a spacer — the chip IS the row. The spacer's exact
   * height rides the state so the landed chip springs into the slot. */
  readonly collapseKey: string | null;
  /** UX Round 17 (§194 ask 3 — the line follows halves): the gap line's
   *  seat — the FINGER's row and the edge its half resolves to (the drop
   *  math keeps the target key; the line rides the finger's own row, so
   *  it never sits more than half a row away). The key is the row's own
   *  gap / after key (the row-level InsertLine reads it). Null when the
   *  hover is an "into" landing or nothing droppable. (Mutable like
   *  hoverKey: the engine rewrites it on the ref-held state.) */
  line: { readonly key: string; readonly edge: "top" | "bottom" } | null;
}

/** The insertion line at a hovered gap (v1.21.0; strengthened v0.19.0;
 * the v0.20.0 bottom edge): a 3 dp brand bar with a centered grabber
 * knob, rendered absolutely INSIDE the row's own container — no layout
 * shift (the measured rects stay valid), no extra mounted rows to
 * measure. The knob gives the "it will land HERE" reading the 2 dp
 * hairline could not carry on its own. `edge` picks the row's top
 * ("insert before") or bottom ("insert after" — the reorder's other
 * half). UX Round 17 (§194 ask 3): the BOTTOM band now sits flush against
 * the row's BOTTOM edge (top-full) — the v0.20.0 geometry shifted it 12 dp
 * ABOVE the row's top (one gap too high: the last row's append-at-end line
 * drew above itself); and the line SETTLES — a short native spring fades
 * the knob in and slides it in from its edge (the hard opacity set
 * retired). */
function InsertLine({ active, edge = "top" }: { active: boolean; edge?: "top" | "bottom" }) {
  /* 1 = shown. */
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(shown, { toValue: active ? 1 : 0, ...SPRING, useNativeDriver: true }).start();
  }, [active, shown]);
  const settle = Animated.multiply(Animated.subtract(1, shown), edge === "top" ? 6 : -6);
  return (
    <Animated.View
      pointerEvents="none"
      /* The whole 12 dp band sits flush against the hovered edge — above
       * the row's top (top-0) or below its bottom (top-full). */
      className={edge === "top" ? "absolute inset-x-0 top-0 h-3 items-center justify-center" : "absolute inset-x-0 top-full h-3 items-center justify-center"}
      style={{
        opacity: shown,
        /* The settle offset rides in from that edge and lands at 0. */
        transform: [{ translateY: settle }],
      }}
    >
      <View
        className="absolute inset-x-1 rounded-full bg-brand"
        style={{ top: 5, height: 3 }}
      />
      <View className="h-3 w-3 rounded-full border-2 border-brand bg-surface dark:bg-surface-night" />
    </Animated.View>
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
  onDragStart: (drag: DragDescriptor, rowKey: string, grab?: { x: number; y: number }) => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDragEnd: (completed: boolean) => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* armed: the press landed, the hold is pending; started: the hold landed
   * and the drag is live (moves now hit-test). */
  const armed = useRef(false);
  const started = useRef(false);
  /* UX Round 17 (§194 ask 3): the grab point, captured at GRANT — the
   * grip's own position under the finger — and handed to the engine at
   * arm time, so the chip lifts from WHERE the user grabbed (centered on
   * it, CHIP_LIFT above it) instead of dropping its corner on it. */
  const grabRef = useRef<{ x: number; y: number } | null>(null);
  const handlers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => false,
        onPanResponderGrant: (e) => {
          armed.current = true;
          started.current = false;
          grabRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          timer.current = setTimeout(() => {
            if (armed.current) {
              started.current = true;
              onDragStart(drag, rowKey, grabRef.current ?? undefined);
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
      className="min-h-touch min-w-touch items-center justify-center"
      {...handlers.panHandlers}
    >
      {/* The ui-scale round (docs/ui-scale/SPEC.md §7, Fix D — the
          owner's "they're not in sight (it's just plain white)" report):
          the grip draws on EVERY row now (readOnly still disables it) and
          its ink rose from the whisper (ink-muted, the library-UX round's
          "too dark" ask, superseded) to full text-ink at the glyph size —
          unmistakable on the phone, per the spec's own words. The
          button role + the t.tree.dragGrip label stay (the screen-reader
          path the reorder mode used to own alone). */}
      <IcGripVertical
        className={sc("h-glyph w-glyph text-ink dark:text-ink-night")}
        accessibilityElementsHidden
      />
    </View>
  );
}

/* §126 W3 (render scope): the memoized row — a hover-change re-renders
 * exactly TWO rows (old + new highlight), never every mounted row. The
 * props are primitives or stable callbacks; the insert/after lines read
 * their OWN hover keys (primitive booleans), and the dragged row
 * collapses to a spacer (§126 W3 preview: the chip is the row). */
interface RowRenderInputs {
  item: TreeRow;
  /** M2.3: this row begins a visual section (a folder, a top-level group
   *  header, the first plain item after a member run) — the row carries
   *  the 12dp section-start margin; everything else stays flush. */
  sectionStart: boolean;
  register: (el: unknown) => void;
  onLayoutRow: () => void;
  highlight: boolean;
  collapsedToSpacer: boolean;
  hoverKeys: {
    gapKey: string | null;
    afterKey: string | null;
    insertHover: string | null;
    afterHover: string | null;
  };
  t: ReturnType<typeof useStrings>;
  readOnly: boolean;
  dark: boolean;
  copiedId: string | null;
  onOpenRow: (row: LibraryRow) => void;
  onCopyRow: (row: LibraryRow) => void;
  onLongPressRow: (row: LibraryRow) => void;
  /** §118: a folder long-press opens the action card (§127 row 2: the
   *  card's own target — Edit / Import / New subfolder / Rename / Delete). */
  onOpenSubfolder: (folder: FolderTarget) => void;
  onToggle: (id: string) => void;
  onDragStart: (drag: DragDescriptor, rowKey: string, grab?: { x: number; y: number }) => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDragEnd: (completed: boolean) => void;
}

const TreeRowItem = memo(function TreeRowItem({
  item,
  sectionStart,
  register,
  onLayoutRow,
  highlight,
  collapsedToSpacer,
  hoverKeys,
  t,
  readOnly,
  copiedId,
  onOpenRow,
  onCopyRow,
  onLongPressRow,
  onOpenSubfolder,
  onToggle,
  onDragStart,
  onDragMove,
  onDragEnd,
}: RowRenderInputs) {
  const sc = useSc();
  const gapKey = hoverKeys.gapKey;
  const afterKey = hoverKeys.afterKey;
  const showInsert = gapKey !== null && hoverKeys.insertHover === gapKey;
  const showAfter = afterKey !== null && hoverKeys.afterHover === afterKey;
  if (item.rowKind === "folder") {
    return (
      <View ref={register} collapsable={false} onLayout={onLayoutRow} className={sectionStart ? "mt-1.5" : undefined}>
        {showInsert || showAfter ? <GapShade /> : null}
        <InsertLine active={showInsert} />
        <InsertLine active={showAfter} edge="bottom" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.name}
          onPress={() => onToggle(item.id)}
          onLongPress={() =>
            readOnly ? undefined : onOpenSubfolder({ id: item.id, name: item.name, icon: item.icon, iconName: item.iconName })
          }
          className={sc(`min-h-row flex-row items-center gap-2 rounded-card border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night ${
            highlight
              ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
              : "border-line bg-surface"
          }`)}
          style={{
            paddingStart: 12 + item.depth * INDENT_PER_LEVEL,
            ...(collapsedToSpacer ? { opacity: 0.25, transform: [{ scale: 0.9 }] } : undefined),
          }}
        >
          {/* UX Round 14 A11 (§154): the folder row's chevron renders only
           * when the folder HOLDS content (the already-derived expandable
           * truth, libraryTree's hasContent — the render ignored it). The
           * reserved slot stays (the tree's alignment convention); a
           * childless folder loses the icon, never the layout. Redesign
           * "Comfortable" (SPEC §4.1): the slot is the fixed 48dp touch
           * slot, the title rides text-row, the count text-detail. */}
          <View className="w-touch items-center justify-center">
            {item.expandable ? (
              item.expanded ? (
                <IcChevronDown
                  className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              ) : (
                <IcChevronRight
                  className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              )
            ) : null}
          </View>
          {/* UX Round 17 (§194 ask 4): folders carry their icon pair — the
           * row's tile renders the Iran mark / lucide / emoji the folder
           * owns (the bare folder glyph stays for the unmarked ones). */}
          <EntryTile kind="category" isSecret={false} icon={item.icon} iconName={item.iconName} />
          <View className="min-w-0 flex-1 gap-0.5">
            <View className="flex-row items-center gap-1.5">
              <Text numberOfLines={1} className={sc("flex-shrink text-row text-ink dark:text-ink-night")}>
                {item.name}
              </Text>
              {/* UX Round 17 (§194 ask 5): the pin mark returns on pinned
               * rows of the main view — a mark, never a toggle (the §171
               * rule stays: the detail star and the card own the verb). */}
              {item.pinned ? <PinGlyph active /> : null}
            </View>
            <Text numberOfLines={1} className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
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

  const row = item.row;
  const expandable = item.expandable;
  const leading = (
    <>
      {expandable ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.expanded ? t.tree.collapse(row.name) : t.tree.expand(row.name)}
          onPress={() => onToggle(row.id)}
          /* Redesign "Comfortable" (SPEC §4.1, the raised 48 floor): the
           * reserved chevron column GREW to the 48dp touch slot itself —
           * the hitSlop seam around the old 24dp column retires (the box
           * is the floor now, superseding M3's D28 hitSlop form; the
           * alignment convention keeps its slot, wider). The ui-scale
           * round (SPEC §7, Fix D): the chevron renders only for
           * expandable rows — the non-expandable arm's reserved BLANK
           * w-touch band (the empty 48dp box the owner reported as
           * wasted space) is replaced by the always-on grip below. */
          className="min-h-touch w-touch items-center justify-center"
        >
          {item.expanded ? (
            <IcChevronDown
              className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
              accessibilityElementsHidden
            />
          ) : (
            <IcChevronRight
              className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
              accessibilityElementsHidden
            />
          )}
        </Pressable>
      ) : null}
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
    <View ref={register} collapsable={false} onLayout={onLayoutRow} className={sectionStart ? "mt-1.5" : undefined}>
      {showInsert || showAfter ? <GapShade /> : null}
      <InsertLine active={showInsert} />
      <InsertLine active={showAfter} edge="bottom" />
      <EntryRow
        row={row}
        copied={copiedId === row.id}
        onOpen={onOpenRow}
        onCopy={onCopyRow}
        onLongPress={onLongPressRow}
        leading={leading}
        padLeft={12 + item.depth * INDENT_PER_LEVEL}
        highlight={highlight}
        dimmed={collapsedToSpacer}
        /* UX Round 17 (§194 ask 5): the pin mark on the pinned rows of the
         * main view (a mark, never a toggle). */
        pinnedMark={row.pinned}
        /* The ui-scale round (SPEC §7, Fix D): reorder mode's hideCopy
         * retires with the mode itself — the row Copy stays always. */
        inOwnFolder={item.memberOf === null && item.parentId !== null}
      />
    </View>
  );
});

const MemoRow = TreeRowItem;

export function TreeList(props: TreeListProps) {
  const sc = useSc();
  const t = useStrings();
  /* M1: the folder import's seam to App's flow — the action card's
   * "Import files…" row opens the App-held draft through the context (the
   * FilesImportContext pattern; the provider mounts at App, above the
   * shell, so it survives the picker's background cycle). */
  const folderImport = useFolderImport();

  const { model, dispatch, readOnly, dark, copiedId, sortMode, onOpenRow, onCopyRow, onLongPressRow, onModelChanged, onCustomOrderCommitted, showToast, top, collapsed, onToggleCollapsed, onEditCategory, revealRequest, onRevealHandled } = props;

  /* The eleven asks A1: the session-only expand state is LIFTED to
   * LibraryHome (the desktop's own U3 lift — the header's collapse-all
   * verb owns the same set); this component consumes it read-only through
   * the props and speaks every row toggle through onToggleCollapsed. */
  const [dragState, setDragState] = useState<DragState | null>(null);
  /* The subfolder sheet's target folder (§118: the nested-folder gap).
   * UX Round 17 (§194 ask 4): the sheet carries the pressable header tile
   * like the editor — the new folder's mark is picked while creating. */
  const [subfolderOf, setSubfolderOf] = useState<FolderTarget | null>(null);
  const [subfolderName, setSubfolderName] = useState("");
  const [subfolderIcon, setSubfolderIcon] = useState("");
  const [subfolderIconName, setSubfolderIconName] = useState("");
  const [subfolderPickerOpen, setSubfolderPickerOpen] = useState(false);
  /* The W5 folder card (§127 row 2): the long-pressed folder itself (the
   * action card's target — its id rides every dispatch below; UX Round 17:
   * its mark rides to the header tile). */
  const [folderCard, setFolderCard] = useState<FolderTarget | null>(null);
  /* UX Round 17 (§194 ask 2): a folder created through THIS sheet asks
   * the tree to reveal itself (the editor's own path rides the
   * revealRequest prop; the two merge into one reveal below). */
  const [ownReveal, setOwnReveal] = useState<{ id: string; nonce: number } | null>(null);
  /* UX Round 17 (§194 ask 4): the card's glyph column exists when the
   * Edit row does (a host without onEditCategory keeps the label-only
   * rows it always had). */
  const cardSlot = onEditCategory !== undefined ? null : undefined;
  /* The rename dialog's prefilled name (folderCard's sibling state — the
   * dialog mounts only while a rename is actually in progress). */
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  /* The delete confirm's target folder (null = closed). */
  const [deletingFolder, setDeletingFolder] = useState<{ id: string; name: string } | null>(null);

  /* The measured row rectangles — §126 W3: CONTENT-RELATIVE
   * (offsetInList = window y − scrollY at measure), measured once at
   * drag start / row-set change and STABLE for the whole drag: the
   * content moves, the offsets don't. The live row refs (FlatList
   * virtualization keeps only the mounted — exactly the rows a finger
   * can hover). */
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
  /* UX Round 17 (§194 ask 3): the chip's measured width — the grab
   * centering reads it (−chipW/2); measured by the chip's own onLayout, 0
   * until the first frame (the first drag of a session centers from the
   * second move on; the chip only renders while a drag is live). */
  const chipWRef = useRef(0);
  /* The last touch point of the live drag (the grab, then every move) —
   * the chip's late width measure re-centers on it. */
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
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
  /* UX Round 17 (§194 ask 2): the reveal's retry — scrollToIndex can only
   * land on a MEASURED cell (RN: an index past the rendered window calls
   * onScrollToIndexFailed instead of scrolling — and without the handler
   * the same call is an invariant violation). The handler hops to the
   * estimated offset first; the cells around it render and measure, and
   * one retry lands the exact row (at most REVEAL_RETRIES times — a list
   * that never measures gives up quietly, never a loop). */
  const revealRetries = useRef(0);
  const revealRetryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (revealRetryTimer.current !== null) {
        clearTimeout(revealRetryTimer.current);
      }
    },
    [],
  );
  const onRevealScrollFailed = useCallback((info: { index: number; averageItemLength: number; highestMeasuredFrameIndex: number }) => {
    if (revealRetries.current >= REVEAL_RETRIES) return;
    revealRetries.current += 1;
    const hop = Math.max(0, info.averageItemLength * (info.index + 1) - REVEAL_HOP_BACK);
    listRef.current?.scrollToOffset({ offset: hop, animated: false });
    if (revealRetryTimer.current !== null) {
      clearTimeout(revealRetryTimer.current);
    }
    revealRetryTimer.current = setTimeout(() => {
      revealRetryTimer.current = null;
      listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: false });
    }, REVEAL_RETRY_MS);
  }, []);

  const rows = useMemo(() => buildTreeRows(model, collapsed, sortMode), [model, collapsed, sortMode]);
  rowsRef.current = rows;

  /* UX Round 17 (§194 ask 2 — "folder → stays on tree, parent expanded,
   * row visible"): the reveal. One pending request — the editor's prop
   * (a folder created through the shell's NewSheet path) or this sheet's
   * own create — resolves once the fresh model carries the folder: every
   * COLLAPSED ancestor opens through the lifted toggle verb, and once the
   * row is in the derived rows the list scrolls to it. A discrete effect
   * (it re-runs when the rows re-derive after the expansion — never per
   * move). The stale-model window (the vaultVersion re-read lands a render
   * later) costs nothing: the id simply is not found yet, and the effect
   * waits. */
  const reveal = revealRequest ?? ownReveal;
  useEffect(() => {
    if (reveal === null || reveal === undefined) return;
    const node = model.categoryNodes.find((c) => c.id === reveal.id);
    if (node === undefined) return;
    for (let p = node.parentId; p !== null; ) {
      if (collapsed.has(p)) {
        onToggleCollapsed(p);
      }
      const parent = model.categoryNodes.find((c) => c.id === p);
      p = parent === undefined ? null : parent.parentId;
    }
    const index = rows.findIndex((r) => r.rowKind === "folder" && r.id === reveal.id);
    if (index < 0) return; // the expansion re-derives the rows — this re-runs
    revealRetries.current = 0;
    listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });
    if (ownReveal !== null && ownReveal.id === reveal.id) {
      setOwnReveal(null);
    }
    onRevealHandled?.();
  }, [reveal, model, rows, collapsed, onToggleCollapsed, ownReveal, onRevealHandled]);
  /* §126 W3: the row SET identity — expand/collapse/hover-expand change
   * the visible set, and only then do rects re-measure (onLayout drives
   * it too; never setTimeout guesses). */
  const rowsSignature = useMemo(
    () => rows.map((r) => r.key).join("\n"),
    [rows],
  );
  const lastSignature = useRef("");
  const measurePending = useRef(false);

  /* The eleven asks A1: the toggle verb is the lifted setter's own single-
   * id contract (LibraryHome's toggleCollapsed carries the Set algebra). */
  const toggle = useCallback((id: string) => {
    onToggleCollapsed(id);
  }, [onToggleCollapsed]);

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

  /** §126 W3 — measure every mounted row into CONTENT-RELATIVE rects
   * (offsetInList = window y − the live scrollY). One `measureInWindow`
   * pass per row-set change (drag start / expand / collapse / window
   * layout) — the async drift and the stale-rects class die together
   * because a content offset never changes when the list scrolls. The
   * root strip's synthetic rect covers the void below the last row. */
  const measureRows = useCallback(() => {
    const measured: RowRect[] = [];
    let pending = rowRefs.current.size;
    let maxBottom = -Infinity;
    const scrollAtMeasure = scrollY.current;
    const finish = () => {
      if (measured.length === 0) return;
      /* The void below the last row hit-tests to the root strip (the
       * desktop's empty-area rule — offscreen footers included). */
      for (const r of measured) maxBottom = Math.max(maxBottom, r.y + r.height);
      if (maxBottom !== -Infinity) {
        measured.push({ key: "root-drop", y: maxBottom, height: ROOT_VOID_HEIGHT });
      }
      rects.current = measured;
      measurePending.current = false;
    };
    if (pending === 0) {
      measurePending.current = false;
      return;
    }
    for (const [key, view] of rowRefs.current) {
      view.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        if (h > 0) {
          /* Content-relative: this number is scroll-invariant. */
          measured.push({ key, y: y - scrollAtMeasure, height: h });
        }
        pending--;
        if (pending === 0) finish();
      });
    }
  }, []);

  const onDragStart = useCallback(
    (drag: DragDescriptor, rowKey: string, grab?: { x: number; y: number }) => {
      dragRowRef.current = rows.find((r) => r.key === rowKey) ?? null;
      const st: DragState = { drag, rowKey, hoverKey: null, landing: null, collapseKey: rowKey, line: null };
      dragRef.current = st;
      chipDock.setValue(0);
      /* UX Round 17 (§194 ask 3): the chip LIFTS FROM THE GRAB — it is
       * placed at the grab point centered (−chipW/2) and CHIP_LIFT above
       * it before the first frame, then every move springs it to the same
       * offsets around the live finger (the stale "translateY(-28)"
       * promise of v0.19.0 is real now). One haptic tick at drag-arm. */
      if (grab !== undefined) {
        chipX.setValue(grab.x - chipWRef.current / 2);
        chipY.setValue(grab.y - CHIP_LIFT);
        lastPointRef.current = grab;
      }
      Vibration.vibrate(TICK_MS);
      setDragState(st);
      measureRows();
    },
    [rows, measureRows, chipDock, chipX, chipY],
  );

  /* Hover-to-expand: rest the finger on a closed folder row for a beat and
   * it opens — the touch analog of the desktop's hover-expand; moving on
   * or dropping cancels the pending expand. §126 W3: after the toggle the
   * row SET changed — the effect schedules a re-measure (dragStateRef
   * guards the no-drag case; the chip's landing reads the fresh rects). */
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
          measureRows();
        }, HOVER_EXPAND_MS);
      }
    },
    [toggle, measureRows],
  );

  /* Auto-scroll — §126 W3's smooth cadence: ~20 dp per 60 ms frame
   * (~333 dp/s, 16 fps steps — no 56 dp hop). The rects are
   * content-relative, so the step does NOT re-measure: scrolling only
   * changes scrollY, and the move math reads pageY − scrollY live.
   * The finger may rest at the edge without moves arriving — the
   * interval itself runs the hit-test against the last known page-Y so
   * the highlight and the hover-expand track the scrolling content. */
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
        }, AUTOSCROLL_BEAT);
      }
    },
    [],
  );

  const onDragMove = useCallback(
    (pageX: number, pageY: number) => {
      const st = dragRef.current;
      if (st === null) return;
      lastPageY.current = pageY;
      lastPointRef.current = { x: pageX, y: pageY };
      /* The chip follows the finger on the NATIVE driver — no React
       * state, no re-render, no reconciliation: the lag killer. UX Round
       * 17 (§194 ask 3): a short SPRING per move replaces the hard set —
       * the chip tracks with a slight lag that reads as weight — and it
       * is CENTERED on the finger (−chipW/2) and CHIP_LIFT above it (the
       * finger never covers it). */
      Animated.spring(chipX, { toValue: pageX - chipWRef.current / 2, ...SPRING, useNativeDriver: true }).start();
      Animated.spring(chipY, { toValue: pageY - CHIP_LIFT, ...SPRING, useNativeDriver: true }).start();
      /* §126 W3: content-relative hit-testing — pageY − the LIVE scroll
       * offset against scroll-invariant rects. No re-measure, no
       * stale-rect class, no async drift. */
      let hit = hitTestRow(rects.current, pageY, scrollY.current);
      /* §174 (ask 7): the finger above the whole list = "insert FIRST" —
       * the same-kind gap family's first row, top zone (the old engine
       * answered no-row with no-target, so the owner's natural "drag it
       * to the top" died silently). The dragged row's own zone never
       * becomes a gap (hoveredTargetKey's own rule keeps holding). */
      if (hit.key === null && aboveAllRows(rects.current, pageY, scrollY.current)) {
        const firstGapRow = rowsRef.current.find(
          (r) =>
            r.key !== st.rowKey &&
            ((st.drag.kind === "folder" && r.rowKind === "folder") ||
              (st.drag.kind !== "folder" && r.rowKind === st.drag.kind && r.memberOf === null)),
        );
        if (firstGapRow !== undefined) {
          hit = { key: firstGapRow.key, zone: "top" };
        }
      }
      /* UX Round 17 (§194 ask 3): the HALVES rule — the finger's
       * row-relative position splits the gap line at mid-row (the target
       * keys and the drop math are unchanged; a gap row's dead middle
       * third dies). The line rides the FINGER's own row: its top edge
       * above mid-row, its bottom edge below — never more than half a row
       * from the touch point. */
      const rel = relativeRowPosition(rects.current, pageY, scrollY.current);
      const hovered = hoveredTargetKey(hit, rowsRef.current, st.drag, st.rowKey, rel);
      /* Auto-scroll runs on EVERY move (the finger's edge proximity is
       * continuous, not discrete) — but on refs only, never state. The
       * edge band reads the finger against the VISIBLE band: the
       * topmost/bottom-most rect in WINDOW coordinates, derived here
       * from the same content offsets + the live scroll. */
      let minY = Infinity;
      let maxBottom = -Infinity;
      for (const r of rects.current) {
        const top = r.y + scrollY.current;
        if (top < minY) minY = top;
        if (top + r.height > maxBottom) maxBottom = top + r.height;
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
      /* UX Round 17 (§194 ask 3): one haptic tick per landing-zone change
       * (a gap → a folder → a gap) — never per frame: this branch runs
       * exactly when the hovered target changes. */
      Vibration.vibrate(TICK_MS);
      const landing = landingHint(hovered, rowsRef.current, st.drag, rects.current);
      st.hoverKey = hovered;
      st.landing = landing;
      /* The line's seat: the finger's row + the half (only when the
       * target IS a gap — an "into" landing highlights the row instead). */
      const fingerRow = hit.key !== null ? rowsRef.current.find((r) => r.key === hit.key) : undefined;
      const member = fingerRow !== undefined && fingerRow.rowKind === "item" && fingerRow.memberOf !== null;
      const topHalf = rel === null ? true : rel < 1 / 2;
      const gapTarget = hovered !== null && /^(m?gap|m?after):/.test(hovered);
      st.line =
        gapTarget && fingerRow !== undefined
          ? { key: `${topHalf ? (member ? "mgap" : "gap") : member ? "mAfter" : "after"}:${fingerRow.key}`, edge: topHalf ? "top" : "bottom" }
          : null;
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
      setDragState({ drag: st.drag, rowKey: st.rowKey, hoverKey: hovered, landing: st.landing, collapseKey: st.collapseKey, line: st.line });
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
      /* §126 W3 (the preview): a resolved landing first SPRINGS the
       * chip into the slot (the chip is the row now — its arrival IS
       * the drop-settle), then the model re-reads and the row un-
       * collapses in place. The spring is best-effort visual polish:
       * the dispatch below is the drop's substance either way. */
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
      /* UX Round 17 (§194 ask 4): the picked mark rides the create —
       * `createCategory` carries the icon pair (absent when none). */
      const r = dispatch("createCategory", {
        name,
        parentId: subfolderOf.id,
        ...(subfolderIcon !== "" || subfolderIconName !== "" ? { icon: subfolderIcon, iconName: subfolderIconName } : {}),
      });
      if (r["ok"] === true) {
        showToast(t.tree.subfolderCreated(name, subfolderOf.name));
        setSubfolderOf(null);
        setSubfolderName("");
        setSubfolderIcon("");
        setSubfolderIconName("");
        onModelChanged();
        /* UX Round 17 (§194 ask 2): the created folder STAYS on the tree —
         * its parent expands and the row scrolls into view (the reveal). */
        if (typeof r["id"] === "string") {
          setOwnReveal({ id: r["id"] as string, nonce: Date.now() });
        }
      } else {
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.tree.subfolderFailed);
      }
    } catch {
      showToast(t.tree.subfolderFailed);
    }
  }, [subfolderOf, subfolderName, subfolderIcon, subfolderIconName, dispatch, showToast, onModelChanged]);

  /* ── the W5 folder card: rename + delete (§127 row 2) ────────────────── */

  /** Rename: `renameCategory {id, name}` → renamedToast(name) → the model
   *  re-read (the tree re-renders with the new name). An empty or
   *  duplicate name refuses through the house error idiom — the store's
   *  own refusal surfaces r["error"], the empty field gets the local
   *  nameRequired sentence (the previous landing's split). */
  const renameFolder = useCallback(() => {
    if (renaming === null) return;
    const name = renameValue.trim();
    if (name === "") {
      showToast(t.folders.nameRequired);
      return;
    }
    try {
      const r = dispatch("renameCategory", { id: renaming.id, name });
      if (r["ok"] === true) {
        setRenaming(null);
        setRenameValue("");
        showToast(t.folders.renamedToast(name));
        onModelChanged();
      } else {
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.folders.renameFailed);
      }
    } catch {
      showToast(t.folders.renameFailed);
    }
  }, [renaming, renameValue, dispatch, showToast, onModelChanged]);

  /** Delete: `deleteCategory {id}` → the UX Round 15 delete rule (§157,
   *  the desktop's j.png mirror): the folder delete now carries an
   *  undoToken (the store's ring extended to categories this round — the
   *  folder restores exactly: itself, its re-parented children, its
   *  unfiled entries), so the toast rides the §5.7 Undo verb at the 5 s
   *  window + the close ✕ (the plain deleteToast pair stays the sentence —
   *  deleteToastWithSubs when the folder carried children, the
   *  direct-children rule unchanged). */
  const deleteFolder = useCallback(() => {
    if (deletingFolder === null) return;
    const target = deletingFolder;
    /* The direct-children question answered from the model's own nodes
     * (the desktop's hasChildren — its children.length > 0 test). */
    const hasChildren = model.categoryNodes.some((n) => n.parentId === target.id);
    try {
      const r = dispatch("deleteCategory", { id: target.id });
      if (r["ok"] === true) {
        setDeletingFolder(null);
        setFolderCard(null);
        if (typeof r["undoToken"] === "string") {
          showToast(
            hasChildren
              ? t.folders.deleteToastWithSubs(target.name)
              : t.folders.deleteToast(target.name),
            {
              actionLabel: t.strings.undo.toast("").action,
              onAction: () => {
                try {
                  dispatch("undoDelete", { undoToken: r["undoToken"] });
                  onModelChanged();
                } catch {
                  // An expired/failed undo lands as a no-op; the toast is gone.
                }
              },
              duration: UNDO_MS,
            },
          );
        } else {
          showToast(
            hasChildren
              ? t.folders.deleteToastWithSubs(target.name)
              : t.folders.deleteToast(target.name),
          );
        }
        onModelChanged();
      } else {
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
      }
    } catch {
      showToast(t.editorToasts.deleteFailed);
    }
  }, [deletingFolder, model.categoryNodes, dispatch, showToast, onModelChanged]);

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

  /* §126 W3: the row SET changed (expand/collapse/hover-expand/new
   * rows mounted) — the content offsets re-derive ONCE, never on a
   * timer guess. onLayout fires per row; the signature dedupes the
   * pass to one per set change (a settle burst collapses into one
   * measure). */
  const remeasureOnLayout = useCallback(() => {
    if (lastSignature.current === rowsSignature) return;
    lastSignature.current = rowsSignature;
    measureRows();
  }, [rowsSignature, measureRows]);

  const highlightOf = useCallback(
    (key: string): boolean => {
      if (dragState === null || dragState.hoverKey !== key) return false;
      const target = targetOfKey(key);
      return target !== null && acceptsDrop(dragState.drag, target);
    },
    [dragState, targetOfKey],
  );

  const rowHoverKeysOf = useCallback(
    (item: TreeRow, isDragged: boolean): { gapKey: string | null; afterKey: string | null } => {
      if (dragState === null || isDragged) return { gapKey: null, afterKey: null };
      if (dragState.drag.kind === "folder") {
        return item.rowKind === "folder"
          ? { gapKey: `gap:${item.key}`, afterKey: `after:${item.key}` }
          : { gapKey: null, afterKey: null };
      }
      if (item.rowKind === dragState.drag.kind && item.memberOf === null) {
        return { gapKey: `gap:${item.key}`, afterKey: `after:${item.key}` };
      }
      if (dragState.drag.kind === "item" && item.rowKind === "item" && item.memberOf !== null) {
        return { gapKey: `mgap:${item.key}`, afterKey: `mAfter:${item.key}` };
      }
      return { gapKey: null, afterKey: null };
    },
    [dragState],
  );

  /* §126 W3 (render scope): the row components are memoized so a
   * hover-change re-render touches exactly TWO rows (the old + the new
   * highlight) instead of every mounted row. The discrete facts a row
   * reads — its own highlight/insert-line state, the collapse flag —
   * arrive as primitive props; the model-level callbacks are stable
   * (useCallback/useMemo).
   *
   * M2.3: the renderItem also receives the row's INDEX — the section-start
   * margin (the D2 rule, mobile-voiced) is derived from the previous row,
   * a primitive boolean prop so the memoized row still re-renders on
   * exactly its own facts. */
  const renderItem = useCallback(
    ({ item, index }: { item: TreeRow; index: number }) => {
      return (
        <MemoRow
          item={item}
          sectionStart={isSectionStartRow(rows[index - 1], item)}
          register={registerRow(item.key)}
          onLayoutRow={remeasureOnLayout}
          highlight={highlightOf(item.key)}
          collapsedToSpacer={dragState !== null && dragState.collapseKey === item.key}
          hoverKeys={{
            ...rowHoverKeysOf(item, dragState !== null && dragState.rowKey === item.key),
            /* UX Round 17 (§194 ask 3): the lines read the finger's row +
             * half (DragState.line) — the target key still owns the drop. */
            insertHover: dragState?.line !== null && dragState?.line !== undefined && dragState.line.edge === "top" ? dragState.line.key : null,
            afterHover: dragState?.line !== null && dragState?.line !== undefined && dragState.line.edge === "bottom" ? dragState.line.key : null,
          }}
          t={t}
          readOnly={readOnly}
          dark={dark}
          copiedId={copiedId}
          onOpenRow={onOpenRow}
          onCopyRow={onCopyRow}
          onLongPressRow={onLongPressRow}
          onOpenSubfolder={setFolderCard}
          onToggle={toggle}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
      );
    },
    [rows, t, dragState, readOnly, dark, copiedId, registerRow, remeasureOnLayout, highlightOf, rowHoverKeysOf, onOpenRow, onCopyRow, onLongPressRow, toggle, onDragStart, onDragMove, onDragEnd],
  );

  /* The floating chip / the docked landing pill (v0.19.0): the dragged
   * row's name riding the finger on the NATIVE driver (chipX/chipY —
   * zero React renders per move), and when a landing resolves, the
   * chipDock interpolation slides + scales it into a pill docked at
   * the landing slot with the explicit label — "Before “X”" / "After
   * “X”" / "Into “Y”" / "To the top level" — the visual confirmation
   * of the final landing place. Free position (window coords): the chip is
   * CENTERED on the touch point and CHIP_LIFT (28dp) above it — the −28
   * v0.19.0 promised in a comment; UX Round 17 (§194 ask 3) made it
   * real, on short springs. */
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
   * the row's middle (an "Into"). §126 W3: the slot rect is
   * CONTENT-relative — the window dock adds the live scroll offset at
   * render (a discrete render, so a fresh scrollY read is exact). */
  const dockX = 16;
  const dockY =
    landing !== null
      ? landing.slotY +
        scrollY.current +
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
            /* UX Round 16 A1 (§171): the drag chip goes shadow-free —
             * the elevation dies; the z-order keeps riding zIndex + the
             * view order (the chip still floats over the tree while
             * dragging, on Android too). */
            zIndex: 50,
          }}
        >
          <Animated.View
            className="flex-row items-center gap-1.5 rounded-lg border border-brand bg-surface px-3 py-1.5 dark:border-brand dark:bg-surface-night"
            /* UX Round 17 (§194 ask 3): the chip's width feeds the grab
             * centering on the next move / arm. */
            onLayout={(event) => {
              const w = event.nativeEvent.layout.width;
              const grew = w !== chipWRef.current;
              chipWRef.current = w;
              /* The chip mounts AFTER the arm, so the first centering
               * waits for this measure: re-center on the last touch point
               * (the grab, or the latest move) while the chip runs free —
               * never while a landing has it docked (the dock owns it). */
              const st = dragRef.current;
              const point = lastPointRef.current;
              if (grew && st !== null && st.landing === null && point !== null) {
                Animated.spring(chipX, { toValue: point.x - w / 2, ...SPRING, useNativeDriver: true }).start();
              }
            }}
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
                <Text numberOfLines={1} className="text-tab font-medium text-brand dark:text-brand-night">
                  {landingLabel}
                </Text>
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      ) : null}
      <FlatList
        ref={listRef}
        /* §176 P1-6: a smaller render window — the default 21 keeps ~3 screens of rows
         *  mounted and re-rendering on every mutation; 9 holds the scroll smooth
         *  while bounding the per-mutation row work. */
        windowSize={9}
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        /* UX Round 17 (§194 ask 2): the reveal's measured-cell fallback (see
         * onRevealScrollFailed above). */
        onScrollToIndexFailed={onRevealScrollFailed}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        onLayout={(event) => {
          top.onLayout(event);
          perfMark("list-interactive");
        }}
        contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, { paddingBottom: 96 }, top.contentContainerStyle]}
        renderItem={renderItem}
        ListFooterComponent={
          dragState !== null ? (
            <View
              ref={registerRow("root-drop")}
              className={sc(`items-center justify-center rounded-lg border px-3 py-screen ${
                highlightOf("root-drop")
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-dashed border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`)}
            >
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {t.tree.rootDrop}
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          /* The 2026-12-26 artist commission (IL-01): the tree's plain
           * empty gains the vault art above the line. */
          <View className="flex-1 items-center justify-center gap-4 py-12">
            <EmptyIllustration name="all" />
            <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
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
        /* docs/picker/SPEC.md §9: the picker sheet stacks INSIDE this
         * Modal — Back closes it first (UX Round 17, §194 ask 4). */
        onRequestClose={() => {
          if (subfolderPickerOpen) {
            setSubfolderPickerOpen(false);
            return;
          }
          setSubfolderOf(null);
        }}
      >
        {/* §86: the carrier holds the dark class (an RN Modal is its own
         *  native root — descendant-scoped dark variants need it). */}
        <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night">
          <View className={sc("w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
            <Text className={sc("text-body font-semibold text-ink dark:text-ink-night")}>
              {subfolderOf !== null ? t.tree.newSubfolderTitle(subfolderOf.name) : ""}
            </Text>
            {/* UX Round 17 (§194 asks 4 + 8): the folder sheet carries the
             * editor's own pressable header tile — the xl tile inside its
             * bordered frame, the pencil badge, the hint line. Tapping it
             * opens the one picker (mode "both"); the pick rides the
             * create below. */}
            <View className="items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.iconPicker.pickTitle}
                onPress={() => setSubfolderPickerOpen(true)}
                className="relative min-h-16 min-w-16 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night"
              >
                <EntryTile kind="category" isSecret={false} icon={subfolderIcon} iconName={subfolderIconName} xl />
                <View
                  className="absolute bottom-1 end-1 h-5 w-5 items-center justify-center rounded-full bg-brand"
                  accessibilityElementsHidden
                >
                  <IcPencil className="h-3 w-3 text-onBrand" />
                </View>
              </Pressable>
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.editorFields.iconTapHint}</Text>
            </View>
            <TextInput
              accessibilityLabel={t.tree.subfolderPlaceholder}
              placeholder={t.tree.subfolderPlaceholder}
              value={subfolderName}
              onChangeText={setSubfolderName}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={createSubfolder}
              className={sc("min-h-12 rounded-lg border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night")}
            />
            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.tree.subfolderCancel}
                onPress={() => setSubfolderOf(null)}
                className={sc("min-h-touch items-center justify-center rounded-lg border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
              >
                <Text className={sc("text-body text-ink dark:text-ink-night")}>{t.tree.subfolderCancel}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.tree.subfolderCreate}
                onPress={createSubfolder}
                className={sc("min-h-touch items-center justify-center rounded-lg border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
              >
                <Text className={sc("text-body font-medium text-onBrand")}>{t.tree.subfolderCreate}</Text>
              </Pressable>
            </View>
            </View>
          </View>
        {/* docs/picker/SPEC.md §3: the ONE picker sheet — an absolute
         * overlay inside this Modal, over the (still mounted) form; the
         * pick hands the mark back (one mark at most — each side clears
         * the other) and the commit rides the create below. */}
        {subfolderPickerOpen ? (
          <IconPickerSheet
            mode="both"
            initialTab={subfolderIconName !== "" || subfolderIcon === "" ? "icon" : "emoji"}
            name={subfolderName}
            icon={subfolderIcon}
            iconName={subfolderIconName}
            onPick={(side, value) => {
              setSubfolderIconName(side === "icon" ? value : "");
              setSubfolderIcon(side === "emoji" ? value : "");
              setSubfolderPickerOpen(false);
            }}
            onRemove={() => {
              setSubfolderIcon("");
              setSubfolderIconName("");
              setSubfolderPickerOpen(false);
            }}
            onClose={() => setSubfolderPickerOpen(false)}
          />
        ) : null}
        </View>
      </Modal>
      {/* §127 row 2: the folder's action card — the desktop sidebar menu's
       *  rows (Import files… / New subfolder / Rename / Delete), mobile-shaped
       *  as the house centered card (the subfolder sheet's own look; New
       *  subfolder hands the target over to the §118 sheet, preserving that
       *  flow). M1: "Import files…" LEADS the card — the desktop right-click
       *  item's direct twin, reaching App's folder-import flow through the
       *  context; the card is already readOnly-gated (the long-press above),
       *  so the row needs no gate of its own. */}
      <Modal
        transparent
        animationType="fade"
        visible={folderCard !== null}
        onRequestClose={() => setFolderCard(null)}
      >
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <Pressable
            accessibilityLabel={t.quick.close}
            className="absolute inset-0 bg-scrim dark:bg-scrim-night"
            onPress={() => setFolderCard(null)}
          />
          <View className="flex-1 items-center justify-center px-8">
            <View className="w-full max-w-sm overflow-hidden rounded-xl border border-line bg-surface dark:border-line-night dark:bg-surface-night">
              {folderCard !== null ? (
                <>
                  {/* UX Round 17 (§194 ask 4): the header tile carries the
                   * folder's own mark, and EDIT LEADS the card (the pencil)
                   * — the editCategory sheet: the pressable tile, the name
                   * field, nothing else. Rename stays (the §118 flow). */}
                  <ActionCardHeader kind="category" isSecret={false} icon={folderCard.icon} iconName={folderCard.iconName} name={folderCard.name} />
                  <View className="pb-2">
                    {onEditCategory !== undefined ? (
                      <ActionRow
                        label={t.quick.actionEdit}
                        leading={<IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />}
                        onPress={() => {
                          const target = folderCard;
                          setFolderCard(null);
                          onEditCategory({ id: target.id, name: target.name });
                        }}
                      />
                    ) : null}
                    <ActionRow
                      leading={cardSlot}
                      label={t.folderImport.contextImportFiles}
                      onPress={() => {
                        const target = folderCard;
                        setFolderCard(null);
                        folderImport.start({ id: target.id, name: target.name });
                      }}
                    />
                    <ActionRow
                      leading={cardSlot}
                      label={t.folders.newSubfolder}
                      onPress={() => {
                        const target = folderCard;
                        setFolderCard(null);
                        setSubfolderName("");
                        setSubfolderIcon("");
                        setSubfolderIconName("");
                        setSubfolderOf(target);
                      }}
                    />
                    <ActionRow
                      leading={cardSlot}
                      label={t.folders.rename}
                      onPress={() => {
                        const target = folderCard;
                        setFolderCard(null);
                        setRenameValue(target.name);
                        setRenaming(target);
                      }}
                    />
                    <ActionRow
                      leading={cardSlot}
                      label={t.folders.delete}
                      destructive
                      onPress={() => {
                        setFolderCard(null);
                        setDeletingFolder(folderCard);
                      }}
                    />
                  </View>
                </>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
      {/* §127 row 2: the rename dialog — one prefilled TextInput + Rename,
       *  through renameCategory {id, name} (the subfolder sheet's shape). */}
      <Modal
        transparent
        animationType="fade"
        visible={renaming !== null}
        onRequestClose={() => setRenaming(null)}
      >
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <View className="flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night">
            <View className={sc("w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
              <Text className={sc("text-body font-semibold text-ink dark:text-ink-night")}>
                {t.folders.renameTitle}
              </Text>
              <TextInput
                accessibilityLabel={t.folders.renameTitle}
                value={renameValue}
                onChangeText={setRenameValue}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={renameFolder}
                className={sc("min-h-12 rounded-lg border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night")}
              />
              <View className="flex-row justify-end gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.tree.subfolderCancel}
                  onPress={() => setRenaming(null)}
                  className={sc("min-h-touch items-center justify-center rounded-lg border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                >
                  <Text className={sc("text-body text-ink dark:text-ink-night")}>
                    {t.tree.subfolderCancel}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.folders.rename}
                  onPress={renameFolder}
                  className={sc("min-h-touch items-center justify-center rounded-lg border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
                >
                  <Text className={sc("text-body font-medium text-onBrand")}>{t.folders.rename}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      {/* §127 row 2: the delete confirm — the desktop's sentence
       *  (subcategoriesMoveUp) + the with-subs toast rule at dispatch. */}
      {deletingFolder !== null ? (
        <ConfirmDialog
          dark={dark}
          title={t.folders.deleteTitle}
          cancelLabel={t.strings.editor.cancel}
          confirmLabel={t.folders.deleteConfirm}
          onCancel={() => setDeletingFolder(null)}
          onConfirm={deleteFolder}
        >
          <View className="gap-2">
            <Text className={sc("text-body text-ink dark:text-ink-night")}>
              {deletingFolder.name}
            </Text>
            <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
              {t.folders.deleteBody}
            </Text>
          </View>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
