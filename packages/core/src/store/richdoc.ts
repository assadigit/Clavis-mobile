/**
 * CLAVIS — rich-text document plumbing (v1.15.0, DECISIONS §57).
 *
 * Port of internal/store/richdoc.go (desktop v1.16.0, the parity baseline).
 * A whole-document group's stored Document can be rich text: the sentinel
 * comment below followed by the WYSIWYG editor's HTML. The format decision
 * and the rule table live in the desktop's rich-text editor audit; these
 * helpers are the ONE core-side implementation of the plain-text view, used
 * by copies (Store.Copy, GroupCopyText) and the state stats
 * (service redaction). The markdown export/import round-trip deliberately
 * keeps the stored bytes verbatim — the sentinel is a valid HTML comment in
 * markdown, and stripping it would break the re-import.
 *
 * DocumentPlainText is rule-identical to the frontend's richToPlain
 * (frontend/src/components/clavis/editors/rich-text.ts), so the numbers the
 * UI shows and the bytes a copy produces can never disagree:
 *   - `<br>` and closing block tags become newlines,
 *   - every other tag is dropped (formatting does not survive plain copies),
 *   - entities are unescaped,
 *   - 3+ newlines collapse to one blank line, and the ends are trimmed.
 * Plain documents are returned VERBATIM — the §40 byte-exact promise is
 * untouched for every existing document.
 */

/**
 * Prefixes a document stored by the rich-text editor. It is an HTML comment
 * so it renders as nothing in markdown viewers and can never appear in a
 * document's visible text. Must match the frontend rich-text.ts
 * (richdoc.go:34).
 */
export const RichSentinel = "<!--clavis-rich-->";

/*
 * The three rules of richdoc.go:37-39, ported with Go's exact character
 * classes. Go's regexp `\s` is the Perl class [\t\n\f\r] — ASCII only, no
 * \v, no Unicode spaces (Go regexp/syntax PerlGroups) — whereas JS `\s`
 * would also match \v, \u00a0, \u2028, … and could split tags Go keeps
 * whole. The class is spelled out so a `<br\u00a0>` behaves exactly as it
 * does on the desktop: NOT a line break.
 */
const richBrRE = /<br[ \t\n\f\r]*\/?>/gi; // Go: (?i)<br\s*/?>
const richCloseRE =
  /<\/(?:div|p|li|h[1-6]|ul|ol|blockquote|pre|tr)[ \t\n\f\r]*>/gi; // Go: (?i)</(?:div|p|li|h[1-6]|ul|ol|blockquote|pre|tr)\s*>
const richTagRE = /<[^>]*>/g; // Go: (?s)<[^>]*> (the s flag is inert: no dot)

/** Reports whether a stored document carries rich text (richdoc.go:43). */
export function IsRichDocument(doc: string): boolean {
  return doc.startsWith(RichSentinel);
}

/*
 * Go html.UnescapeString (richdoc.go:58), ported for the entity vocabulary
 * the rich-text format can produce. The desktop contract (DECISIONS §57) is
 * the FIVE entities escapeHtml emits — &amp; &lt; &gt; &quot; &#39; — plus
 * the numeric forms; both Go sides and the rule-identical TS richToPlain
 * (rich-text.ts:66-75) agree on exactly that surface, and the sanitizer
 * keeplist means a stored rich document cannot carry other named entities
 * past the editor. The table therefore holds the five names in their HTML5
 * spellings — with the semicolon-less legacy forms the spec defines for
 * amp/lt/gt/quot (apos has none; uppercase AMP/LT/GT/QUOT are legacy too) —
 * and the scanner below applies Go's exact rules for the numeric forms:
 *
 *   - `&#DDD;` / `&#xHHH;` (hex prefix x or X), the trailing `;` optional
 *     in Go's scanner, consumed when it directly follows the digits;
 *   - a reference is INVALID (the `&` stays literal) when it has no digits,
 *     resolves to 0, lands in the surrogate range D800–DFFF, or exceeds
 *     U+10FFFF;
 *   - an unknown name (e.g. `&apos` without `;`, or `&nosuch;`) stays
 *     literal, `&` and all — Go looks up the whole consumed span once and
 *     falls back to the literal ampersand, it does not retry prefixes.
 */
