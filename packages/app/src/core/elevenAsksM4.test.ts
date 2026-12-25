/**
 * The eleven asks A8 pins — the rune-wise Vazirmatn rule:
 *
 * - hasFarsiScript: Farsi letters count (both blocks + presentation
 *   forms), Farsi DIGITS count (they live in the Arabic block), ZWNJ
 *   alone does NOT (a joiner, not script), Latin/mixed picks by content.
 * - contentFontStyle: Vazirmatn the moment Farsi script is present, the
 *   monospace Latin voice otherwise (the secret/key voice survives).
 * - The wiring scans: every content seat calls contentFontStyle on its
 *   LIVE text (EditorSheet value/env/doc/field-value, DocumentEditorSheet
 *   draft, EnvPastePreview keys, SharedView masked line); the dead
 *   MONO_STYLE consts are gone.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contentFontStyle, hasFarsiScript } from "./farsiText";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

describe("§139 A8 — hasFarsiScript (the rune-wise predicate)", () => {
  it("Farsi letters count, in both alphabets' cases", () => {
    expect(hasFarsiScript("کد پستی")).toBe(true);
    expect(hasFarsiScript("سلام")).toBe(true);
    expect(hasFarsiScript("دیدن")).toBe(true); // the Persian-specific letters
  });
  it("Farsi digits count (they live inside the Arabic block)", () => {
    expect(hasFarsiScript("۱۲۳۴۵")).toBe(true);
  });
  it("ZWNJ alone does NOT count — a joiner is not script", () => {
    expect(hasFarsiScript("\u200c")).toBe(false);
    expect(hasFarsiScript("می\u200cخواهم")).toBe(true); // but the letters around it do
  });
  it("Latin and empty never count; mixed picks by content", () => {
    expect(hasFarsiScript("")).toBe(false);
    expect(hasFarsiScript("ghp_12345")).toBe(false);
    expect(hasFarsiScript("the code is کد")).toBe(true);
  });
});

describe("§139 A8 — contentFontStyle (the per-input font pick)", () => {
  it("Farsi content renders Vazirmatn; Latin keeps the mono voice", () => {
    expect(contentFontStyle("کد پستی من").fontFamily).toBe("Vazirmatn");
    expect(contentFontStyle("ghp_secret_value").fontFamily).toBe("monospace");
  });
  it("the pick is LIVE-text derived (empty starts mono, Farsi typing re-faces)", () => {
    expect(contentFontStyle("").fontFamily).toBe("monospace");
    expect(contentFontStyle("۴۶۵۶۷۵۷").fontFamily).toBe("Vazirmatn");
  });
});

describe("§139 A8 — the wiring scans (every content seat)", () => {
  it("EditorSheet: the value/env/doc/field-value seats call contentFontStyle on the live text", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).toContain("style={contentFontStyle(value)}");
    expect(ui).toContain("style={contentFontStyle(envText)}");
    expect(ui).toContain("style={contentFontStyle(docText)}");
    expect(ui).toContain("style={contentFontStyle(f.value)}");
    expect(ui).not.toContain("style={MONO_STYLE}");
  });
  it("DocumentEditorSheet: the draft seat; EnvPastePreview: the key chips; SharedView: the masked line", () => {
    expect(src("../ui/DocumentEditorSheet.tsx")).toContain("style={contentFontStyle(draft)}");
    expect(src("../ui/EnvPastePreview.tsx")).toContain("style={contentFontStyle(c.key)}");
    expect(src("../ui/SharedView.tsx")).toContain("contentFontStyle(maskFromLast4(cluster.valueLast4))");
  });
});
