/**
 * §89 suite — the top-alignment guard, node-pure under the D36 discipline:
 * it reads SOURCE (no React Native imports) and pins the invariant the
 * v0.11.0 device report broke.
 *
 * The report: "Align from the top, not center, show items aligned from
 * top default." — measured off the screenshot, the single live row under
 * the Credentials chip sat centered in the scroll frame (a ~790px void
 * above, ~890px below) although the FlatList carried §88's flexGrow +
 * justifyContent:"flex-start" contentContainerStyle. §88 pinned the
 * justify but never guaranteed the container was TALL: on the New
 * Architecture the scroll content's flexGrow resolves against indefinite
 * main-axis space, a short container stays content-sized, and the
 * platform is free to float it mid-frame. §89's fix is measured — the
 * frame's own height, captured by onLayout, returned as the content
 * container's minHeight (useTopAlignedScroll) — and it applies to EVERY
 * vertical scroller in the app, not just the one the report screenshotted.
 *
 * The invariant this suite pins: every VERTICAL `<ScrollView`/`<FlatList`
 * opening tag in the app source wires BOTH halves of the hook —
 * `onLayout={top.onLayout}` (the frame measurement) and
 * `top.contentContainerStyle` (the measured minHeight + the §88 justify) —
 * on the SAME element. The two horizontal chip scrollers (§86's
 * height-bounded pill rows) are exempt: their main axis runs sideways and
 * their cross axis is a set height, so mid-frame floating cannot occur.
 *
 * A new vertical list added with only the §88 pattern (a bare flexGrow in
 * its contentContainerStyle, no measurement) fails this suite at the
 * gate — the exact regression the v0.11.0 report documented.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** One scroller opening tag found in the app source. */
interface Scroller {
  file: string;
  line: number;
  /** "ScrollView" | "FlatList" — the element name. */
  kind: string;
  /** The full opening-tag text (attributes included, brace groups kept whole). */
  tag: string;
  /** The three source lines above the tag (the §89 marker's window). */
  before: string;
}

/**
 * Extract the opening tag that starts at `start`: scan forward, skipping
 * `{...}` brace groups (arrow-function props contain `=>` — a naive
 * stop-at-first-`>` would truncate inside them), until the `>` that closes
 * the tag at depth zero. String literals containing `>` are not used in
 * this codebase's scroller tags; this is a guard, not a parser.
 */
function openingTagEnd(source: string, start: number): number {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const ch = source[i]!;
    if (ch === "{") depth++;
    else if (ch === "}") depth = Math.max(0, depth - 1);
    else if (ch === ">" && depth === 0) return i + 1;
  }
  return start;
}

/** Every `<ScrollView`/`<FlatList` opening tag across the app source. */
function findScrollers(dir: string): Scroller[] {
  const found: Scroller[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...findScrollers(full));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry) || entry.endsWith(".test.ts")) {
      continue;
    }
    const source = readFileSync(full, "utf8");
    // Line-offset table so a character index maps back to a line number.
    const lineStarts: number[] = [0];
    for (let i = 0; i < source.length; i++) {
      if (source[i] === "\n") lineStarts.push(i + 1);
    }
    const lineOf = (index: number): number => {
      let lo = 0;
      let hi = lineStarts.length - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (lineStarts[mid]! <= index) lo = mid;
        else hi = mid - 1;
      }
      return lo + 1;
    };
    for (const kind of ["ScrollView", "FlatList"]) {
      let at = source.indexOf(`<${kind}`);
      while (at !== -1) {
        // `<ScrollView.Context.Consumer>` and friends are not elements
        // we render content into — require whitespace or `>` right after.
        const next = source[at + 1 + kind.length] ?? ">";
        if (next === " " || next === "\n" || next === "\t" || next === ">" || next === "\r") {
          const end = openingTagEnd(source, at);
          const line = lineOf(at);
          found.push({
            file: full,
            line,
            kind,
            tag: source.slice(at, end),
            /* The 3 lines above the tag — the window the §89 content-
               bounded marker must sit in (check-tokens' markerNearby
               precedent, the ui-scale round). */
            before: [1, 2, 3]
              .map((k) => source.split("\n")[line - 1 - k] ?? "")
              .join("\n"),
          });
        }
        at = source.indexOf(`<${kind}`, at + 1);
      }
    }
  }
  // Report in source order per file for readable failure output.
  return found.sort((a, b) => (a.file === b.file ? a.line - b.line : a.file.localeCompare(b.file)));
}