const namedEntities: Record<string, string> = {
  "amp;": "&",
  amp: "&",
  "AMP;": "&",
  AMP: "&",
  "lt;": "<",
  lt: "<",
  "LT;": "<",
  LT: "<",
  "gt;": ">",
  gt: ">",
  "GT;": ">",
  GT: ">",
  "quot;": '"',
  quot: '"',
  "QUOT;": '"',
  QUOT: '"',
  "apos;": "'",
};

function isHexDigit(c: string): boolean {
  return (c >= "0" && c <= "9") || (c >= "a" && c <= "f") || (c >= "A" && c <= "F");
}

function hexValue(c: string): number {
  return c.charCodeAt(0) - (c >= "a" ? 87 : c >= "A" ? 55 : 48);
}

/**
 * One entity attempt at `s[start] === "&"`, Go unescapeEntity-style: returns
 * the consumed length and the decoded text, or null when the reference is
 * invalid (the caller then emits the literal `&` and moves on by one).
 */
function unescapeEntityAt(s: string, start: number): [number, string] | null {
  const i = start + 1;
  if (i >= s.length) return null; // lone trailing '&'
  if (s[i] === "#") {
    let j = i + 1;
    let hex = false;
    if (j < s.length && (s[j] === "x" || s[j] === "X")) {
      hex = true;
      j++;
    }
    let x = 0;
    let digits = 0;
    let overflow = false;
    while (j < s.length) {
      const c = s[j];
      const digit = hex ? isHexDigit(c) : c >= "0" && c <= "9";
      if (digit) {
        x = (hex ? 16 : 10) * x + (hex ? hexValue(c) : c.charCodeAt(0) - 48);
        if (x > 0x10ffff) overflow = true; // Go aborts past MaxRune: literal
        digits++;
        j++;
        continue;
      }
      if (c === ";") j++; // consumed only straight after the digits
      break;
    }
    if (!digits || overflow || x === 0 || (x >= 0xd800 && x <= 0xdfff)) {
      return null;
    }
    return [j - start, String.fromCodePoint(x)];
  }
  /* Named reference: consume the maximal [a-zA-Z0-9] run, then the ';'
     directly behind it, and look the whole span up once (Go's maximum
     consumption, no prefix retry). */
  let k = i;
  while (k < s.length) {
    const c = s[k];
    if ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || (c >= "0" && c <= "9")) {
      k++;
    } else {
      break;
    }
  }
  if (k === i) return null; // '&' followed by no name: literal
  let key = s.slice(i, k);
  let end = k;
  if (k < s.length && s[k] === ";") {
    key += ";";
    end = k + 1;
  }
  const decoded = namedEntities[key];
  if (decoded === undefined) return null;
  return [end - start, decoded];
}

/** html.UnescapeString over the whole body, one pass, no re-scanning. */
function unescapeString(body: string): string {
  let out = "";
  let i = 0;
  while (i < body.length) {
    if (body[i] !== "&") {
      out += body[i];
      i++;
      continue;
    }
    const hit = unescapeEntityAt(body, i);
    if (hit === null) {
      out += "&"; // invalid reference: the ampersand stays literal
      i++;
      continue;
    }
    out += hit[1];
    i += hit[0];
  }
  return out;
}

/**
 * Returns the text copies and stats should carry: the stored document
 * verbatim when it is plain, and the words-without-markup conversion when it
 * is rich. Never called for item values (richdoc.go:50).
 */
export function DocumentPlainText(doc: string): string {
  if (!IsRichDocument(doc)) {
    return doc;
  }
  let body = doc.slice(RichSentinel.length); // strings.TrimPrefix
  body = body.replace(richBrRE, "\n");
  body = body.replace(richCloseRE, "\n");
  body = body.replace(richTagRE, "");
  body = unescapeString(body); // html.UnescapeString (richdoc.go:58)
  body = body.replaceAll("\r\n", "\n"); // CRLF pairs only — a lone \r survives, as in Go
  while (body.includes("\n\n\n")) {
    body = body.replaceAll("\n\n\n", "\n\n"); // 3+ newlines → one blank line
  }
  return body.replace(/^\n+|\n+$/g, ""); // strings.Trim(body, "\n") — newlines only, never spaces
}
