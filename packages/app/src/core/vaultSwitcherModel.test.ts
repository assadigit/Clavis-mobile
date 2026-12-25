/**
 * §124 (the multi-vault round's UI half) — the switcher model's node-pure
 * suite (§110: what a device render would show is asserted at the SEAM).
 * No native modules in the import graph — the model is pure by
 * construction (its only imports are local types, erased at compile).
 *
 * The three seams, mirroring the model's own three decisions:
 * 1. phaseAfterOpen — §80's straight-in, §82's empty-vault landing (the
 *    justAnswered exemption, switches included), D21/§5.11's routes;
 * 2. switcherNext — the sheet's back-stack (§3.2 one level back; §139 A7
 *    grows the delete surface, asked from Manage like rename);
 * 3. writeRefusal — the two remove refusals + the blank name, and the
 *    damage kinds that deliberately carry no sentence.
 *
 * §139 A7 (the wordless-refusal fix): the remove/delete confirm surfaces'
 * refusal-rendering CONTRACT is pinned here as a source scan of the real
 * switcher (the harness captured the BEFORE — the dialog open, no
 * sentence anywhere; the fix renders the routed sentence INSIDE the
 * ConfirmDialog, the one-table writeRefusal routing unchanged), plus the
 * two confirms' distinct copy (en+fa) and the manage row's Delete
 * affordance.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  phaseAfterOpen,
  switcherNext,
  writeRefusal,
  type OpenLike,
  type SwitcherMove,
  type SwitcherSurface,
} from "./vaultSwitcherModel";
import { appStringsFor } from "../strings";

const ui = (): string => readFileSync(join(__dirname, "../ui/VaultSwitcher.tsx"), "utf8");

/* ── 1. the open route (§80/§82/§124) ─────────────────────────────── */

describe("phaseAfterOpen — the open outcome's phase route", () => {
  const ready: OpenLike = { ok: true, firstRun: false };
  const empty: OpenLike = { ok: true, firstRun: true };

  it("opens straight in (§80: no prompt, content vault)", () => {
    expect(phaseAfterOpen(ready, false)).toBe("ready");
    expect(phaseAfterOpen(ready, true)).toBe("ready");
  });

  it("lands an EMPTY vault on the Welcome screen (§82's pre-setup rule)", () => {
    expect(phaseAfterOpen(empty, false)).toBe("welcome");
  });

  it("never re-asks the process that just created/imported it (§82's exemption)", () => {
    expect(phaseAfterOpen(empty, true)).toBe("ready");
  });

  it("routes the failure kinds to their dedicated surfaces (D21/§5.11)", () => {
    expect(phaseAfterOpen({ ok: false, kind: "keyloss" }, false)).toBe("keyloss");
    expect(phaseAfterOpen({ ok: false, kind: "keyloss" }, true)).toBe("keyloss");
    expect(phaseAfterOpen({ ok: false, kind: "loadfailed" }, false)).toBe("loadfailed");
    expect(phaseAfterOpen({ ok: false, kind: "loadfailed" }, true)).toBe("loadfailed");
  });

  it("applies the §82 rule to a SWITCH exactly as to a boot (one seam)", () => {
    // the same function routes boot, mask-return, and switch outcomes —
    // an empty vault switched to lands on the Welcome screen, the just
    // created one opens straight in (the exemption the create flow sets).
    expect(phaseAfterOpen(empty, false)).toBe("welcome");
    expect(phaseAfterOpen(empty, true)).toBe("ready");
  });
});

/* ── 2. the sheet's back-stack (§3.2, sheet-shaped) ────────────────── */

describe("switcherNext — the sheet's back rule", () => {
  const surfaces: ReadonlyArray<SwitcherSurface> = ["list", "create", "manage", "rename", "remove", "delete"];

  it("closes from ANY surface on the null move", () => {
    for (const s of surfaces) {
      expect(switcherNext(s, { to: null })).toBeNull();
    }
  });

  it("opens every sub-surface directly (the move names it)", () => {
    const moves: ReadonlyArray<SwitcherMove> = [
      { to: "create" },
      { to: "manage" },
      { to: "rename" },
      { to: "remove" },
      { to: "delete" },
    ];
    for (const s of surfaces) {
      for (const m of moves) {
        expect(switcherNext(s, m)).toBe(m.to);
      }
    }
  });

  it("back from the LIST closes the sheet (create and remove ask from it)", () => {
    expect(switcherNext("list", { to: "list" })).toBeNull();
    expect(switcherNext("create", { to: "list" })).toBeNull();
    expect(switcherNext("remove", { to: "list" })).toBeNull();
  });

  it("back from RENAME returns to the MANAGE page (rename asks from there)", () => {
    expect(switcherNext("rename", { to: "list" })).toBe("manage");
    expect(switcherNext("manage", { to: "list" })).toBeNull();
  });

  it("§139 A7: back from DELETE returns to the MANAGE page (delete asks from there, like rename)", () => {
    expect(switcherNext("delete", { to: "list" })).toBe("manage");
  });
});

