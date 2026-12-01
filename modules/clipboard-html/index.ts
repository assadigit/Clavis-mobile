/**
 * modules/clipboard-html — the ONE local native module (D31/D41, write-only).
 *
 * The JS side of this package is TYPES + the module name ONLY: the native
 * surface is resolved by the app's adapter (packages/app/src/core/
 * clipboardPort.ts) through `requireOptionalNativeModule` from "expo",
 * which resolves in the APP's context. Importing "expo" here would break
 * Metro resolution for this workspace package (the monorepo's isolated
 * store does not hoist expo to the repo root), and a types-only index
 * keeps the module's JS payload empty — exactly what a thin native
 * wrapper wants.
 *
 * Scope (D41, write-only — nothing else):
 * - write(text, html?, sensitive?, autoClearMs?) — sets the clipboard;
 *   `sensitive` sets Android's EXTRA_IS_SENSITIVE (API 33 floor, D60 — no
 *   legacy branches); `html` is the rich-text flavor (desktop D§57
 *   text/html + text/plain); `autoClearMs` schedules the D19 60-second
 *   clear NATIVELY (JS timers die with backgrounding; the clear must not).
 * - clear() — immediate clear.
 *
 * No reads, no paste observation, no other methods.
 */

/** The native module's registered name (ModuleDefinition Name()). */
export const CLIPBOARD_MODULE_NAME = "ClipboardHtml";

/** The native surface, as the Expo module implements it (all arguments
 *  positional; nullable optionals pass null). */
export interface NativeClipboardModule {
  /** Puts text on the clipboard. Returns whether the write succeeded. */
  write(
    text: string,
    html: string | null,
    sensitive: boolean,
    autoClearMs: number | null,
  ): boolean;
  /** Clears the clipboard immediately. */
  clear(): void;
}

/** The D19 auto-clear interval: every copy clears 60 s later. */
export const AUTO_CLEAR_MS = 60_000;
