/**
 * The M1 pins (the design-system token round — DECISIONS §164; the
 * desktop's d1-semantic-tokens.test.tsx pattern): the reworked dark
 * contract and the light D1 additions, pinned value-by-value so any drift
 * fails a test by name. The §192 hairline rule is asserted LIVE (the
 * ratio math runs against the real tokens — the rule, not just the hex).
 *
 * The consumer-side pins (the divider slots + the migrated between-item
 * seats) ride the same file's source scans (the §114 discipline).
 *
 * Node-pure: every pin reads packages/tokens or scans source text.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tokens } from "@clavis/tokens";

/* ── the §192 ratio math (check-contrast.mjs's formulas) ────────────────── */

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace(/^#/, ""), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}
function luminance([r, g, b]: [number, number, number]): number {
  const trans = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * trans(r) + 0.7152 * trans(g) + 0.0722 * trans(b);
}
function contrast(fg: string, bg: string): number {
  const l1 = luminance(hexToRgb(fg));
  const l2 = luminance(hexToRgb(bg));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/* ── 1. the dark block: the D1 slate ramp + the deep fills ──────────────── */

describe("M1 — the dark rework (the D1 contract)", () => {
  it("the layered slate ramp: canvas #0F141C → panel #1B232F → raised #252F3D", () => {
    expect(tokens.dark.backdropBase).toBe("#0F141C");
    expect(tokens.dark.glassBg).toBe("#1B232F");
    expect(tokens.dark.solidSurface).toBe("#1B232F");
    expect(tokens.dark.solidSurfaceRaised).toBe("#252F3D");
    expect(tokens.dark.solidBorder).toBe("#394556");
    // real separation at every step (the BW pair sat ~6.4 L* apart).
    expect(contrast("#1B232F", "#0F141C")).toBeGreaterThan(1.1);
    expect(contrast("#252F3D", "#1B232F")).toBeGreaterThan(1.1);
    expect(tokens.dark.wellBg).toBe("#141B26"); // below the panel, above the canvas
  });

  it("the deep brand fills with the white on-text (the #65ABFF + dark-text construction is retired)", () => {
    expect(tokens.dark.colorPrimary).toBe("#175DDC");
    expect(tokens.dark.colorPrimaryStrong).toBe("#1A41AC");
    expect(tokens.dark.colorAccent).toBe("#175DDC");
    expect(tokens.dark.textOnPrimary).toBe("#FFFFFF");
    expect(tokens.dark.textOnAccent).toBe("#FFFFFF");
    // the accessible brand foreground (icons/accents) — NOT the fill.
    expect(tokens.dark.colorAccentText).toBe("#8FB6F5");
    // the selected row: the DEEP brand fill + brand-300's bar.
    expect(tokens.dark.glassBgSelected).toBe("#1E3A65");
    expect(tokens.dark.selectedBar).toBe("#79A1E9");
    expect(tokens.dark.colorSecondary).toBe("#0F141C");
    expect(tokens.dark.colorNeutral).toBe("#46536A");
    expect(tokens.dark.controlTrack).toBe("#394556");
  });

  it("the text ramp + the muted/neutral moves", () => {
    expect(tokens.dark.text).toBe("#F3F6F9");
    expect(tokens.dark.textMuted).toBe("#A0B2CF");
    expect(tokens.dark.textFaint).toBe("#6E7F9B"); // the mobile-only grip whisper, kept
  });

  it("the restrained emerald + the unified deep-red pair", () => {
    expect(tokens.dark.colorSuccessText).toBe("#4CC98D"); // the #6BF178 neon is gone
    expect(tokens.dark.colorDangerFill).toBe("#CB263A"); // the #E05468 lightened pair is retired
    expect(tokens.dark.colorDangerFillStrong).toBe("#951B2A");
    expect(tokens.dark.colorDangerText).toBe("#FF4E63");
    expect(tokens.dark.dangerSoftBg).toBe("#382129");
    // the hover wash: the D1 brand-300 wash (the composite boundary record
    // rides check:contrast — the parser cannot measure rgba by design).
    expect(tokens.dark.glassBgHover).toBe("rgba(121, 161, 233, 0.12)");
  });

  it("the D4 focus bar, both themes (the alpha .25/.35 → .75)", () => {
    expect(tokens.light.focusRing).toBe("0 0 0 3px rgba(23, 93, 220, 0.75)");
    expect(tokens.dark.focusRing).toBe("0 0 0 3px rgba(121, 161, 233, 0.75)");
  });

  it("the status-subtle trio, both themes (no consumer yet — gated from birth)", () => {
    expect(tokens.light.successSubtleBg).toBe("#E4F5EB");
    expect(tokens.light.warningSubtleBg).toBe("#FDF3D8");
    expect(tokens.light.infoSubtleBg).toBe("#EEF6FF");
    expect(tokens.dark.successSubtleBg).toBe("#12241C");
    expect(tokens.dark.warningSubtleBg).toBe("#2C2415");
    expect(tokens.dark.infoSubtleBg).toBe("#16233C");
  });
});

/* ── 2. the light block: the D1 additions, the BW roles kept ────────────── */

describe("M1 — the light D1 additions (the BW roles byte-identical)", () => {
  it("the near-white card surface (the 'no pure white' rule)", () => {
    expect(tokens.light.glassBg).toBe("#FCFCFD");
    expect(tokens.light.backdropBase).toBe("#F3F6F9");
    // the three v1.16.0 cascade artifacts fixed: the light block carried
    // the DARK solid values because only html.solid consumed them in CSS.
    expect(tokens.light.solidSurface).toBe("#FCFCFD");
    expect(tokens.light.solidSurfaceRaised).toBe("#F7F9FA");
    expect(tokens.light.solidBorder).toBe("#D5DDE8");
  });

  it("the light hairline + the kept roles", () => {
    expect(tokens.light.divider).toBe("#E6ECF2"); // the desktop's light value, already right
    expect(tokens.light.glassBorder).toBe("#D5DDE8"); // the structural control line, NOT lowered
    expect(tokens.light.wellBorder).toBe("#D5DDE8"); // the light well bound stays structural (the desktop's own light construction)
    expect(tokens.light.colorPrimary).toBe("#175DDC");
    expect(tokens.light.switchOn).toBe("#00873C");
  });
});

/* ── 3. the §192 rule, asserted live against the real tokens ───────────── */

describe("M1 — the §192 hairline rule (measured, not pasted)", () => {
  it("the dark between-item hairline: the measured #242C3A, whispering under the raised tier", () => {
    expect(tokens.dark.divider).toBe("#242C3A");
    expect(tokens.dark.wellBorder).toBe("#242C3A"); // rides the divider (the desktop's dark construction)
    const r = contrast(tokens.dark.divider, tokens.dark.glassBg);
    const raised = contrast(tokens.dark.solidSurfaceRaised, tokens.dark.glassBg);
    // in the ~1.1–1.2:1 whisper band (rounded to 1.25)…
    expect(r).toBeGreaterThanOrEqual(1.05);
    expect(r).toBeLessThanOrEqual(1.25);
    // …and strictly under the raised tier (the ordering the §192 fix restored).
    expect(r).toBeLessThan(raised);
  });

  it("the light between-item hairline: the owner-approved relationship itself", () => {
    const r = contrast(tokens.light.divider, tokens.light.glassBg);
    expect(r).toBeGreaterThanOrEqual(1.05);
    expect(r).toBeLessThanOrEqual(1.25); // measures 1.16:1 — light's own read
  });
});

/* ── 4. the slots + the consuming seats (the §114 source scans) ─────────── */

describe("M1 — the slot map + the migrated seats (source scans)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("tailwind.config: the divider slots exist; brandNight re-points to the accessible foreground", () => {
    const cfg = src("../../tailwind.config.ts");
    expect(cfg).toContain('divider: "light.divider"');
    expect(cfg).toContain('"divider-night": "dark.divider"');
    // the D1 construction: dark.colorPrimary is the deep FILL now — the
    // dark brand FOREGROUND slot must read the accessible tint.
    expect(cfg).toContain('brandNight: "dark.colorAccentText"');
  });

  it("the structural seats keep `line`: the tab bar bound, the row cards, the inputs", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("border-t border-line bg-surface dark:border-line-night dark:bg-surface-night");
    const vaults = src("../ui/VaultSwitcher.tsx");
    // the switcher's outer card bound is STRUCTURAL (a card bound, not a
    // between-item whisper).
    expect(vaults).toContain("rounded-xl border border-line bg-surface dark:border-line-night");
  });

  it("the between-item seats ride the divider slot (the §4.4 map + the two the file-level sweep found)", () => {
    /* UX16 A2 (§171): the QuickSheet's two seats died with the sheet (the
     * file is deleted) — the migrated-seat map shrinks honestly; the §138
     * rework, never a weakened pin (the retirement is pinned by
     * quickSheet.test.ts). */
    // every migrated seat: border-divider + dark:border-divider-night
    const seats = [
      ["../ui/ActionCard.tsx", "border-b border-divider px-screen py-3 dark:border-divider-night"] /* the ui-scale sweep: px-4 → px-screen, inside sc() */,
      ["../ui/EditorSheet.tsx", "border-b border-divider px-screen pb-3 pt-12 dark:border-divider-night"] /* ui-scale sweep */,
      ["../ui/DocumentEditorSheet.tsx", "border-b border-divider px-screen pb-3 pt-12 dark:border-divider-night"] /* ui-scale sweep */,
      ["../ui/SettingsScreen.tsx", "border-t border-divider px-screen active:opacity-80 dark:border-divider-night"] /* ui-scale sweep */,
      ["../ui/SettingsScreen.tsx", "border-b border-divider px-screen dark:border-divider-night"], /* ui-scale sweep */
      ["../ui/SettingsScreen.tsx", "border-b border-divider px-screen dark:border-divider-night"], /* ui-scale sweep */
      ["../ui/NewSheet.tsx", "border-t border-divider dark:border-divider-night"],
      ["../ui/VaultSwitcher.tsx", "border-b border-divider px-screen py-3 dark:border-divider-night"] /* ui-scale sweep */,
      ["../ui/VaultSwitcher.tsx", "border-b border-divider px-screen active:opacity-80 dark:border-divider-night"] /* ui-scale sweep */,
      ["../ui/VaultSwitcher.tsx", "border-t border-divider pt-2 dark:border-divider-night"],
    ] as const;
    for (const [file, marker] of seats) {
      expect(src(file), `${file}: ${marker}`).toContain(marker);
    }
    // the tab bar bound is the ONE structural border-t/b seat left in the
    // whole UI tree — every other between-item border-t/b rides the divider.
    const uiDir = join(__dirname, "../ui");
    const files = readdirSync(uiDir).filter((f) => f.endsWith(".tsx"));
    const offenders: string[] = [];
    for (const f of files) {
      const text = readFileSync(join(uiDir, f), "utf8");
      const hits = text.match(/border-[tb] border-line(?!-)/g) ?? [];
      if (hits.length > 0) offenders.push(`${f} (${hits.length})`);
    }
    expect(offenders, "only the tab bar bound may keep a structural border-t/b").toEqual(["TabShell.tsx (1)"]);
  });
});
