/**
 * The M3 pins (the a11y/gates round — DECISIONS §167; the
 * m1SemanticTokens/m2SpacingComponents pattern): every gate the round
 * added is owned here so drift fails a vitest pin BY NAME, never by a
 * human remembering to run it.
 *
 *  1. §81 — the Android accessibilityRole whitelist, enforced as the
 *     rule's own words demand (a source scan over packages/app — the TS
 *     union cannot catch it); the M3 fix (the toolbar seat) pinned dead.
 *  2. lint:jsx — the 987.png bug class (a bare JSX comment in children
 *     position renders as visible text), the desktop's AST scanner
 *     ported; the vitest spawn owns it, not just an optional script run.
 *  3. The disabled-state floor (the D4 §189 lesson, ported): the five
 *     text-bearing seats ride the raised 0.7 dim (measured 2.06-3.13:1 at
 *     0.5 — three under even the filled-shape line; 0.7 holds ≥2.86:1,
 *     scripts/m3-disabled-dim.mjs carries the numbers); the CompactCopy
 *     glyph keeps its 0.40 (the non-text knob-class stance, recorded).
 *  4. D28 — the touch floors the round fixed (the four class-only seats
 *     + the two hitSlop seats: the tree's chevron + the native switch),
 *     each pinned at its source construction.
 *  5. The census vehicles — the gates' own scripts exist, carry both
 *     viewports, and the harness a11y seam patches (the RNW mapping that
 *     makes the decorative contract DOM-walkable) stay intact.
 *  6. The decorative half of the §159/§161 empty-state contract, pinned
 *     at the art seats (ElementsHidden + no-hide-descendants + contain +
 *     the theme STATE).
 *
 * Node-pure: every pin reads packages/* or harness/* source or spawns a
 * wired script.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── 1. §81 — the Android accessibilityRole whitelist ─────────────────── */

/** The Android ReactAccessibilityDelegate fixed set (§81, verbatim from the
 * v0.3.0 device report's stack trace). Any other value CRASHES at view
 * mount on the device — the TS union cannot catch it (RN types list/tab
 * as legal; Android's delegate throws for them). */
const ANDROID_WHITELIST = [
  "none", "button", "link", "search", "image", "keyboardkey", "text",
  "adjustable", "imagebutton", "header", "summary", "alert", "checkbox",
  "combobox", "menu", "menubar", "menuitem", "progressbar", "radio",
  "radiogroup", "scrollbar", "spinbutton", "switch", "tab", "tablist",
  "timer",
];

function walkTsx(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkTsx(p, out);
    else if (name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

describe("M3 — §81 the Android role whitelist (the crash class stays dead)", () => {
  it("every accessibilityRole in packages/app comes from the Android whitelist", () => {
    const files = walkTsx(join(__dirname, "../ui"));
    expect(files.length).toBeGreaterThan(30);
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/accessibilityRole="([a-z]+)"/g)) {
        if (!ANDROID_WHITELIST.includes(m[1]!)) offenders.push(`${file.split("/").pop()}: role="${m[1]}"`);
      }
    }
    expect(offenders, `illegal roles (Android crashes at mount): ${offenders.join(", ")}`).toEqual([]);
  });

  it("the M3 fix holds: the RichDocEditor's toolbar role is gone, its label stays", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    expect(rich).not.toContain('accessibilityRole="toolbar"');
    expect(rich).toContain("accessibilityLabel={t.richDoc.toolbarAria}");
  });

  it("the vocabulary is the six legal values the census recorded", () => {
    const found = new Set<string>();
    for (const file of walkTsx(join(__dirname, "../ui"))) {
      for (const m of readFileSync(file, "utf8").matchAll(/accessibilityRole="([a-z]+)"/g)) {
        found.add(m[1]!);
      }
    }
    expect([...found].sort()).toEqual(["alert", "button", "header", "radio", "radiogroup"]);
  });
});

/* ── 2. lint:jsx — the 987.png bug class stays dead ───────────────────── */

describe("M3 — lint:jsx (the bare JSX comment renders as visible text)", () => {
  it("the AST scanner runs clean over the shipped tree + the harness", () => {
    let out = "";
    try {
      out = execFileSync("node", [join(__dirname, "../../../../scripts/find-bare-jsx-comments.mjs")], {
        encoding: "utf8",
        timeout: 120000,
      });
    } catch (e) {
      throw new Error(
        `bare JSX comment found — a comment in children position renders as visible text:\n${(e as { stdout?: string }).stdout ?? ""}`,
      );
    }
    expect(out).toContain("no bare JSX-position comments found");
  });

  it("the gate is wired (package.json) so it never relies on a human", () => {
    const pkg = src("../../../../package.json");
    expect(pkg).toContain('"lint:jsx": "node scripts/find-bare-jsx-comments.mjs"');
  });
});

