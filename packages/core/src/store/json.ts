/**
 * Byte-exact JSON marshaling for `clavis-data.json` (fixed constraint D3).
 *
 * Desktop Go writes the vault with `json.Encoder` configured
 * `SetIndent("", "  ")` + `SetEscapeHTML(false)`, and strips the encoder's
 * trailing newline. That produces, and this function must produce, exactly:
 *
 *  - two-space indentation (JSON.stringify(value, null, 2) — identical shape);
 *  - `<`, `>`, `&` NOT escaped (JSON.stringify never escapes them);
 *  - U+2028 LINE SEPARATOR and U+2029 PARAGRAPH SEPARATOR escaped as
 *    `\u2028`/`\u2029` — Go's encoder does this unconditionally, even with
 *    SetEscapeHTML(false); JSON.stringify leaves them raw, so we re-escape
 *    them here. (Both characters occur in text pasted from the web, so this
 *    is a real parity hazard, not a theoretical one.);
 *  - no trailing newline;
 *  - keys in Go struct-declaration order with `omitempty` keys absent —
 *    JSON.stringify preserves insertion order, so every object built for
 *    marshaling MUST insert keys in the Go struct's declaration order and
 *    omit keys exactly where the Go tags say `omitempty`.
 *
 * Any change to this file is a format-compatibility event (D3/D52).
 */
export function marshalJSON(value: unknown): string {
  return JSON.stringify(value, null, 2)
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
