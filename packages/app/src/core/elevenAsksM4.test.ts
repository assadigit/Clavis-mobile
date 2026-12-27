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
import { hasFarsiScript } from "./farsiText";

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

describe("§139 A8 → UX16 A5 — the font rule RETIRED (the editor speaks the reading face)", () => {
  it("contentFontStyle is gone from the module and every seat (Vazirmatn always — AppTextInput's default)", () => {
    const helper = src("farsiText.ts");
    expect(helper).not.toContain("export function contentFontStyle");
    expect(helper).not.toContain("monospace");
    // the reading face is the wrapper's own default, not a per-seat style.
    const wrapper = src("../ui/AppText.tsx");
    expect(wrapper).toContain('const APP_FONT_FAMILY = "Vazirmatn"');
    for (const f of ["EditorSheet", "DocumentEditorSheet", "EnvPastePreview", "SharedView"]) {
      expect(src(`../ui/${f}.tsx`), f).not.toContain("contentFontStyle");
    }
  });
});

describe("§139 A8 → UX16 A5 — the wiring scans (every content seat rides the ONE face)", () => {
  it("no seat carries a per-input font override — the editor and the reading surfaces render the same family", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).not.toContain("fontFamily");
    expect(ui).not.toContain("style={MONO_STYLE}");
    expect(src("../ui/DocumentEditorSheet.tsx")).not.toContain("fontFamily");
    expect(src("../ui/EnvPastePreview.tsx")).not.toContain("fontFamily");
    expect(src("../ui/SharedView.tsx")).not.toContain("fontFamily");
  });
});
