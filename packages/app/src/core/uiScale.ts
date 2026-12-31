/**
 * The interface scale (the ui-scale round, docs/ui-scale/SPEC.md §3–§4):
 * Small / Normal / Large — the owner's WhatsApp-style "Interface size"
 * ask. Normal is the new default; Large is today's v0.46.7 look kept
 * exactly; Small stays larger than the pre-redesign rhythm (the spec's
 * §2 rules hold at every preset: no touch under 48, no text under 13).
 *
 * The preference is app-local, exactly the theme's shape (theme.ts):
 * a SecureStore item in the KV namespace (never the keyPort's KEY_ITEM —
 * that one is wiped), parse-defended so an absent/corrupt/unknown value
 * falls to the default and a keystore read failure never blocks boot.
 * "Start from scratch" leaves it alone BY CONSTRUCTION: the reset
 * (resetAllData) wipes the VAULT and its backups; this module owns only
 * its own item and the two verbs below touch nothing else — the
 * recentMarks/sortPref seam, verified the same way (the reset-path pin in
 * uiScale.test.ts holds the posture).
 *
 * The scale renders through per-suffixed Tailwind classes (the config's
 * perScale families: `min-h-row-sm/-nm/-lg` …), so a seat's density is a
 * CLASS STRING, resolved once per render from the context below — the
 * sc() helper maps a class list onto the current scale's suffixes.
 *
 * Why not one rem knob (recorded so nobody re-walks the dead end): the
 * metro pipeline inlines rem→dp at build time for every statically
 * compiled class; a runtime rem only serves dynamically resolved styles,
 * and the seats that would need it are the statically compiled ones.
 * Sizes can only change through per-scale class variants.
 */

import * as SecureStore from "expo-secure-store";
import { createContext, useContext } from "react";

/** The stored preference. */
export type UiScale = "small" | "normal" | "large";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
export const UI_SCALE_ITEM = "clavis.mobile.uiScale";

const VALID: ReadonlySet<string> = new Set(["small", "normal", "large"]);

/** The stored default — the spec's own decision (§14): the new Normal. */
export const DEFAULT_UI_SCALE: UiScale = "normal";

/** Parses a stored value defensively (an unknown string → the default). */
function parseScale(stored: string | null): UiScale {
  return stored !== null && VALID.has(stored) ? (stored as UiScale) : DEFAULT_UI_SCALE;
}

/** Reads the persisted preference (null/absent/corrupt → "normal"). */
export async function loadUiScale(): Promise<UiScale> {
  try {
    return parseScale(await SecureStore.getItemAsync(UI_SCALE_ITEM));
  } catch {
    // A keystore read failure must never block boot — the default holds.
    return DEFAULT_UI_SCALE;
  }
}

/** Persists the choice. A write failure keeps the app on the in-memory
 *  choice for this process (the next launch re-reads the old value). */
export async function saveUiScale(scale: UiScale): Promise<void> {
  try {
    await SecureStore.setItemAsync(UI_SCALE_ITEM, scale);
  } catch {
    // Same policy as loadUiScale: appearance must never crash the app.
  }
}

/* ── The render side: the context + the sc() class mapper ──────────────── */

/** The scale context — one provider on the app root (App.tsx). A React
 *  context flows through an RN Modal's content (the Modal is a host
 *  component in the same React tree — only the NATIVE view hierarchy
 *  moves), so every Modal-mounted seat resolves sc() without its own
 *  provider; the spec's §86 belt-and-braces arm is satisfied by
 *  construction, proven in the harness (a Modal-sized seat resolving the
 *  suffix). The theme needed per-modal carriers because its dark: variants
 *  resolve from a CLASS on the carrier — a NativeWind compilation
 *  concern sc() does not share: its class strings are complete. */
export const UiScaleContext = createContext<UiScale>(DEFAULT_UI_SCALE);

/** The current scale (context read; the provider rides the app root). */
export function useUiScale(): UiScale {
  return useContext(UiScaleContext);
}

/** The scaled class families (exactly the config's perScale builds + the
 *  safelist patterns — never the unscaled touch/tab/radius/searchMax
 *  seats, and never Tailwind's own scale). The screen padding family
 *  (p-screen / px-screen / … — the §2 screen/card padding row) joins the
 *  Phase-3 audit: the 16dp family (p-4/px-4/py-4) moved there; the
 *  tighter 12dp inner family (p-3/px-3), the 24dp dialog frame (px-6)
 *  and the gaps stay constants at every preset (like the radii). */
const SCALED = /^(?:text-(?:title|section|row|body|button|detail)|min-h-(?:toolbar|cta|row|menu|bar)|h-(?:toolbar|cta|tile|glyph|pill|bar)|w-(?:toolbar|tile|glyph|pill)|(?:p|px|py|pt|pb|pl|pr)-screen)$/;
const SUFFIX: Record<UiScale, string> = { small: "-sm", normal: "-nm", large: "-lg" };

/** The pure rule: every scaled token in a class list gains the scale's
 *  suffix; unscaled tokens pass through untouched — a whole class string
 *  can ride one call (`sc("min-h-row text-row rounded-card bg-surface")`
 *  → only the two sized seats suffix). Empty/whitespace-safe. */
export function scaleClasses(scale: UiScale, classes: string): string {
  const suffix = SUFFIX[scale];
  return classes
    .split(/\s+/)
    .filter((token) => token !== "")
    .map((token) => (SCALED.test(token) ? token + suffix : token))
    .join(" ");
}

/** The tiny helper the spec names: a hook-bound `sc` that maps class
 *  lists onto the current scale. `const sc = useSc()` then
 *  `className={sc("min-h-row text-row")}`. */
export function useSc(): (classes: string) => string {
  const scale = useUiScale();
  return (classes: string) => scaleClasses(scale, classes);
}
