/**
 * CLAVIS — dotenv quoting rules (SPEC §5.2).
 *
 * Ported one-to-one from the desktop's internal/exchange/dotenv.go (v1.16.0,
 * commit 194648b — the parity baseline of 01-ANALYSIS.md). Go line numbers
 * cite every non-obvious parity choice.
 *
 * THE algorithm (single documented implementation; the frontend mirrors it):
 * - A value needs quoting when it contains a newline, a double quote, a
 *   backslash, or leading/trailing spaces, tabs or CR characters.
 * - Escapes inside quotes: `\n` for newline, `\"` for quote, `\\` for
 *   backslash. `\r` and `\t` pass through raw.
 * - A group block is its lines joined with "\n" and NO trailing newline.
 * - Keys are deduped with `_2`, `_3`… suffixes; an empty key becomes "KEY".
 *
 * RE2 → ECMAScript translation notes (apply to every pattern in this file):
 * - Go's RE2 `\s` is the ASCII class [\t\n\f\r ] (Go regexp/syntax docs);
 *   JavaScript `\s` additionally matches Unicode spaces (NBSP, U+2028, …).
 *   Every Go `\s` is therefore spelled as the ASCII class so matching stays
 *   byte-identical (dotenv.go:104).
 * - RE2 `^`/`$` without (?m) anchor at start/end of text — the same holds
 *   for JavaScript without the m flag.
 */

// dotenv.go:19 — `^[A-Za-z_][A-Za-z0-9_]*=`
const keyRe = /^[A-Za-z_][A-Za-z0-9_]*=/;

// dotenv.go:26-27 — leading `^[ \t\r]` / trailing `[ \t\r]$`
const leadingEdgeRe = /^[ \t\r]/;
const trailingEdgeRe = /[ \t\r]$/;

/**
 * NeedsDotenvQuoting reports whether a value must be written quoted.
 * (dotenv.go:22)
 */
export function NeedsDotenvQuoting(value: string): boolean {
  if (value.length === 0) {
    return false;
  }
  const leading = leadingEdgeRe.test(value);
  const trailing = trailingEdgeRe.test(value);
  return (
    value.includes("\n") ||
    value.includes('"') ||
    value.includes("\\") ||
    leading ||
    trailing
  );
}

/**
 * DotenvEscape escapes \ " and newline. (dotenv.go:36)
 */
export function DotenvEscape(value: string): string {
  // Go strings.NewReplacer(`\`, `\\`, `"`, `\"`, "\n", `\n`) — one pass,
  // argument-order priority. The three patterns are disjoint single
  // characters and no replacement output contains a later pattern, so
  // sequential replaces reproduce the replacer exactly.
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n");
}

/**
 * FormatDotenvLine renders one KEY=value line with the quoting rules.
 * (dotenv.go:42)
 */
export function FormatDotenvLine(key: string, value: string): string {
  if (NeedsDotenvQuoting(value)) {
    return key + '="' + DotenvEscape(value) + '"';
  }
  return key + "=" + value;
}

/**
 * ParseDotenvValue unescapes a value that was (possibly) written quoted.
 * (dotenv.go:50)
 */
export function ParseDotenvValue(raw: string): string {
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    const inner = raw.slice(1, raw.length - 1);
    // Go strings.NewReplacer(`\n`, "\n", `\"`, `"`, `\\`, `\`) — one pass,
    // argument-order priority, non-overlapping. A single regex alternation
    // in the same order reproduces it exactly; sequential replaces would
    // NOT (e.g. `\\n` must unescape to `\n`, not `\` + newline).
    return inner.replace(/\\n|\\"|\\\\/g, (esc) => {
      switch (esc) {
        case "\\n":
          return "\n";
        case '\\"':
          return '"';
        default:
          return "\\";
      }
    });
  }
  return raw;
}

/**
 * Member is a KEY=value pair of a group block. (dotenv.go:60; the Go struct
 * tags `json:"key"` / `json:"value"` become the property names.)
 */
export interface Member {
  key: string;
  value: string;
}

/**
 * FormatGroupBlock joins members with "\n" and no trailing newline.
 * (dotenv.go:66)
 */
