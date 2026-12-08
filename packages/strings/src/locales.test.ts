/**
 * The dictionary completeness gate (the bilingual round, §120/§7.1): the
 * Farsi table carries the identical key tree — every leaf present, no
 * extras, function shapes match, no empty leaves — and the chrome counts
 * render Farsi digits. The desktop runs the same walk against its own
 * tables; this is the mobile half.
 */
import { describe, expect, it } from "vitest";
import { strings } from "./index";
import { fa } from "./locales/fa";

function walk(value: unknown, prefix: string, out: Map<string, string>): void {
  if (typeof value === "function") {
    out.set(prefix, "function");
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [k, v] of Object.entries(value)) walk(v, `${prefix}.${k}`, out);
    return;
  }
  out.set(prefix, typeof value === "string" && value === "" ? "EMPTY" : "leaf");
}

const enTree = new Map<string, string>();
const faTree = new Map<string, string>();
walk(strings, "", enTree);
walk(fa, "", faTree);

describe("the fa/en dictionary completeness (§7.1)", () => {
  it("carries every English key", () => {
    const missing = [...enTree.keys()].filter((k) => !faTree.has(k));
    expect(missing).toEqual([]);
  });

  it("adds no extra keys", () => {
    const extra = [...faTree.keys()].filter((k) => !enTree.has(k));
    expect(extra).toEqual([]);
  });

  it("matches every leaf's shape (function vs value)", () => {
    const mismatches: string[] = [];
    for (const [k, shape] of enTree) {
      if (faTree.get(k) !== shape) mismatches.push(`${k}: ${shape} vs ${faTree.get(k)}`);
    }
    expect(mismatches).toEqual([]);
  });

  it("has no empty leaves", () => {
    expect([...faTree.entries()].filter(([, v]) => v === "EMPTY")).toEqual([]);
  });

  it("renders Farsi digits in chrome counts («۳ گروه»)", () => {
    expect(fa.shared.edit.everywhere(3)).toContain("\u06F3");
    expect(fa.trash.purged("X")).toContain("X");
  });
});
