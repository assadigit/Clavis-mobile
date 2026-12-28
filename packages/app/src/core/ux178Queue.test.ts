/**
 * §178 — the remaining UI/UX queue's pin suite (the v0.46.2 device report's
 * round, part II; the audit's Part II plans ride HANDOFF's late-II entry).
 * NODE-PURE source scans under the §110/D36 discipline (no
 * react-native imports in the suite; the composer's own import graph
 * carries react-native, so its behavior is pinned at the source seam —
 * the uxRound16 precedent). The CORE-side round-trips pin where the logic
 * is pure (the sanitizer's `mark` keeplist gain lives in
 * packages/core/src/store/richtext-sanitize.test.ts).
 *
 * The queue (the owner's order): U1 the rich-text selection-collapse fix ·
 * U2 the Eraser + the highlighter · U3 the align stack · U4 the icon grid's
 * 8-across balance + growth · U8 the uniform edit affordance.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function src(...parts: string[]): string {
  return readFileSync(join(...parts), "utf8");
}

describe("§178 U1 — the rich-text B/I/U selection-collapse fix", () => {
  it("the last non-collapsed selection is remembered in a ref at the selection event", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const lastRange = useRef<Caret | null>(null);");
    expect(rich).toContain(
      "lastRange.current = { block: i, start: sel.start, end: sel.end };",
    );
  });

  it("the remembered range is bounds-checked against the live block text before use", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const usableLastRange = (): Caret | null => {");
    expect(rich).toContain(
      "if (r.start < 0 || r.end <= r.start || r.end > blockText(b).length) return null;",
    );
  });

  it("the flag toggles fall back to the remembered range when the caret is collapsed/null (the Android toolbar tap's blur)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const effectiveRange: Caret | null =");
    expect(rich).toContain("? caret : usableLastRange();");
    expect(rich).toContain("const range = effectiveRange;");
    /* the old collapsed-only branch is gone: the toggle no longer reads
     * caret.end > caret.start as its ONLY range gate. */
    expect(rich).not.toContain(
      "if (focusBlock !== null && caret !== null && caret.end > caret.start) {",
    );
  });

  it("an external value re-parse clears the remembered range with the caret", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    const effect = rich.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[value\]\);/);
    expect(effect).not.toBeNull();
    expect(effect![0]).toContain("setCaret(null);");
    expect(effect![0]).toContain("lastRange.current = null;");
  });

  it("the pressed states follow the toggle's own effective range (the display previews what a tap does)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain(
      "? flagsAt(pressedBlock, effectiveRange.start, effectiveRange.end)\n      : activeFlags;",
    );
  });
});