export function FormatGroupBlock(members: Member[]): string {
  const lines = members.map((m) => FormatDotenvLine(m.key, m.value));
  return lines.join("\n");
}

/** The result of ParseDotenvLine — Go's `(key, value string, ok bool)` triple. */
export interface DotenvLine {
  key: string;
  value: string;
  ok: boolean;
}

/**
 * ParseDotenvLine splits one line; ok=false when it is not KEY=value.
 * (dotenv.go:75)
 */
export function ParseDotenvLine(line: string): DotenvLine {
  let l = line;
  l = trimSuffix(l, "\r"); // tolerate CRLF files
  if (!keyRe.test(l)) {
    return { key: "", value: "", ok: false };
  }
  // The "=" is ASCII and keyRe guarantees only [A-Za-z0-9_] precedes it, so
  // the JS code-unit index selects the same substrings Go's byte index does.
  const eq = l.indexOf("=");
  return {
    key: l.slice(0, eq),
    value: ParseDotenvValue(l.slice(eq + 1)),
    ok: true,
  };
}

/* ------------------------- tolerant paste parsing ------------------------- */
//
// v1.6.0 (DECISIONS.md §45): the group-creation paste box used to accept ONLY
// strict `KEY=value` lines — anything else (`GitHub token: ghp_…`, spaced
// `KEY = value`, markdown bullets) silently produced an EMPTY group and threw
// the pasted credentials away. ParseCredentialLine is the tolerant parser
// shared by the store and mirrored in the frontend preview:
//
//      KEY=value            → name=KEY, key=KEY          (classic .env)
//      KEY = value          → spaces around the separator are fine
//      Name: value          → name=Name, key=AutoKey(Name)
//      DATABASE_URL: x      → a valid var name before ":" keeps itself as the key
//      - KEY=value / * x    → leading markdown bullets and "N." numbering are fine
//      # comment / blank    → skipped cleanly, never counted as bad lines
//
// A colon line with an EMPTY value is NOT a credential ("My credentials:" is
// prose, not a key) — it returns ok=false so callers count it as skipped.

// bulletRe strips markdown list prefixes ("- ", "* ", "• ", "+ ", "3. ").
// dotenv.go:104 — `^\s*(?:[-*•+]|\d+[.)])\s+` with RE2 \s → ASCII class.
const bulletRe = /^[\t\n\f\r ]*(?:[-*•+]|\d+[.)])[\t\n\f\r ]+/;

// varNameRe matches a plain dotenv variable name before a separator.
// dotenv.go:107 — `^[A-Za-z_][A-Za-z0-9_]*$`
const varNameRe = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * IsSkippablePasteLine reports a blank line or a # comment — pastes commonly
 * carry both, and neither is an error. (dotenv.go:111)
 */
export function IsSkippablePasteLine(line: string): boolean {
  const l = trimSuffix(line, "\r");
  return trimSpace(l) === "" || trimSpace(l).startsWith("#");
}

/**
 * ParsedCredential is one line of a pasted credentials block. (dotenv.go:117)
 */
export interface ParsedCredential {
  /** human item name ("GitHub token") */
  name: string;
  /** dotenv key (GITHUB_TOKEN); AutoKey applied when needed */
  key: string;
  value: string;
}

/** Go's zero `ParsedCredential{}` returned alongside ok=false. */
function zeroCredential(): ParsedCredential {
  return { name: "", key: "", value: "" };
}

/**
 * ParseCredentialLine parses one pasted line tolerantly. ok=false means the
 * line is not a credential (the caller skips it; the UI counts it).
 * (dotenv.go:125)
 */
