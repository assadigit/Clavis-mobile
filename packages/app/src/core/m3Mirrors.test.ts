/**
 * The §137 M3 pins (the three mirrors — asks 12/13/15):
 *
 * - the toggle language: the switchOn/switchSecret/switchKnob tokens carry
 *   the desktop's switch values VERBATIM in BOTH themes (one language across
 *   both clients — the icon round's precedent; §137 carried the U45 hexes,
 *   §161's 2026-12-22 green rebrand carried light #00873C, and M1 — the
 *   design-system token round — completed the family: green-600 ON + the
 *   white knob + the #4CC98D emerald text tier in dark, the D1 pairing);
 *   the AA gate grew from 30
 *   to 34 pairs (the knob-vs-on-track non-text pairs, never weakened —
 *   the count is pinned here so a silent regression fails), then to 59
 *   in M1 (the subtle trio + the dark well/raised + the D4 composite
 *   pins + the §192 hairline rows);
 * - the per-field copy: the runCopyText helper (the app half of the core's
 *   copyText verb — empty refuses, failures pass the core's voice), the
 *   detail card's per-row wiring + the no-display secret path (the
 *   getValue fetch never renders), the editor rows' DRAFT-value copy;
 * - the heading copy: the nameAction beside the title;
 * - the strings: the five new keys ride en+fa (the fa-seam walk holds),
 *   the desktop's wording verbatim.
 *
 * Node-pure (D36): runCopyText runs against a fake DispatchFn; the wiring
 * pins are the §114 source-scan discipline.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tokens } from "@clavis/tokens";
import { runCopyText } from "./copyTextRun";
import type { DispatchFn } from "../ui/EntryDetail";
import { appStringsFor } from "../strings";

/* ── 1. the toggle language — the desktop's U45 values, verbatim ───────── */

