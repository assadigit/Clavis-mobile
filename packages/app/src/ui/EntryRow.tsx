/**
 * One Library entry row — extracted from LibraryHome (v0.15.0, §118) so the
 * flat query list and the tree render the SAME row anatomy: the desktop's
 * anatomy (EntryTile, name + meta, pin, the copy glyph — §111.4), long-press
 * opens the action card (§111.5).
 *
 * The tree hooks (§118): `leading` renders the tree's leading cluster (the
 * drag grip + the disclosure chevron) before the tile, `padLeft` indents the
 * row by its tree depth, `highlight` marks a live drop target (the chip
 * selected-state recipe — brand border + brandSoft fill), and `dimmed`
 * dims the row being dragged. Absent everywhere → the flat list row,
 * byte-identical to v0.14.0's rendering.
 *
 * UX Round 16 A7 (§171): the list-row star RETIRES (the owner's ask —
 * the rows show title/meta/tile/copy only; the Favorites tab itself keeps
 * working: it IS the pinned filter, its rows just carry no star glyph).
 * The detail page's star is the one toggle (§111.5's long-press Favorite
 * action stays too — the write paths are untouched).
 */

import { memo, useMemo } from "react";
import { Pressable, View } from "react-native";
import type { ReactNode } from "react";
import { AppText as Text } from "./AppText";
import type { LibraryRow } from "../core/libraryModel";
import type { MatchRange, RowMatchInfo } from "../core/searchMatch";
import { CopyGlyph, EntryTile, PinGlyph } from "./TypeGlyph";
import { IcCheck } from "./icons";
import { useStrings } from "../strings";
import { shapeDigits } from "../core/farsiDigits";
import { useSc } from "../core/uiScale";

/**
 * The eleven asks A6 — the accent render: paints [start, end) RUNE ranges
 * as brand-colored spans (the desktop's HighlightText — ranges, never
 * string splicing, so an accent can never split a surrogate pair; the
 * Farsi glyphs and emoji ride exactly). `numberOfLines` truncation keeps
 * the row's single-line budget; a11y reads the WHOLE text (the accents
 * are visual only — accessibilityLabel carries the plain text).
 */
export function HighlightText({
  text,
  ranges,
  numberOfLines,
  className,
}: {
  text: string;
  ranges: ReadonlyArray<MatchRange>;
  numberOfLines?: number;
  className?: string;
}) {
  if (ranges.length === 0) {
    return (
      <Text numberOfLines={numberOfLines} className={className}>
        {text}
      </Text>
    );
  }
  const runes = [...text];
  const spans: Array<{ text: string; hit: boolean }> = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start < at || r.end > runes.length || r.end <= r.start) {
      continue; // malformed — dropped, never rendered (the desktop's rule)
    }
    if (r.start > at) {
      spans.push({ text: runes.slice(at, r.start).join(""), hit: false });
    }
    spans.push({ text: runes.slice(r.start, r.end).join(""), hit: true });
    at = r.end;
  }
  if (at < runes.length) {
    spans.push({ text: runes.slice(at).join(""), hit: false });
  }
  return (
    <Text numberOfLines={numberOfLines} className={className}>
      {spans.map((s, i) =>
        s.hit ? (
          <Text key={i} className="font-semibold text-brand dark:text-brandNight">
            {s.text}
          </Text>
        ) : (
          <Text key={i}>{s.text}</Text>
        ),
      )}
    </Text>
  );
}

/* §174 (the v0.46.0 device report's visual lag): the row is MEMOIZED —
 * every parent render (a toast landing, the action card, the drag state,
 * the copied-id beat) re-rendered ALL mounted rows before; with memo the
 * re-render touches only the rows whose own props changed. The query
 * list's rows re-render while typing (the match info changes) — that is
 * the search's own honest cost, not a parent's. */