export function ParseCredentialLine(line: string): {
  ok: boolean;
  credential: ParsedCredential;
} {
  let l = trimSuffix(line, "\r");
  // Go bulletRe.ReplaceAllString — the pattern is ^-anchored, so at most one
  // match exists and a single non-global replace is equivalent.
  l = l.replace(bulletRe, "");
  if (IsSkippablePasteLine(l)) {
    return { ok: false, credential: zeroCredential() };
  }
  l = trimSpace(l);
  if (l === "") {
    return { ok: false, credential: zeroCredential() };
  }
  // Separator: the FIRST "=" or ":" wins, whichever comes first (a value may
  // itself contain colons — "URL: https://…" must keep them). Both indices
  // point at ASCII separators, so slicing and the co<eq comparison behave
  // exactly like Go's byte indices.
  const eq = l.indexOf("=");
  const co = l.indexOf(":");
  let sep = eq;
  let isColon = false;
  if (co >= 0 && (eq < 0 || co < eq)) {
    sep = co;
    isColon = true;
  }
  if (sep <= 0) {
    return { ok: false, credential: zeroCredential() };
  }
  const rawName = trimSpace(l.slice(0, sep));
  const value = ParseDotenvValue(trimSpace(l.slice(sep + 1)));
  if (rawName === "") {
    return { ok: false, credential: zeroCredential() };
  }
  if (isColon) {
    // "Name: value" needs a non-empty value — "My credentials:" is prose.
    if (value === "") {
      return { ok: false, credential: zeroCredential() };
    }
    // A bare URL ("https://api.example.com") is not "https" = "//api…";
    // a colon followed by "//" is a scheme, not a separator.
    if (value.startsWith("//")) {
      return { ok: false, credential: zeroCredential() };
    }
    if (varNameRe.test(rawName)) {
      return { ok: true, credential: { name: rawName, key: rawName, value } };
    }
    return {
      ok: true,
      credential: { name: rawName, key: AutoKey(rawName), value },
    };
  }
  // "KEY = value": a valid var name keeps itself; a free-form left side
  // ("GitHub token = x") becomes the name with an AutoKey key.
  if (varNameRe.test(rawName)) {
    return { ok: true, credential: { name: rawName, key: rawName, value } };
  }
  return {
    ok: true,
    credential: { name: rawName, key: AutoKey(rawName), value },
  };
}

/**
 * ParseCredentialBlock parses a whole pasted block, returning the credentials
 * (in paste order) and the number of non-blank, non-comment lines that did
 * not parse. Keys are deduped exactly like group copies (§4.2) so the block
 * round-trips. (dotenv.go:178)
 */
export function ParseCredentialBlock(text: string): {
  creds: ParsedCredential[];
  bad: number;
} {
  const pairs: { name: string; key: string; value: string }[] = [];
  let bad = 0;
  for (const raw of text.split("\n")) {
    if (IsSkippablePasteLine(raw)) {
      continue;
    }
    const { ok, credential: c } = ParseCredentialLine(raw);
    if (!ok) {
      bad++;
      continue;
    }
    pairs.push({ name: c.name, key: c.key, value: c.value });
  }
  const keys = DedupeKeys(pairs.map((p) => p.key));
  const creds = pairs.map((p, i) => ({
    name: p.name,
    key: keys[i],
    value: p.value,
  }));
  return { creds, bad };
}

/**
 * LooksLikeDotenv is true when every non-blank line is KEY=value (≥1 line).
 * (dotenv.go:205)
 */
export function LooksLikeDotenv(text: string): boolean {
  let seen = 0;
  for (const line of splitLines(text)) {
    if (trimSpace(line) === "") {
      continue;
    }
    if (!ParseDotenvLine(line).ok) {
      return false;
    }
    seen++;
  }
  return seen > 0;
}

/**
 * DedupeKeys dedupes keys: duplicates get _2, _3… Empty keys become "KEY".
 * The suffixed form probes forward until it is free, so a name like A_2
 * that already exists never collides with a later duplicate of A.
 * (dotenv.go:229)
 */
export function DedupeKeys(keys: string[]): string[] {
  const used = new Set<string>();
  const out = new Array<string>(keys.length);
  for (let i = 0; i < keys.length; i++) {
    const raw = keys[i];
    let key = raw;
    if (trimSpace(raw) === "") {
      key = "KEY";
    }
    if (!used.has(key)) {
      used.add(key);
      out[i] = key;
      continue;
    }
    for (let n = 2; ; n++) {
      const candidate = key + "_" + itoa(n);
      if (!used.has(candidate)) {
        used.add(candidate);
        out[i] = candidate;
        break;
      }
    }
  }
  return out;
}

