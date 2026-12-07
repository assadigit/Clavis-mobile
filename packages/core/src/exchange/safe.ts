/**
 * CLAVIS — filesystem-safe names (Windows).
 *
 * Ported one-to-one from the desktop's internal/exchange/safe.go (v1.16.0,
 * commit 194648b — the parity baseline of 01-ANALYSIS.md).
 *
 * \ / : * ? " < > | and control characters become "_", underscore runs
 * collapse, spaces and dots are trimmed from the ends, reserved device names
 * (CON, PRN, AUX, NUL, COM1-9, LPT1-9) get a trailing "_", fallback
 * "export".
 */

// safe.go:16-19. Go RE2 → ECMAScript: `(?i)` becomes the `i` flag (the
// matched letters are ASCII, where both engines case-fold identically);
// `\x00-\x1f` is the same ASCII control range in both. The `g` flags mirror
// ReplaceAllString's replace-all semantics — edgeDots can match twice (the
// leading and the trailing run).
const unsafeChars = /[\x00-\x1f\\/:*?"<>|]/g;
const underscore = /_+/g;
const edgeDots = /^[ .]+|[ .]+$/g;
const reserved = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i;

/**
 * SafeFilename makes a name safe as a Windows file name. (safe.go:23)
 */
export function SafeFilename(name: string): string {
  let s = name.replace(unsafeChars, "_");
  s = s.replace(underscore, "_");
  s = s.replace(edgeDots, "");
  if (s === "") {
    s = "export";
  }
  if (reserved.test(s)) {
    s = s + "_";
  }
  return s;
}
