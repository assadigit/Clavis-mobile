/**
 * §135 — the app half's own suite (the iconName catch-up round's M2),
 * NODE-PURE under the §110 discipline (no react-native imports — the
 * fa-seam expo-secure-store precedent mocks the ONE native seam the pack
 * rides, react-native-svg, which the lucide deep modules import at module
 * scope): the pack's curation invariants, the render gate, the EntryTile
 * chain's wiring, every row consumer, the picker chrome, the editor's
 * draft + save seams, and the seeded strings. What a device render would
 * show is asserted at the seam; the harness + the device checklist carry
 * the visual check.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

/* The lucide deep modules import react-native-svg at module scope — the
 * node-pure suite mocks the native seam (the fa-seam precedent). */
vi.mock("react-native-svg", () => ({ Svg: () => null }));

import { ICON_CATEGORIES, ICON_NAME_SET, resolveIconComponent } from "../ui/icon-pack";
import {
  createDraft,
  groupEditDraft,
  isDraftDirty,
  itemEditDraft,
  type EditSource,
} from "./editorGuard";
import { appStringsFor } from "../strings";

function src(...parts: string[]): string {
  return readFileSync(join(...parts), "utf8");
}

const row = (over: Partial<EditSource> = {}): EditSource => ({
  name: "GitHub token",
  icon: "",
  iconName: "",
  key: "GITHUB_TOKEN",
  categoryId: "cat-1",
  tags: ["deploy"],
  isSecret: true,
  pinned: false,
  note: "",
  visibility: "",
  ...over,
});

describe("§135 the pack (the desktop's 142 grown §178 U4 to 176 — every category a full 8-across multiple)", () => {
  it("ten categories, 176 names, every name in exactly one home", () => {
    expect(ICON_CATEGORIES.length).toBe(10);
    const seen = new Map<string, string>();
    for (const c of ICON_CATEGORIES) {
      for (const n of c.icons) {
        expect(seen.has(n)).toBe(false); // one icon, one home
        seen.set(n, c.id);
      }
    }
    expect(seen.size).toBe(176);
    expect(ICON_NAME_SET.size).toBe(176);
  });

  it("the category sizes: every category a full 8-across multiple (§178 U4 re-aim BY NAME — the §138 discipline)", () => {
    /* §178 U4 (superseding §135's parity pin, recorded): the owner called
     * the pack "incomplete" and the six-across rows ragged (16 food icons
     * → 6/6/4); the picker went 8-across (the emoji picker's own density)
     * and every category grew to a multiple of 8 — food and tech 24 (three
     * full rows), the rest 16 (two full rows). The desktop's own table is
     * the base (142, its order and seats kept); the 34 added names are
     * the phone's own everyday picks, validated by the generator against
     * the installed dist — a name the desktop's pack lacks renders there
     * through the stray-name fallback chain (the mark interop-caveat
     * class). */
    const sizes = Object.fromEntries(ICON_CATEGORIES.map((c) => [c.id, c.icons.length]));
    expect(sizes).toEqual({
      food: 24,
      tech: 24,
      work: 16,
      home: 16,
      travel: 16,
      money: 16,
      people: 16,
      nature: 16,
      health: 16,
      symbols: 16,
    });
    for (const c of ICON_CATEGORIES) {
      expect(c.icons.length % 8, `${c.id} a full 8-across multiple`).toBe(0);
    }
  });

  it("the gate: pack names resolve, stray/empty/absent names never do", () => {
    expect(resolveIconComponent("Utensils")).toBeDefined();
    expect(resolveIconComponent("Github")).toBeDefined();
    expect(resolveIconComponent("NotALucideName")).toBeUndefined();
    expect(resolveIconComponent("")).toBeUndefined();
    expect(resolveIconComponent(undefined)).toBeUndefined();
    // The set agrees with the resolver on both sides of the gate.
    expect(ICON_NAME_SET.has("Utensils")).toBe(true);
    expect(ICON_NAME_SET.has("NotALucideName")).toBe(false);
  });
});