// dotenv.go:254 — hand-rolled itoa; identical to String(n) for every n the
// dedupe loop produces (n ≥ 2). Kept as a named helper to mirror the Go code.
function itoa(n: number): string {
  return String(n);
}

/**
 * AutoKey generates a variable name from an item name (§4.2): uppercase,
 * spaces and symbols to underscores. "GitHub token" → GITHUB_TOKEN.
 * (dotenv.go:270)
 */
export function AutoKey(name: string): string {
  return autoKeyWithFallback(name, "KEY");
}

/**
 * FieldKey is the dotenv key of one custom field (desktop v1.17.0 §59): the
 * same transformation as AutoKey, but an EMPTY transformed name becomes
 * FIELD (a field literally named "key" still maps to KEY — the fallback
 * applies only when the transformation eats the whole name, e.g. a
 * non-ASCII name). (dotenv.go, the autoKeyWithFallback refactor.)
 */
export function FieldKey(name: string): string {
  return autoKeyWithFallback(name, "FIELD");
}

function autoKeyWithFallback(name: string, emptyFallback: string): string {
  const key = goToUpper(name);
  let b = "";
  let prev = false;
  for (const r of key) {
    // for..of yields whole code points like Go's range over a string. Only
    // ASCII can hit the keep branch; an astral code point yields its high
    // surrogate here, which falls to the "_" branch exactly like Go's rune
    // comparison does.
    const c = r.charCodeAt(0);
    if ((c >= 0x41 && c <= 0x5a) || (c >= 0x30 && c <= 0x39)) {
      b += r;
      prev = false;
    } else if (!prev) {
      b += "_";
      prev = true;
    }
  }
  const out = b.replace(/^_+|_+$/g, ""); // strings.Trim(out, "_") — dotenv.go:284
  if (out === "") {
    return emptyFallback;
  }
  return out;
}

// Go strings.ToUpper applies the SIMPLE (single-rune) Unicode mapping per
// rune (dotenv.go:271); JS toUpperCase applies the FULL mapping, which
// expands a handful of code points (ß→SS, ﬁ→FI, ŉ→ʼN, ᾀ→ἈΙ, … — verified
// against this runtime). For every expanding code point Go's simple mapping
// is the identity, so the Go result is reproduced by uppercasing per code
// point and keeping the original whenever the full mapping expands. This
// matters: AutoKey("Paßwort") is PA_WORT on the desktop, not PASSWORT.
function goToUpper(s: string): string {
  let out = "";
  for (const c of s) {
    const up = c.toUpperCase();
    out += [...up].length > 1 ? c : up;
  }
  return out;
}

/* ------------------------- Go strings-package shims ------------------------- */
// The Go file leans on the standard library; these private helpers reproduce
// the EXACT semantics of the used strings functions. Go shares them inside
// the package (and markdown.go uses splitLines/TrimSpace too — its twin
// copies live in markdown.ts, because exporting them here would widen the
// public API beyond the Go package's own exported surface).

// splitLines splits on \n, \r\n or lone \r. (dotenv.go:220)
function splitLines(text: string): string[] {
  return text.replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
}

// strings.TrimSuffix — strips one trailing occurrence of the suffix.
function trimSuffix(s: string, suffix: string): string {
  return s.endsWith(suffix) ? s.slice(0, s.length - suffix.length) : s;
}

// Go unicode.IsSpace (the White_Space set): \t \n \v \f \r space, U+0085,
// U+00A0, U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000.
// This is NOT the set JS `\s` or String#trim uses (they swap U+0085 for
// U+FEFF), so the class is spelled out. No White_Space code point is astral,
// so testing per UTF-16 unit is exact.
const goSpaceRe =
  /[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/;

// strings.TrimSpace — trims the unicode.IsSpace set from both ends.
function trimSpace(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && goSpaceRe.test(s.charAt(start))) {
    start++;
  }
  while (end > start && goSpaceRe.test(s.charAt(end - 1))) {
    end--;
  }
  return s.slice(start, end);
}
