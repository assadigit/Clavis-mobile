/**
 * UX Round 15's phone pins (§157, DECISIONS; the desktop's §177 is the
 * contract — its j.png correction round). The node-pure + source-scan
 * discipline (the uxRound14 precedent): the React-state surfaces are
 * pinned by source scan, the pure helpers (the probe's rule, the store's
 * category undo) by direct behavior assertion.
 *
 * The four real mirrors: the avatar-as-trigger, the un-bold seat check,
 * the delete rule (the toast ✕ + 5s + the folder undo ring), the emoji
 * tofu probe + the picker close ✕.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { New } from "@clavis/core";
import { nodePersistPort } from "../../../core/src/store/test-utils";
import { filterSupported, TOFU_BASELINE, TOFU_TOLERANCE } from "./emojiProbe";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── M1 — the avatar-as-trigger ─────────────────────────────────────────── */

describe("UX15 M1 — the editor's avatar tile IS the picker trigger", () => {
  const sheet = src("../ui/EditorSheet.tsx");

  it("the header carries the entry's own lg EntryTile as the trigger (the §139 A10 trigger row died; UX Round 17 re-aim: the xl 56dp tier in the bordered frame)", () => {
    expect(sheet).toContain("UX Round 15 (§157, the desktop's j.png ask 3 mirror)");
    // the tile lives in the HEADER row, pressed to open the picker level
    expect(sheet).toContain(    /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile rides the xl 56dp tier inside its bordered frame (one level deeper — the hint line joined the column); the intent — the header tile IS the trigger, the chain renders inside it — holds. */
"<EntryTile\n                  kind={isFolder ? \"category\" : isItem ? \"item\" : \"group\"}");
    expect(sheet).toContain("xl\n                  icon={icon}\n                  iconName={iconName}");
    // the retired trigger row's seats die: the icon FieldLabel + the
    // switcher's radio pair are gone from the sheet's body (the category
    // picker row keeps its own INPUT_CLASS row — the trigger that died is
    // the ICON one)
    expect(sheet).not.toContain("iconKindIcon");
    expect(sheet).not.toContain("FieldLabel>{t.editorFields.icon}");
    expect(sheet).not.toContain("iconChangeHint");
  });

  it("the tile's a11y label names the side it opens (the labels never collide)", () => {
    expect(sheet).toContain(
          /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile column deepened by one level (the hint line) — the label's indentation followed; the labels never collide. */
"iconMode === \"icon\"\n                      ? t.iconPicker.pickTitle\n                      : t.editorFields.iconTriggerEmoji",
    );
  });

  it("the one-mark invariant rides the picker sheet's commit (each pick clears the other side)", () => {
    /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: the two
     * levels became ONE sheet with one commit seam — exactly one side
     * receives the value, the other is cleared. */
    expect(sheet).toContain("setIconName(side === \"icon\" ? value : \"\");");
    expect(sheet).toContain("setIcon(side === \"emoji\" ? value : \"\");");
  });

  it("the mutual-exclusion switcher's setState is gone (the state is read-only seed now)", () => {
    expect(sheet).toContain("const [iconMode] = useState<\"icon\" | \"emoji\">");
  });
});

/* ── M2 — the un-bold seat check ─────────────────────────────────────────── */

describe("UX15 M2 — the un-bold check (the phone's disclosure already reads regular)", () => {
  it("the visibility disclosure's own Text carries NO weight class (the audit's N/A-checked verdict, pinned)", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    // the disclosure row itself (the S9 collapsed row): its label Text
    // block carries no weight class — the phone never had the desktop's
    // base-button weight-medium to shed
    const block = sheet.slice(sheet.indexOf("§139 A4 (the flip): the three-way visibility control"), sheet.indexOf("</ScrollView>"));
    const row = block.slice(block.indexOf("<Pressable"), block.indexOf("{visibilityOpen ? ("));
    expect(row).toContain("t.editorFields.visibility} · {modeWordOf(visibility, t.editorFields)}");
    expect(row).not.toContain("font-medium");
    expect(row).not.toContain("font-semibold");
    expect(row).not.toContain("font-bold");
  });
});

/* ── M3 — the delete rule ───────────────────────────────────────────────── */

