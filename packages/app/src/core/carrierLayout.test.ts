/**
 * §87 suite — the carrier-layout guard, node-pure under the D36 discipline:
 * it reads SOURCE (no React Native imports) and pins the invariant the
 * v0.9.0 device report broke.
 *
 * The report: "a blank dark page with offsetted chips and no data showing."
 * Root cause: the §86 theme carriers — the Views that hold tailwind's
 * `dark` class under the class strategy — shipped WITHOUT flex-1. A
 * registered component's root element without flex:1 is measured at
 * CONTENT height by the app's root host (and an RN Modal hosts its
 * children in its own full-screen native root), so every flex-1 below a
 * content-sized carrier resolves against an unbounded chain and collapses:
 * the Library's FlatList took zero height (the blank body) and the header
 * column slid up under the status bar (the offsetted chips).
 *
 * The invariant this suite pins: EVERY `className={dark ? … : …}` carrier
 * in the app source must carry flex-1 in BOTH branches — the carrier is
 * not just a theme marker, it is the LAYOUT ROOT of its host (the app root
 * or a Modal root) and must fill it. Any carrier added without flex-1
 * reintroduces the v0.9.0 collapse; this suite fails the build first.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Every `className={dark ? "A" : "B"}` occurrence across the app source. */
function findCarriers(dir: string): Array<{ file: string; line: number; dark: string; light: string }> {
  const found: Array<{ file: string; line: number; dark: string; light: string }> = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...findCarriers(full));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry) || entry.endsWith(".test.ts")) {
      continue;
    }
    const source = readFileSync(full, "utf8");
    const lines = source.split("\n");
    for (const [index, line] of lines.entries()) {
      const match = /className=\{dark \? "([^"]*)" : "([^"]*)"\}/.exec(line);
      if (match !== null) {
        found.push({ file: full, line: index + 1, dark: match[1]!, light: match[2]! });
      }
    }
  }
  return found;
}

describe("the §86 theme carriers fill their hosts (§87)", () => {
  // One pass over packages/app/src — App.tsx's root carrier + the Modal
  // carriers (NewSheet, EditorSheet) live at different depths.
  const carriers = findCarriers(join(__dirname, ".."));

  it("the carriers exist (the guard must not go silent)", () => {
    // App.tsx's root carrier + the Modal carriers (NewSheet, EditorSheet).
    expect(carriers.length).toBeGreaterThanOrEqual(3);
  });

  it("every carrier carries flex-1 in BOTH branches", () => {
    const offenders = carriers.filter(
      (carrier) => !carrier.dark.includes("flex-1") || !carrier.light.includes("flex-1"),
    );
    for (const offender of offenders) {
      console.error(
        `§87 carrier without flex-1: ${offender.file}:${offender.line} ` +
          `(dark="${offender.dark}", light="${offender.light}")`,
      );
    }
    expect(offenders).toEqual([]);
  });

  it("every dark branch still carries the dark class (the §86 reason carriers exist)", () => {
    const offenders = carriers.filter((carrier) => !carrier.dark.includes("dark"));
    expect(offenders).toEqual([]);
  });
});