describe("§135 the render chain (EntryTile: iconName → emoji → type glyph)", () => {
  const typeGlyph = src("packages/app/src/ui/TypeGlyph.tsx");

  it("EntryTile carries the iconName prop and gates it through resolveIconGlyph", () => {
    expect(typeGlyph).toContain("iconName?: string");
    expect(typeGlyph).toContain("const mark = resolveIconGlyph(iconName);");
  });

  it("the chain order: the pack mark FIRST, then the §88 emoji, then the type glyph", () => {
    const markAt = typeGlyph.indexOf("mark !== undefined ?");
    const emojiAt = typeGlyph.indexOf("icon !== undefined && icon !== \"\"");
    /* 2027-01-01 re-aim: the last step carries the xl tier (the detail
     * header's grown tile); the ORDER itself is unchanged. */
    const glyphAt = typeGlyph.indexOf("<TypeGlyph kind={glyph} large={large} xl={xl} />");
    expect(markAt).toBeGreaterThanOrEqual(0);
    expect(emojiAt).toBeGreaterThan(markAt);
    expect(glyphAt).toBeGreaterThan(emojiAt);
  });

  it("every EntryTile consumer that passes an icon passes iconName (the wiring scan)", () => {
    /* UX16 A2 (§171): QuickSheet.tsx left the list with its retirement
     * (the sheet's rows died with the component — the surviving consumers
     * carry the chain). */
    const consumers = [
      "packages/app/src/ui/EntryRow.tsx",
      "packages/app/src/ui/TrashView.tsx",
      "packages/app/src/ui/EntryDetail.tsx",
      "packages/app/src/ui/ActionCard.tsx",
      /* UX Round 17 (§194 ask 4) re-aim BY NAME: folders carry their icon
       * pair now — the tree's category tiles (the folder row, the subfolder
       * sheet's pick tile, the card header) join the scan. */
      "packages/app/src/ui/TreeList.tsx",
    ];
    for (const file of consumers) {
      const text = src(file);
      const tiles = text.match(/<EntryTile[\s\S]*?\/>/g) ?? [];
      expect(tiles.length).toBeGreaterThan(0);
      for (const tile of tiles) {
        if (tile.includes("icon={")) {
          expect(tile).toContain("iconName=");
        }
      }
    }
    // NewSheet's static category tile stays glyph-only (the menu row's
    // decorative mark — the tile names the KIND, no entry to carry).
    // (UX Round 17: TreeList left this list — see the consumers above.)
    for (const file of ["packages/app/src/ui/NewSheet.tsx"]) {
      const text = src(file);
      const tiles = text.match(/<EntryTile[\s\S]*?\/>/g) ?? [];
      for (const tile of tiles) {
        expect(tile.includes("icon={")).toBe(false);
      }
    }
  });
});

describe("§135 the picker chrome (IconPickerLevel → docs/picker/SPEC.md: the ONE IconPickerSheet)", () => {
  /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: the icon
   * level became one tab of the ONE sheet; the category index is the
   * CHIP's index (`chip`) now — every pinned seam keeps its intent. */
  const picker = src("packages/app/src/ui/IconPickerSheet.tsx");

  it("the search spans BOTH packs (the desktop's own rule, the brand round's widening); a tab is the browse view", () => {
    /* The brand round (v0.38.0) widened the span: the lucide names keep
     * their own single-loop shape, and the brand half joins through the
     * pure alias helper with the "brand:" prefix on each hit — one
     * search, two packs. A tab (eleven now, Brands LAST) is the browse
     * view. */
    expect(picker).toContain("for (const c of ICON_CATEGORIES) for (const n of c.icons) lucide.push(n)");
    expect(picker).toContain("...brandSearch(search).map((slug) => \"brand:\" + slug)");
    expect(picker).toContain("ICON_CATEGORIES[chip]?.icons ?? []");
    /* 2027-01-01 re-aim: the chip index moved to the named seat (BRAND_CHIP) — the intent is unchanged */
    expect(picker).toContain("const BRAND_CHIP = ICON_CATEGORIES.length");
    expect(picker).toContain("if (chip === BRAND_CHIP)");
  });

  it("tapping a tab clears the query; the clear row and the no-match sentence ride the dictionary", () => {
    expect(picker).toContain("setChip(index);");
    expect(picker).toContain("setQuery(\"\");");
    expect(picker).toContain("t.iconPicker.clear");
    expect(picker).toContain("t.iconPicker.noMatch(query.trim())");
    // The cells' a11y labels read the lucide export name — data, in every locale.
    expect(picker).toContain("accessibilityLabel={item}");
  });
});