/* ── 3. the disabled-state floor (the D4 §189 lesson, ported) ──────────── */

describe("M3 — the disabled-dim floor (0.5 → 0.7 on the five text-bearing seats)", () => {
  it("the editors' Save CTAs ride the 0.7 dim (2.07:1 at 0.5 → 2.86:1/3.66:1 at 0.7)", () => {
    for (const file of ["../ui/EditorSheet.tsx", "../ui/DocumentEditorSheet.tsx"]) {
      const text = src(file);
      expect(text, file).toContain('canSave ? "" : "opacity-70"');
      expect(text, file).not.toContain('"opacity-50"');
    }
  });

  it("ConfirmDialog's confirm + SharedView's merge + VaultSwitcher's create ride the 0.7 dim", () => {
    expect(src("../ui/ConfirmDialog.tsx")).toContain('disabled ? "opacity-70" : ""');
    expect(src("../ui/SharedView.tsx")).toContain('disabled ? "opacity-70" : ""');
    expect(src("../ui/VaultSwitcher.tsx")).toContain('${busy ? "opacity-70" : ""}');
  });

  it("the CompactCopy glyph keeps its 0.40 (the non-text knob-class stance, recorded)", () => {
    const btn = src("../ui/CompactCopyButton.tsx");
    expect(btn).toContain('disabled ? "opacity-40" : ""');
    /* the state's other carriers: the border stays when disabled (UX16 A1
       retired the shadow — the shape no longer changes) + aria-disabled
       rides the disabled prop itself */
    expect(btn).toContain("disabled={disabled}");
    expect(btn).not.toContain("actionShadowStyle");
  });

  it("the measurement vehicle exists (the numbers are reproducible)", () => {
    const driver = src("../../../../scripts/m3-disabled-dim.mjs");
    expect(driver).toContain("over(T[fillTok], S, alpha)");
    expect(driver).toContain("const LINE = 3.0;");
  });
});

/* ── 4. D28 — the touch floors the round fixed ────────────────────────── */

describe("M3 — D28 touch floors (the five census findings, fixed)", () => {
  it("the vault chip's trigger rides the 44dp floor (was 94×28)", () => {
    expect(src("../ui/VaultSwitcher.tsx")).toContain('className="min-h-touch flex-row items-center gap-1.5 active:opacity-80"');
  });

  it("the group detail's add-member CTA is 48×48 (the redesign's raised floor; the fill rounded-control, border-free)", () => {
    expect(src("../ui/EntryDetail.tsx")).toContain('className="min-h-touch min-w-touch items-center justify-center rounded-control bg-brand px-3');
  });

  /* UX16 A2 (§171): the QuickSheet retired — its copy-group's 44×44 died
   * with the component; the family's surviving 44×44 copy boxes are the
   * member-row copy box (below) and EntryRow's tile (the M3 census rows). */
  it("the QuickSheet's copy-group died with the sheet (the module is gone)", () => {
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
  });

  it("the rich-doc ToolButtons carry the 44 floor in the BOX itself (§174 — the owner's ask 4: 48dp flex-1 boxes filling full-width rows; superseded UX16 A10's hitSlop-around-28dp form, which superseded the min-h-touch box)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME: the tool button's class list rides sc() (the sized seats scale); the intent — the 48dp-flex-1 full-width box, the floor IN the box — holds. */
    expect(rich).toContain("className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control border active:opacity-80");
    /* 48 ≥ 44: the floor is the visual box — the hitSlop seat retired. */
    expect(rich).not.toContain("hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}");
  });

  it("the tree's chevron slot IS the 48 floor now (redesign SPEC §4.1 re-aim — the hitSlop seam retired)", () => {
    const tree = src("../ui/TreeList.tsx");
    /* Redesign "Comfortable" (SPEC §4.1): the reserved chevron column grew
     * to the 48dp touch slot itself — the box is the floor, superseding the
     * hitSlop-around-24dp form (D28's raised floor, the same supersession
     * the rich-doc ToolButtons took in §178). The alignment convention
     * keeps its slot, wider. */
    expect(tree).toContain('className="min-h-touch w-touch items-center justify-center"');
    expect(tree).not.toContain("hitSlop={{ top: 0, bottom: 0, left: 10, right: 10 }}");
  });

  it("TokenSwitch carries the hitSlop that guarantees 44×44 around the native box", () => {
    expect(src("../ui/TokenSwitch.tsx")).toContain('hitSlop={{ top: 12, bottom: 12, left: 2, right: 2 }}');
  });

  it("the shared chip YIELDS before the name dies (the D5 §190 lesson, ported — the VLM round's genuine find)", () => {
    const row = src("../ui/EntryRow.tsx");
    /* the chip shrinks gracefully: min-w-0 + shrink + hidden, its label
       truncates (numberOfLines) — the name keeps its identity */
    expect(row).toContain('className="min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5');
    const chip = row.slice(row.indexOf("min-w-0 shrink flex-row"));
    const chipText = chip.slice(0, chip.indexOf("</Text>"));
    expect(chipText).toContain("numberOfLines={1}");
  });

  it("the rich-doc composer's block rows carry the hitSlop that reaches 48 (28 + 20 — the redesign's raised floor, Phase 1's remainder re-aim of the 44 seat)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    expect(rich).toContain('hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}');
    /* the visual rhythm never moved: the idle row and the focused input
       stay min-h-7 (focus never jumps the layout) */
    expect(rich).toContain('className="min-h-7 flex-1"');
    expect(rich).toContain("min-h-7 flex-1 items-start py-0 text-left");
  });

  it("the census vehicle walks BOTH viewports", () => {
    const census = src("../../../../scripts/m3-touch-targets.mjs");
    expect(census).toContain("[390, 844]");
    expect(census).toContain("[360, 740]");
  });
});

