import { describe, it, expect } from "vitest";
import { marshalJSON } from "./json";

// Mobile-side pins for the marshal shim (no Go counterpart exists — Go's
// encoder IS the stdlib). These pin the Go↔JS hazards documented in json.ts:
// the whole D3 byte-exactness chain rests on this shim.
describe("marshalJSON parity pins", () => {
  it("two_space_indent_and_no_trailing_newline", () => {
    expect(marshalJSON({ a: 1, b: [1, 2] })).toBe(
      '{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}',
    );
  });

  it("no_html_escaping", () => {
    // Go runs SetEscapeHTML(false); JSON.stringify never escapes these.
    expect(marshalJSON({ s: "<a>&b" })).toBe('{\n  "s": "<a>&b"\n}');
  });

  it("u2028_u2029_are_escaped", () => {
    // Go's encoder escapes LINE/PARAGRAPH SEPARATOR unconditionally, even
    // with SetEscapeHTML(false); JSON.stringify leaves them raw — json.ts
    // re-escapes them. Both characters occur in text pasted from the web.
    expect(marshalJSON({ s: "a\u2028b\u2029c" })).toBe(
      '{\n  "s": "a\\u2028b\\u2029c"\n}',
    );
  });

  it("control_characters_match_go", () => {
    // \n and \t use their short forms on both sides; other control chars are
    // \u00XX on both sides.
    expect(marshalJSON({ s: "a\nb\tc\u0001d" })).toBe(
      '{\n  "s": "a\\nb\\tc\\u0001d"\n}',
    );
  });

  it("non_ascii_stays_raw_utf8", () => {
    expect(marshalJSON({ s: "ke\u00dfwort \u00f1" })).toBe(
      '{\n  "s": "ke\u00dfwort \u00f1"\n}',
    );
  });
});