describe("§135 the editor seam (the draft + every save path)", () => {
  it("the draft constructors seed iconName (empty = none) and the guard hears a change", () => {
    expect(createDraft().iconName).toBe("");
    const item = itemEditDraft(row({ iconName: "Star" }), "", []);
    expect(item.iconName).toBe("Star");
    const group = groupEditDraft(row({ iconName: "Rocket" }));
    expect(group.iconName).toBe("Rocket");
    // An iconName-only change is dirty.
    expect(isDraftDirty(item, { ...item, iconName: "Zap" })).toBe(true);
    expect(isDraftDirty(item, { ...item, iconName: "" })).toBe(true);
    expect(isDraftDirty(item, item)).toBe(false);
  });

  it("the save paths: every dispatch payload that spreads iconPatch spreads iconNamePatch", () => {
    const sheet = src("packages/app/src/ui/EditorSheet.tsx");
    expect(sheet).toContain("const iconNamePatch = { iconName };");
    const iconSpreads = sheet.match(/\.\.\.iconPatch,/g)?.length ?? 0;
    const nameSpreads = sheet.match(/\.\.\.iconNamePatch,/g)?.length ?? 0;
    expect(iconSpreads).toBe(7); // createItem, editItem, newMember, doc, env, plain group, editGroup
    expect(nameSpreads).toBe(iconSpreads);
  });

  it("the lucide side rides the avatar tile (the UX Round 15 re-aim) — the tile's label names the ACTIVE side", () => {
    const sheet = src("packages/app/src/ui/EditorSheet.tsx");
    /* §139 A10 superseded the §135 two-trigger discipline (two colliding
     * icon-only rows): ONE trigger whose a11y label flips with the side —
     * the icon side keeps the pickTitle voice, the emoji side its own twin
     * (iconTriggerEmoji), so the labels still never collide for screen
     * readers. UX Round 15 (§157, the desktop's j.png mirror): the trigger
     * seat moved from the §139 switcher's row to the editor's own header
     * avatar tile (the desktop retired its Sticker trigger the same way);
     * the label rule carries over VERBATIM. */
    expect(sheet).toContain(
          /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile column deepened by one level (the hint line) — the label's indentation followed; the labels never collide. */
"iconMode === \"icon\"\n                      ? t.iconPicker.pickTitle\n                      : t.editorFields.iconTriggerEmoji",
    );
    /* docs/picker/SPEC.md re-aim: the tile opens the ONE sheet, on the
     * tab the label names (initialTab={iconMode}). */
    expect(sheet).toContain("setPicker({ seat: \"entry\" });");
    expect(sheet).toContain("initialTab={iconMode}");
  });
});

describe("§135 the seeded strings (the desktop's translations, both clients)", () => {
  it("the iconPicker block speaks with the desktop's own voice, en + fa", () => {
    const en = appStringsFor("en").iconPicker;
    const fa = appStringsFor("fa").iconPicker;
    expect(en.pickTitle).toBe("Pick an icon");
    expect(en.noMatch("zap")).toContain("zap");
    expect(fa.pickTitle).toBe("انتخاب نماد");
    // docs/picker/SPEC.md §3: Remove is the header's plain-text button —
    // the copy shortened to the verb in both languages (the re-aim).
    expect(fa.clear).toBe("برداشتن");
    // The trigger labels stay distinct for screen readers (en AND fa).
    expect(en.pickTitle).not.toBe("Icon");
    expect(fa.pickTitle).not.toBe("نماد");
  });
});
