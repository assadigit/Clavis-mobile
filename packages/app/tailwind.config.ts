/**
 * The Tailwind config (NativeWind v4, D61) — packages/tokens is the single
 * source of truth for every color/size value (D26/D27: the desktop's
 * Bitwarden-derived palette verbatim); this config DERIVES the theme from it.
 * No hex/px/ms literal ever appears in app source — classes only.
 *
 * Slot → real token path (integration collapsed the parallel-task candidate
 * system to the landed tokens.ts shape): light slots read tokens.light.*,
 * the -night slots read tokens.dark.* and pair with Tailwind's `dark:`
 * variant (media strategy = the OS color scheme, D27/D61/D66).
 *
 * The type scale is Tailwind's (the desktop's 8-pt rhythm); `borderRadius`
 * uses the built-in scale where rounded-xl = 12 and rounded-lg = 8 (§7's
 * --radius-panel/--radius-row).
 */

import { tokens } from "@clavis/tokens";
import type { Config } from "tailwindcss";

/** Every theme slot this app's classes reference (bg-brand, text-ink, …). */
const TOKEN_SLOTS = {
  brand: "light.colorPrimary",
  onBrand: "light.textOnPrimary",
  canvas: "light.backdropBase",
  "canvas-night": "dark.backdropBase",
  surface: "light.glassBg",
  "surface-night": "dark.glassBg",
  ink: "light.text",
  "ink-night": "dark.text",
  "ink-muted": "light.textMuted",
  "ink-muted-night": "dark.textMuted",
  line: "light.glassBorder",
  "line-night": "dark.glassBorder",
} as const;

type ThemeColors = { -readonly [K in keyof typeof TOKEN_SLOTS]: string };

/** Reads `a.b` paths out of the tokens object. */
function readPath(source: unknown, path: string): unknown {
  let current: unknown = source;
  for (const segment of path.split(".")) {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/** Maps the slots onto Tailwind colors — loudly: a missing slot fails the build. */
function resolveColors(): ThemeColors {
  const colors = {} as ThemeColors;
  const missing: string[] = [];
  for (const slot of Object.keys(TOKEN_SLOTS) as Array<keyof typeof TOKEN_SLOTS>) {
    const value = readPath(tokens, TOKEN_SLOTS[slot]);
    if (typeof value === "string" && value !== "") {
      colors[slot] = value;
    } else {
      missing.push(`${slot} → ${TOKEN_SLOTS[slot]}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `tailwind.config: @clavis/tokens is missing theme slots: ${missing.join(", ")}. ` +
        "Update TOKEN_SLOTS in packages/app/tailwind.config.ts (D26/D61).",
    );
  }
  return colors;
}

const config: Config = {
  content: ["./index.ts", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: resolveColors(),
    },
  },
};

export default config;