describe("every vertical scroller pins its content from the top (§89)", () => {
  // One pass over packages/app/src — the ui folder holds every scroller.
  const scrollers = findScrollers(join(__dirname, "..", "ui"));

  it("the scrollers exist (the guard must not go silent)", () => {
    // 10 today: the library list + the detail shell + Settings + the editor
    // body + the category pane + the emoji grid + the Quick sheet's list
    // (vertical — §16, Roadmap Phase 1) + the Trash view's list (§112,
    // Roadmap Phase 2), plus the two horizontal chip rows (LibraryHome,
    // EmojiPicker tabs).
    expect(scrollers.length).toBeGreaterThanOrEqual(10);
  });

  it("every vertical ScrollView/FlatList wires the measured top-pin (onLayout + top.contentContainerStyle)", () => {
    const offenders: Scroller[] = [];
    for (const scroller of scrollers) {
      // The horizontal chip rows are exempt (§86's height-bounded pills —
      // sideways main axis, set cross-axis height, nothing can float).
      if (/\bhorizontal\b/.test(scroller.tag)) {
        continue;
      }
      // §89's wiring, in either form: the direct handler
      // (`onLayout={top.onLayout}`) or the §100 wrapper that layers the D53
      // list-interactive mark on the SAME element
      // (`onLayout={(event…) => { top.onLayout(event); … }}` — the Library
      // FlatList). Both must pair with the measured style below.
      const wired =
        (/onLayout=\{top\.onLayout\}/.test(scroller.tag) ||
          /onLayout=\{\(event[^)]*\)\s*=>\s*\{\s*top\.onLayout\(event\);/.test(
            scroller.tag,
          )) &&
        scroller.tag.includes("top.contentContainerStyle");
      if (!wired) {
        offenders.push(scroller);
      }
    }
    for (const offender of offenders) {
      console.error(
        `§89 vertical scroller without the measured top-pin: ` +
          `${offender.file}:${offender.line} (<${offender.kind}> — wire ` +
          `useTopAlignedScroll: onLayout={top.onLayout} + ` +
          `contentContainerStyle including top.contentContainerStyle)`,
      );
    }
    expect(offenders).toEqual([]);
  });

  it("the horizontal exemption is not a loophole — every exempted tag is actually horizontal", () => {
    // If a tag claims the exemption it must carry the horizontal prop in
    // the tag body AND one of the two §89 arms: a set cross-axis height
    // (§86's chip discipline — the pill rows), or the CONTENT-BOUNDED
    // marker within the three lines above the tag with NO stretch in the
    // tag itself (the M2 Markdown seats — the fenced code card and the
    // table grid: their cross axis must GROW with the wrapped content, so
    // a fixed height would clip it; the marker is the check-tokens
    // "ui-scale: consumed via sc()" precedent, and the stretch ban is the
    // actual §89 guarantee — a scroller that neither stretches (no
    // flexGrow/flex-1) nor floats cannot pull its content mid-frame).
    // A tag that claims neither arm, or claims the marker while
    // stretching, is a cheater.
    const cheaters = scrollers.filter((scroller) => {
      if (!/\bhorizontal\b/.test(scroller.tag)) return false;
      if (/height:\s*\d/.test(scroller.tag)) return false;
      if (
        scroller.before.includes("§89: content-bounded horizontal scroller") &&
        !/flexGrow|flex-1/.test(scroller.tag)
      ) {
        return false;
      }
      return true;
    });
    for (const cheater of cheaters) {
      console.error(
        `§89 horizontal exemption without a set height: ${cheater.file}:${cheater.line}`,
      );
    }
    expect(cheaters).toEqual([]);
  });

  it("the hook itself still returns the §89 contract (flexGrow + minHeight + flex-start)", () => {
    // The measured style is the load-bearing fix — pin its three parts so
    // a refactor cannot quietly drop the minHeight or the §88 justify.
    const hook = readFileSync(join(__dirname, "..", "ui", "useTopAlignedScroll.ts"), "utf8");
    expect(hook).toContain("minHeight: frameHeight");
    expect(hook).toContain("flexGrow: 1");
    expect(hook).toContain('justifyContent: "flex-start"');
    // And the measurement is floored (fractional pixel densities) and
    // same-value events must not loop (setState's bail-out expression).
    expect(hook).toContain("Math.floor(event.nativeEvent.layout.height)");
    expect(hook).toContain("previous === height ? previous : height");
  });
});