describe("§137 M3 — the switch tokens (the U45 verbatim mirror)", () => {
  it("light: the green ON, the light-red secret, the white knob", () => {
    expect(tokens.light.switchOn).toBe("#00873C"); // §161 (2026-12-22): the green rebrand's green-600
    expect(tokens.light.switchSecret).toBe("#DB5A6C");
    expect(tokens.light.switchKnob).toBe("#FFFFFF");
    /* §161's mirror pins — the green family + the small-green-text seat
       follow the desktop's post-rebrand tokens verbatim: green-600
       #00873C fills, green-700 #00732F the darker step, and the
       "Copied" check rides green-700 (#00873C is a touch too light on
       the grey canvas — the desktop's --color-success-text move). */
    expect(tokens.palette.green600).toBe("#00873C");
    expect(tokens.palette.green700).toBe("#00732F");
    expect(tokens.light.colorSuccessText).toBe("#00732F");
  });

  it("dark: the green-600 ON, the SAME one-value light red, the WHITE knob (the M1 re-aim)", () => {
    /* §161 kept the BW dark greens (#6BF178/#121A27) untouched BY ITS OWN
       SCOPE; M1 (the desktop's D1 pairing, its §186) retires the neon
       construction: the ON track is green-600 both themes with the WHITE
       knob (4.63:1 non-text — the exact light pairing), and the success
       text tier is the restrained emerald (7.6:1 on the new panel). */
    expect(tokens.dark.switchOn).toBe("#00873C");
    expect(tokens.dark.switchSecret).toBe("#DB5A6C"); // ONE value both themes — the desktop's own
    expect(tokens.dark.switchKnob).toBe("#FFFFFF");
    expect(tokens.dark.colorSuccessText).toBe("#4CC98D");
  });

  it("the AA gate grew to 71 rows (30 → 34 §137 M3 → 59 M1 → 63 M2 → 65 M4 → 67 UX16 A6 → 69 §178 U2 → 71 docs/picker, never weakened)", () => {
    const tool = readFileSync(join(__dirname, "../../../../tools/check-contrast.mjs"), "utf8");
    const pairCount = (tool.match(/\{ theme: "(light|dark)",/g) ?? []).length;
    /* UX16 A6 (§171, the §138 re-aim BY NAME): the DetailShell header
     * boundary gains its two DECORATIVE §192 rows — the measured
     * canvas-tier hairline pair (dividerCanvas on backdropBase, 1.10:1
     * light / 1.13:1 dark — the whisper band, under the raised tier).
     * The AA count itself is UNCHANGED at 62: the two new rows are
     * hairline:true (reported, never AA-counted).
     * §178 U2 (the §138 re-aim): the highlighter's amber well gains its
     * two rows — text on highlightBg, 13.57:1 light / 12.91:1 dark (AA
     * both, the run's content ink over the soft amber).
     * docs/picker (the 2026-12-30 picker spec) — the re-aim BY NAME: the
     * picker sheet's brand text on its own surface (the header's Remove,
     * the active tab label) gains its two rows — colorAccentText on
     * glassBg, 5.63:1 light / 7.66:1 dark (AA both). */
    expect(pairCount, "rows only grow — 34 → 59 → 63 → 65 → 67 → 69 → 71, never weakened").toBe(71);
    // M4 (the VLM round's gate gap): the pastel-danger fill seats gain
    // their pair — dangerText on dangerSoftBg, measured 6.9:1 light /
    // 4.6:1 dark (AA both; the §138 re-aim: 63 → 65 BY NAME, with the
    // rationale in the test).
    expect(tool).toContain('fg: "colorDangerText", bg: "dangerSoftBg"');
    expect(tool).toContain('fg: "text",            bg: "highlightBg"');
    expect(tool).toContain('fg: "switchKnob",        bg: "switchOn"');
    expect(tool).toContain('fg: "switchKnob",        bg: "switchSecret"');
    // The non-text pairs ride the 3:1 large-text threshold (WCAG 1.4.11).
    expect((tool.match(/switchKnob[\s\S]{0,120}?large: true/g) ?? []).length).toBe(4);
    // M1's additions are present by name: the D4 composite pins and the
    // §192 decorative hairline rows (the boundary/non-text list).
    expect(tool).toContain('fg: "#5085E4",  bg: "glassBg"');
    expect(tool).toContain('fg: "#6282BB",  bg: "glassBg"');
    expect(tool).toContain('fg: "divider",   bg: "glassBg"');
    expect(tool).toContain('fg: "wellBorder", bg: "wellBg"');
    // the §192 rows are PAIR entries (the runner's own rows.push line
    // also carries the flag — match the entry shape, not the bare literal).
    // UX16 A6: 3 → 5 — the DetailShell boundary's canvas-tier pair joins
    // the decorative family (measured, in band, under the raised tier).
    expect((tool.match(/,\s*hairline:\s*true\s*},/g) ?? []).length).toBe(5);
  });

  it("TokenSwitch: the variant picks the on-track; the knob follows the theme; the off-track is untouched", () => {
    const sw = readFileSync(join(__dirname, "../ui/TokenSwitch.tsx"), "utf8");
    expect(sw).toContain('true: variant === "secret" ? theme.switchSecret : theme.switchOn');
    expect(sw).toContain("false: theme.controlTrack");
    expect(sw).toContain("thumbColor={theme.switchKnob}");
    // The harsh brand-blue on-state is gone from the switch family.
    expect(sw.includes("theme.colorPrimary"), "the switch's on-track must not be the brand blue").toBe(false);
  });

  it("every switch speaks the default green — the M4 parity alignment (§138 re-aim of the M3 secret pin)", () => {
    const sheet = readFileSync(join(__dirname, "../ui/EditorSheet.tsx"), "utf8");
    const secretRow = sheet.slice(sheet.indexOf("value={isSecret}"), sheet.indexOf("value={pinned}"));
    /* M3 pinned variant="secret" here (the desktop's U45 mirror). M4's
       parity matrix found the desktop's U50 retirement (its §158 — the
       owner's explicit "every ON toggle is green", its §159 prescribing
       the phone's green-only mirror): the secret toggle drops the variant,
       one switch voice across both clients. The lever (TokenSwitch's prop
       + the switchSecret token + the knob-vs-secret pairs + the token
       pins above) stays — a one-word revert if the owner wants the red. */
    expect(secretRow.includes('variant="secret"'), "M4: the secret toggle speaks the DEFAULT green (the desktop's U50 stance — no variant prop in the call)").toBe(false);
    const pinnedRow = sheet.slice(sheet.indexOf("value={pinned}"), sheet.indexOf("target.mode === \"newMember\""));
    expect(pinnedRow.includes("variant"), "the pinned toggle takes the DEFAULT green (no variant prop)").toBe(false);
    const settings = readFileSync(join(__dirname, "../ui/SettingsScreen.tsx"), "utf8");
    expect(settings.includes("variant"), "Settings switches take the default green").toBe(false);
  });
});

/* ── 2. runCopyText — the app half of the copyText verb ─────────────────── */

describe("§137 M3 — runCopyText (the app half)", () => {
  const okDispatch: DispatchFn = (_action: string, payload: Record<string, unknown>) =>
    payload["text"] === "ghp_FAKE118944" && payload["secret"] === true
      ? { ok: true, copied: true }
      : { ok: true, copied: true };

  it("a successful write answers ok", () => {
    expect(runCopyText(okDispatch, "ghp_FAKE118944", true)).toEqual({ ok: true, error: null });
  });

  it("a refused copy passes the core's voice through (the §8.1 discipline)", () => {
    const dispatch: DispatchFn = () => ({ ok: false, error: "There is nothing to copy." });
    expect(runCopyText(dispatch, "", false)).toEqual({ ok: false, error: "There is nothing to copy." });
  });

  it("a thrown dispatch fail-closes with no invented voice", () => {
    const dispatch: DispatchFn = () => {
      throw new Error("bridge gone");
    };
    expect(runCopyText(dispatch, "x", false)).toEqual({ ok: false, error: null });
  });

  it("a written-but-failed copy (copied=false) is NOT ok", () => {
    const dispatch: DispatchFn = () => ({ ok: true, copied: false });
    expect(runCopyText(dispatch, "x", false).ok).toBe(false);
  });
});