describe("UX15 M3 — every deletion toast carries UNDO + close at 5s; the folder joins the ring", () => {
  it("the toast's close ✕ renders on every toast (the shared Close word as its a11y label)", () => {
    const toast = src("../ui/Toast.tsx");
    expect(toast).toContain("IcX");
    expect(toast).toContain("accessibilityLabel={toastCloseLabel}");
    expect(toast).toContain("export function setToastCloseLabel");
    // the label injection seam is wired by the shell (the live locale)
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("setToastCloseLabel(t.quick.close)");
  });

  it("the undo window is 5 s at every delete seat (the desktop's shorter beat)", () => {
    /* UX16 A2 (§171): TabShell left the list — its UNDO_MS served the
     * QuickSheet's delete, which died with the sheet; the Library's,
     * Favorites', Recent's and the tree's own seats keep theirs. */
    for (const f of ["LibraryHome.tsx", "FavoritesView.tsx", "RecentView.tsx"]) {
      expect(src(`../ui/${f}`)).toContain("const UNDO_MS = 5000;");
    }
    expect(src("../ui/TreeList.tsx")).toContain("const UNDO_MS = 5000;");
  });

  it("the folder delete rides the undo verb (the tree's own undo toast)", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain('typeof r["undoToken"] === "string"');
    expect(tree).toContain('dispatch("undoDelete", { undoToken: r["undoToken"] })');
  });

  it("the service verb carries the undoToken (deleteCategory)", () => {
    const service = src("../../../core/src/service/service.ts");
    expect(service).toContain('return this.done({ undoToken: r.token });');
  });

  it("the purge seats stay close-only (no Undo verb — the recorded boundary)", () => {
    const trash = src("../ui/TrashView.tsx");
    expect(trash).toContain("permanent ? { duration: PURGE_MS } : undefined");
    expect(trash).toContain("const PURGE_MS = 5000;");
    expect(trash).not.toContain('dispatch("undoDelete"');
  });

  it("the store: DeleteCategory returns a token; the undo restores exactly (the behavior pin)", () => {
    const dir = mkdtempSync(join(tmpdir(), "clavis-ux15-"));
    const opened = New(dir, "0.41.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(opened.error);
    }
    const s = opened.store;
    const top = s.CreateCategory("Projects", null);
    if (!top.ok) {
      throw new Error(top.error);
    }
    const victim = s.CreateCategory("Client work", top.category.id);
    if (!victim.ok) {
      throw new Error(victim.error);
    }
    const sub = s.CreateCategory("Hibana", victim.category.id);
    if (!sub.ok) {
      throw new Error(sub.error);
    }
    const it = s.CreateItem({ name: "x", value: "v", categoryId: victim.category.id });
    if (!it.ok) {
      throw new Error(it.error);
    }
    const del = s.DeleteCategory(victim.category.id);
    expect(del.ok, "DeleteCategory succeeds").toBe(true);
    if (!del.ok) {
      return;
    }
    expect(typeof del.token === "string" && del.token !== "", "the folder delete carries an undoToken").toBe(true);
    // the delete's own shape: child lifts, the item unfiles
    let st = s.State();
    expect(st.data.categories.some((c) => c.id === victim.category.id)).toBe(false);
    expect(st.data.items[0]!.categoryId).toBeNull();
    // the undo restores exactly
    const undo = s.UndoDelete(del.token);
    expect(undo.ok).toBe(true);
    st = s.State();
    expect(st.data.categories.some((c) => c.id === victim.category.id)).toBe(true);
    const subBack = st.data.categories.find((c) => c.id === sub.category.id)!;
    expect(subBack.parentId).toBe(victim.category.id);
    expect(st.data.items[0]!.categoryId).toBe(victim.category.id);
    rmSync(dir, { recursive: true, force: true });
  });
});

/* ── M4 — the tofu probe + the picker close ─────────────────────────────── */

describe("UX15 M4 — the emoji tofu probe (the desktop's canvas rule, phone-shaped)", () => {
  it("the pure rule: equal width against the PUA baseline means unsupported", () => {
    // the PUA baseline: \uE000, no font carries it
    expect(TOFU_BASELINE).toBe("\uE000");
    // the tolerance is the desktop's own 0.5 px
    expect(TOFU_TOLERANCE).toBe(0.5);
    const widths = new Map<string, number>([
      ["😀", 20], // a real glyph: far from the baseline
      ["🫩", 16], // equal to the baseline: no glyph on THIS machine
      ["🫨", 16.2], // inside the tolerance: reads as the tofu width too
      ["🫟", 17], // above the tolerance: a real (narrow) glyph
    ]);
    const supported = filterSupported(16, widths);
    expect(supported.has("😀")).toBe(true);
    expect(supported.has("🫩")).toBe(false);
    expect(supported.has("🫨")).toBe(false);
    expect(supported.has("🫟")).toBe(true);
  });

  it("the probe's failure fallback: a dead baseline filters nothing", () => {
    const widths = new Map<string, number>([["😀", 0]]);
    const supported = filterSupported(0, widths);
    expect(supported.has("😀")).toBe(true);
  });

  it("§178 supersession: the picker's runtime filter RETIRES — the full dataset always renders", () => {
    /* The v0.46.2 device report: the grid "flashes for a blink of an eye,
     * then vanishes" — the probe's verdict was empirically wrong on the
     * owner's machine even through the §174 gates. The filter wiring
     * retires (the probe MODULE + its pure-rule pins above stay, for the
     * desktop's parity); the picker renders the full dataset by
     * construction. */
    const picker = src("../ui/IconPickerSheet.tsx");
    expect(picker).not.toContain("<EmojiProbeText");
    expect(picker).not.toContain("filterSupported");
    expect(picker).toContain("const category = useMemo(() => CATEGORIES[chip] ?? CATEGORIES[0]!, [chip]);");
  });

  it("the picker sheet carries the close ✕ (the shared Close word as its a11y label)", () => {
    /* docs/picker/SPEC.md re-aim: the two pickers became ONE sheet — the
     * same close ✕, the same a11y word, the same close-without-commit. */
    {
      const picker = src("../ui/IconPickerSheet.tsx");
      expect(picker).toContain("IcX");
      expect(picker).toContain("accessibilityLabel={t.quick.close}");
      expect(picker).toContain("onPress={onClose}");
    }
  });
});

/* ── the N/A set — re-verified, no silent skips ──────────────────────────── */

describe("UX15 — the N/A records, pinned (the audit's own findings)", () => {
  it("the phone's copy family is SHADOW-FREE (UX16 A1 §171 supersedes this N/A record — the owner's explicit ask)", () => {
    // §154's recorded divergence (the phone keeps the shadow family) is
    // superseded: UX Round 16 retires ui/shadow.ts + the actionShadow
    // tokens + every consumer seat — a NEW platform difference (the
    // desktop keeps its own language in ITS repo). The census lives in
    // uxRound14.test.ts; this pin keeps the supersession on the record.
    const tokens = readFileSync(join(__dirname, "../../../tokens/src/tokens.ts"), "utf8");
    expect(tokens).not.toContain("actionShadow");
  });

  it("the detail's heading keeps its single copy affordance (no name-copy twin ever flew on the phone)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("nameAction");
  });
});