/* ── 3. the refusals routed to the inline line ─────────────────────── */

describe("writeRefusal — the verb refusals' routing", () => {
  it("names the blank name (create/rename validation)", () => {
    expect(writeRefusal("empty-name")).toBe("nameRequired");
  });

  it("refuses removing the ACTIVE vault (switch away first)", () => {
    expect(writeRefusal("active")).toBe("switchAwayFirst");
  });

  it("refuses removing the LAST vault (no vault-less state on mobile)", () => {
    expect(writeRefusal("last")).toBe("lastOneRefusal");
  });

  it("carries no sentence for the registry-damage kinds (the refresh answers)", () => {
    expect(writeRefusal("not-found")).toBeNull();
    expect(writeRefusal("corrupt")).toBeNull();
  });
});

/* ── 4. §139 A7 — the refusal-rendering contract (the wordless refusal dies) ── */

describe("§139 A7 — the remove/delete confirm surfaces render the refusal", () => {
  it("the REMOVE confirm renders refusalText() inside the ConfirmDialog (the fix)", () => {
    const switcher = ui();
    // The remove surface's dialog carries the inline refusal line after
    // its body — the wordless refusal (the owner's bug) dies.
    expect(switcher).toContain('{surface === "remove" && removeTarget !== null ?');
    expect(switcher).toContain("{t.vaults.removeConfirmBody}");
    // The refusal renders on the remove surface itself — the routed
    // sentence (the one table, writeRefusal unchanged).
    expect(switcher).toMatch(/\{surface === "remove"[\s\S]*?refusalText\(\) !== null/);
  });

  it("the DELETE confirm renders the same inline refusal line (the same contract)", () => {
    const switcher = ui();
    expect(switcher).toContain('{surface === "delete" && deleteTarget !== null ?');
    expect(switcher).toMatch(/\{surface === "delete"[\s\S]*?refusalText\(\) !== null/);
    // The one-table routing is unchanged: writeRefusal feeds both
    // surfaces' sentences, never a second table.
    expect(switcher).toContain("writeRefusal(refusal)");
  });

  it("the manage row carries the Delete affordance beside Remove", () => {
    const switcher = ui();
    expect(switcher).toContain('go("remove", entry.id)');
    expect(switcher).toContain('go("delete", entry.id)');
    expect(switcher).toContain("{t.vaults.delete}");
    expect(switcher).toContain("onDelete(targetId)");
  });

  it("THE TWO CONFIRMS' COPY IS DISTINCT: files-stay remove vs unrecoverable delete (en + fa)", () => {
    const en = appStringsFor("en").vaults;
    const fa = appStringsFor("fa").vaults;
    // The remove's Obsidian wording vs the delete's permanence naming —
    // never mistakable for each other, in either language.
    expect(en.removeConfirmBody).toContain("nothing is deleted");
    expect(en.deleteConfirmBody).toContain("This cannot be undone.");
    expect(en.removeConfirmBody).not.toBe(en.deleteConfirmBody);
    expect(en.deleteConfirmTitle).not.toBe(en.removeConfirmTitle);
    expect(en.deleteButton).not.toBe(en.remove);
    expect(fa.removeConfirmBody).toContain("هیچ چیزی حذف نمی‌شود");
    expect(fa.deleteConfirmBody).toContain("بازگشت‌پذیر نیست");
    expect(fa.removeConfirmBody).not.toBe(fa.deleteConfirmBody);
    expect(fa.deleteConfirmTitle).not.toBe(fa.removeConfirmTitle);
    expect(fa.deleteButton).not.toBe(fa.remove);
    // The fa pairs ride the same keys (the fa-seam walk's shape).
    expect(fa.delete).toBe("حذف");
    expect(fa.deleteButton).toBe("حذف برای همیشه");
    expect(en.delete).toBe("Delete");
  });

  it("the ACTIVE-vault refusal sentence rides both languages (the owner's path)", () => {
    expect(appStringsFor("en").vaults.switchAwayFirst).toBe("Switch to another vault first.");
    expect(appStringsFor("fa").vaults.switchAwayFirst).toBe("اول به گاوصندوق دیگری تغییر دهید.");
  });
});