/* ── 3. the per-field + heading copy wiring (§114 source scans) ─────────── */

describe("§137 M3 — the copy affordances' wiring scans", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("the detail card: every field row carries its OWN copy button; the no-display secret path", () => {
    const detail = src("../ui/EntryDetail.tsx");
    // The row: the name+value column flex-1 BESIDE the compact button.
    expect(detail).toContain("flex-row items-center gap-2");
    expect(detail).toContain("t.editorFields.copyFieldValueAria(name || `#${i + 1}`)");
    // THE NO-DISPLAY PATH: the unrevealed copy fetches through getValue and
    // never renders — the fetched text goes straight to the verb.
    expect(detail).toContain('dispatch("getValue", { id: row.id })');
    // The secret verdict rides the ITEM's isSecret (the desktop's rule).
    expect(detail).toContain('runCopyText(dispatch, text ?? "", row.isSecret)');
    // The privacy-positive toast: the secret-note (the QuickSheet idiom).
    expect(detail).toContain("t.strings.copy.copiedSecretNote, { check: true }");
  });

  it("the heading: the name-copy RETIRED (the owner's 2027-01-01 order) — the space feeds the bigger identity tile", () => {
    const detail = src("../ui/EntryDetail.tsx");
    /* RE-AIMED BY NAME (the §138 discipline — the pin follows its seat):
     * §137 M3's nameAction seat is RETIRED by the owner's order ("to have
     * more space, you're allowed to delete the copy button icon next to
     * item's name"); the heading renders title → star → Edit, and the
     * identity tile grows to the xl tier (h-14 w-14 well in the 64dp
     * frame). The name still copies from the row list + the editor. */
    /* the SEAT is gone from the JSX (the retirement comment keeps the
     * history — the pin checks the code forms, not the word in prose) */
    expect(detail).not.toContain("nameAction={");
    expect(detail).not.toContain("{nameAction}");
    expect(detail).not.toContain("t.detail.copyNameAria");
    expect(detail).not.toContain("runCopyText(dispatch, row.name, false)");
    // the header order: title, then the star, then the action.
    const header = detail.slice(detail.indexOf("accessibilityRole=\"header\""), detail.indexOf("{favoriteAction}"));
    expect(header).toContain("{title}");
    // the grown identity tile: the xl well rides the header seat.
    expect(detail).toContain("<HeaderIdentityTile");
    expect(detail).toContain("h-14 w-14");
    expect(detail).toContain("xl\n");
    // the row-copy + field-copy seats are UNTOUCHED (the order frees the
    // heading alone).
    expect(detail).toContain("CompactCopyButton");
  });

  it("the editor rows: the DRAFT value copies, empty refuses (disabled), the beat is the CompactCopyButton", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    expect(sheet).toContain("runCopyText(dispatch, fields[i]?.value ?? \"\", isSecret)");
    expect(sheet).toContain('disabled={f.value === ""}');
    expect(sheet).toContain("t.editorFields.copyFieldValueAria(f.name || `#${i + 1}`)");
  });

  it("the CompactCopyButton: the ✓ beat, the a11y label flip, the empty-payload honesty", () => {
    const btn = src("../ui/CompactCopyButton.tsx");
    expect(btn).toContain("copied ? copiedAriaLabel : ariaLabel");
    expect(btn).toContain("IcCheck");
    expect(btn).toContain("IcCopy");
    expect(btn).toContain("disabled={disabled}");
  });

  it("the copyText verb rides the service dispatch (the twin's call shape)", () => {
    const service = readFileSync(join(__dirname, "../../../../packages/core/src/service/service.ts"), "utf8");
    expect(service).toContain('case "copyText"');
    expect(service).toContain('return Fail("There is nothing to copy.", 400);');
    expect(service).toContain("this.writeToClipboard(text, secret)");
  });
});

/* ── 4. the strings — the desktop's wording, en+fa ─────────────────────── */

describe("§137 M3 — the new strings (the desktop's wording verbatim)", () => {
  it("the en keys carry the desktop's U46/U48 sentences; the U48 heading pair is RETIRED (2027-01-01)", () => {
    const en = appStringsFor("en");
    expect(en.editorFields.copyFieldValueAria("City")).toBe("Copy City value");
    expect(en.editorFields.copiedFieldValueAria("City")).toBe("Copied City value");
    /* RE-AIMED (the owner's order): the heading's copyNameAria/copiedNameAria
     * retired with their button — the keys are GONE from the table (the
     * freed space feeds the bigger identity tile); the U46 field pair and
     * the CompactCopyButton component stay, pinned above. */
    expect("copyNameAria" in en.detail).toBe(false);
    expect("copiedNameAria" in en.detail).toBe(false);
  });
});