/* ── 5. the census vehicles + the harness a11y seam ───────────────────── */

describe("M3 — the census vehicles + the harness a11y seam", () => {
  it("the label/role census exists and carries the §81 vocabulary", () => {
    const census = src("../../../../scripts/m3-a11y-census.mjs");
    expect(census).toContain('"button", "heading", "alert", "radio", "radiogroup"');
    /* the RNW Modal internals stay excluded from the app-role check by name */
    expect(census).toContain('const RNW_MODAL_INTERNAL = new Set(["presentation", "dialog"])');
  });

  it("the dynamic-type vehicle walks 1.3× and 1.5×", () => {
    const walk = src("../../../../scripts/m3-dynamic-type.mjs");
    expect(walk).toContain("1.0, 1.3, 1.5");
  });

  it("the harness a11y seam: the RN decorative props reach the DOM as aria-hidden", () => {
    const fwd = src("../../../../harness/src/stubs/rnw-forwardedProps.ts");
    expect(fwd).toContain("accessibilityElementsHidden: true");
    expect(fwd).toContain("importantForAccessibility: true");
    const dom = src("../../../../harness/src/stubs/rnw-createDOMProps.ts");
    expect(dom).toContain('domProps["aria-hidden"] = true');
  });

  it("the REAL shared stage + the tabbar stage exist (the M2 placeholder finding stays fixed)", () => {
    const main = src("../../../../harness/src/main.tsx");
    expect(main).toContain('STAGE === "shared"');
    expect(main).toContain('STAGE === "tabbar"');
    expect(main).toContain("import { SharedView }");
    /* the harness never ships: no app module imports from harness/ */
    const appFiles = walkTsx(join(__dirname, "../ui"));
    for (const file of appFiles) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/from ["'].*harness\//);
    }
  });
});

/* ── 6. the §159/§161 empty-state contract, decorative half ────────────── */

describe("M3 — the empty-state art stays decorative (the §159/§161 contract)", () => {
  it("EmptyIllustration: hidden + contain + the theme STATE (useColorScheme)", () => {
    const art = src("../ui/EmptyIllustration.tsx");
    expect(art).toContain("accessibilityElementsHidden");
    expect(art).toContain('importantForAccessibility="no-hide-descendants"');
    expect(art).toContain('resizeMode: "contain"');
    expect(art).toContain("useColorScheme()");
  });

  it("the hero + the art seats render no text of their own (the words live in the seats, not the art)", () => {
    const art = src("../ui/EmptyIllustration.tsx");
    /* the components render Image only — no <Text> inside the art file */
    expect(art).not.toContain("<AppText");
    expect(art).not.toContain("<Text");
  });
});
