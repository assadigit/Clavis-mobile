/**
 * §124 (the multi-vault round's UI half) — the switcher model's node-pure
 * suite (§110: what a device render would show is asserted at the SEAM).
 * No native modules in the import graph — the model is pure by
 * construction (its only imports are local types, erased at compile).
 *
 * The three seams, mirroring the model's own three decisions:
 * 1. phaseAfterOpen — §80's straight-in, §82's empty-vault landing (the
 *    justAnswered exemption, switches included), D21/§5.11's routes;
 * 2. switcherNext — the sheet's back-stack (§3.2 one level back);
 * 3. writeRefusal — the two remove refusals + the blank name, and the
 *    damage kinds that deliberately carry no sentence.
 */
import { describe, expect, it } from "vitest";
import {
  phaseAfterOpen,
  switcherNext,
  writeRefusal,
  type OpenLike,
  type SwitcherMove,
  type SwitcherSurface,
} from "./vaultSwitcherModel";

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
  const surfaces: ReadonlyArray<SwitcherSurface> = ["list", "create", "manage", "rename", "remove"];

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