export const EntryRow = memo(function EntryRow({
  row,
  copied,
  onOpen,
  onCopy,
  onLongPress,
  leading,
  padLeft,
  highlight,
  dimmed,
  match,
  inOwnFolder,
  pinnedMark,
}: {
  row: LibraryRow;
  copied: boolean;
  /* §174: the row's own verbs take the ROW — consumers hand stable
   * callbacks straight through (no per-row closures), so the memoized
   * row re-renders only when its own facts change. */
  onOpen: (row: LibraryRow) => void;
  onCopy: (row: LibraryRow) => void;
  onLongPress: (row: LibraryRow) => void;
  /** §118: the tree's leading cluster (grip + chevron), before the tile. */
  leading?: ReactNode;
  /** §118: the tree depth's indent (dp; 0 = the flat row). */
  padLeft?: number;
  /** §118: a live drag-and-drop target — the chip selected recipe. */
  highlight?: boolean;
  /** §118: the row being dragged. */
  dimmed?: boolean;
  /** The eleven asks A6: the query's per-row match info (the name accent +
   *  the snippet second line / the neutral secret label). Undefined =
   *  the tree / the empty-query rows render exactly as before. */
  match?: RowMatchInfo;
  /** Redesign "Comfortable" (SPEC §4.2): the Home tree passes true for rows
   *  under their own folder — the details line drops the folder name, the
   *  key and the character count, keeping the line count + the value
   *  preview. Recent / Favorites / search (no prop) keep the full meta. */
  inOwnFolder?: boolean;
  /** UX Round 17 (§194 ask 5): the pin mark on pinned rows of the MAIN
   *  view (the tree + the query list) — a brand pin beside the name, a
   *  MARK never a toggle (the §171 rule stays: the detail star and the
   *  long-press card own the verb; Favorites/Recent pass no prop). */
  pinnedMark?: boolean;
}) {
  const sc = useSc();
  const t = useStrings();

  // The meta line — desktop row anatomy (entry-list-row.tsx), mobile-voiced:
  // items show their key label + masked hint; groups show member counts or
  // document stats; everyone shows their category when set.
  // Redesign "Comfortable" (SPEC §4.2): under its own folder (the Home tree)
  // the line drops the folder name, the key and the character count — it
  // keeps the line count (groups' docLines; items' derived valueLines, the
  // owner-nod 2 derivation) and the value preview below.
  const meta = useMemo(() => {
    const parts: string[] = [];
    if (row.kind === "group") {
      if (row.isDocument) {
        parts.push(
          inOwnFolder === true
            ? t.tree.lineCount(row.docLines ?? 0)
            : t.strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0),
        );
      } else {
        parts.push(t.library.memberCount(row.memberCount ?? 0));
      }
    } else if (inOwnFolder === true) {
      if (row.valueLines > 0) {
        parts.push(t.tree.lineCount(row.valueLines));
      }
    } else if (row.key !== "") {
      parts.push(row.key);
    }
    if (inOwnFolder !== true && row.categoryName !== "") {
      parts.push(row.categoryName);
    }
    return parts.join(" · ");
  }, [row, inOwnFolder, t]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.name}
      onPress={() => onOpen(row)}
      onLongPress={() => onLongPress(row)}
      className={sc(`min-h-row flex-row items-center gap-3 rounded-card border px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night ${
        highlight
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface"
      }`)}
      /* §120: paddingStart — the row's lead-in indent follows the layout
       * direction (the tree's depth indent, mirrored under RTL). */
      style={padLeft ? { paddingStart: padLeft } : undefined}
    >
      {leading}
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} iconName={row.iconName} />
      <View className="min-w-0 flex-1 gap-1" style={dimmed ? { opacity: 0.6 } : undefined}>
        <View className="flex-row items-center gap-1.5">
          {match === undefined ? (
            <Text numberOfLines={1} className={sc("flex-shrink text-row text-ink dark:text-ink-night")}>
              {row.name}
            </Text>
          ) : (
            /* The eleven asks A6: the name accent (the query's ranges). */
            <HighlightText
              text={row.name}
              ranges={match.nameRanges}
              numberOfLines={1}
              className={sc("flex-shrink text-row text-ink dark:text-ink-night")}
            />
          )}
          {row.shared ? (
            /* M3 (the D5 §190 lesson, ported — the VLM round's genuine
             * find on the phone too): the chip YIELDS before the name
             * dies. At the fa/360 lanes the chip's never-yield box (71px)
             * + the name's shrink starved the title to a 51px sliver
             * (measured: name w=51 wanting 135, present since the shared
             * rows shipped). The chip now shrinks gracefully — its label
             * truncates inside a min-w-0 + hidden box — and the name
             * keeps its identity (the desktop's own fix, class-only). */
            <View className="min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5 dark:border-line-night">
              <Text numberOfLines={1} className="text-tab text-ink-muted dark:text-ink-muted-night">
                {t.strings.shared.tab}
              </Text>
            </View>
          ) : null}
          {/* UX Round 17 (§194 ask 5): the pin mark — the brand pin after
           * the name on a pinned row (the §171 star never returns: this
           * is a mark of state, not a button). */}
          {pinnedMark === true ? <PinGlyph active /> : null}
        </View>
        <Text numberOfLines={1} className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
          {meta}
          {/* §59 + §139 A4 (the flip): the row preview honors the per-item
           * visibility level — a full item shows its value (the envelope
           * exception — state carries it), and under the A4 flip ABSENT
           * visibility reads full ("by default nothing is secret"), so the
           * ladder's default arm shows the value too; a partial shows the
           * dots + gated hint even when non-secret; the spelled "masked"
           * level keeps today's redacted meta (the one way back). */}
          {row.kind === "item"
            ? row.visibility === "masked"
              ? row.valueLast4 !== ""
                ? ` · ••••• ${row.valueLast4}`
                : ""
              : row.visibility === "partial"
                ? row.valueLast4 !== ""
                  ? ` · ••••• ${row.valueLast4}`
                  : ` · •••••`
                : row.visibility === "full" || row.visibility === ""
                  ? meta !== ""
                    /* A9: the display shape rides the row's own value
                     * preview (content-bearing; the rune gate leaves the
                     * masked fragments untouched). */
                    ? ` · ${shapeDigits(row.value)}`
                    : shapeDigits(row.value)
                  : ""
              : ""}
        </Text>
        {/* The eleven asks A6: the match second line — the bounded,
         * word-boundary snippet with the keyword accented (the desktop's
         * two-line row), or the NEUTRAL label for a secret/redacted hit
         * (the W2 amendment's ceiling — the matched text never renders).
         * Absent match → the row stays two-line exactly as today. */}
        {match !== undefined && match.secretHit ? (
          <Text numberOfLines={1} className={sc("text-detail font-medium text-ink-muted dark:text-ink-muted-night")}>
            {t.quick.matchedInSecret}
          </Text>
        ) : match !== undefined && match.snippet !== null ? (
          <HighlightText
            /* A9: the display shape rides the snippet line (rune-count-
             * preserving, so the accent ranges stay valid). */
            text={shapeDigits(match.snippet)}
            ranges={match.snippetRanges}
            numberOfLines={1}
            className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}
          />
        ) : null}
      </View>
      {/* Redesign "Comfortable" (SPEC §4.1, reorder mode): the copy button
       * used to hide while the drag handles showed. The ui-scale round
       * (SPEC §7, Fix D) retired reorder mode with its whole purpose
       * (handle visibility) — the row Copy stays always, on every row. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? t.strings.copy.label : t.detail.copyAction}
        onPress={() => onCopy(row)}
        /* Redesign "Comfortable" (SPEC §4.2): the row Copy — a 48 square
         * in the soft brand fill (brandSoft), border-free, the 22dp
         * glyph, the ✓ in the success colour. UX Round 16 A1 (§171)
         * stays true: shadow-free, the flat language. */
        className="h-touch w-touch items-center justify-center rounded-control bg-brandSoft active:opacity-80 dark:bg-brandSoft-night"
      >
        {copied ? (
          <IcCheck
            className={sc("h-glyph w-glyph text-success dark:text-success-night")}
            accessibilityElementsHidden
          />
        ) : (
          /* A1: the glyph steps to the family's large size — the affordance
           * reads prominent at the same 48dp box (the platform rule already
           * met; the box never grows). */
          <CopyGlyph large />
        )}
      </Pressable>
    </Pressable>
  );
});
