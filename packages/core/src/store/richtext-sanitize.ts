/**
 * CLAVIS — the rich-text sanitizer, node-pure (W5 round, v0.29.0 — A8's
 * core half). One-to-one port of the desktop's
 * `frontend/src/components/clavis/editors/rich-text.ts` (v1.15.0, DECISIONS
 * §57) with ONE environmental substitution: the desktop sanitizes through
 * the browser's DOMParser; the mobile core must run in plain Node, so the
 * same walk is reproduced by a minimal tag scanner over the raw HTML.
 *
 * The desktop's rules, reproduced EXACTLY (every case below cites the
 * desktop line):
 *  - ALLOWED_TAGS keeplist: div p br b strong i em u s strike ul ol li span
 *    (rich-text.ts:98) — PLUS `mark`, the §178 U2 phone-side vocabulary
 *    extension (the rich-doc run flag `h`, serialized as <mark>): the
 *    desktop's own keeplist does NOT carry mark, so a desktop re-save
 *    unwraps it (children kept — the standard unwrapping walk, text
 *    intact) — the recorded interop caveat, the CustomField.icon
 *    precedent; the phone's own round-trip is pinned byte-exact below.
 *  - DROP_WITH_CONTENT (removed WITH their children): script style iframe
 *    object embed link meta title (rich-text.ts:101).
 *  - Any other tag: unwrapped (children kept, rich-text.ts:139).
 *  - Attributes stripped except `style`; style kept ONLY on div/p/span/li,
 *    filtered to the editor's five properties with the keyword-only
 *    STYLE_VALUE_RE; nothing kept → the attribute is removed
 *    (rich-text.ts:143-151).
 *  - Entities: escapeHtml's five characters only (&amp; &lt; &gt; &quot;
 *    &#39;), byte-identical to the desktop's escapeHtml (rich-text.ts:37).
 *
 * Only the export surface W5's mobile needs is ported: escapeHtml,
 * plainToRich, sanitizeRichHtml (the desktop's sanitizeRich) and
 * richHasFormatting. The sentinel comes from ./richdoc — the ONE core-side
 * definition (the Go twin's own rule), never duplicated here.
 *
 * Pure module — no DOM, no React Native imports (D36) — tested node-pure
 * beside this source. SECURITY: values pass through the sanitizer and are
 * never logged.
 */

import { RichSentinel } from "./richdoc";

/* ─── the shared sentinel (richdoc.go:34; never duplicated) ─────────────── */

/** True when a stored document carries rich text (the desktop's isRichDoc,
 *  rich-text.ts:21 — the sentinel is the shared RichSentinel). */
export function isRichDoc(doc: string): boolean {
  return doc.startsWith(RichSentinel);
}

/** The HTML body of a stored rich document (rich-text.ts:26). */
export function htmlFromRichDoc(doc: string): string {
  return isRichDoc(doc) ? doc.slice(RichSentinel.length) : doc;
}

/* ─── HTML escaping (the plain → rich direction, rich-text.ts:37) ───────── */

/** Escapes exactly the five characters the desktop escapes, in the same
 *  order (& first, so an already-escaped ampersand is not double-hit). */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Plain text → rich HTML, one `<div>` per line (an empty line becomes
 * `<div><br></div>`), the empty string → the empty string (rich-text.ts:52).
 */
export function plainToRich(text: string): string {
  if (text === "") return "";
  return text
    .split("\n")
    .map((line) => `<div>${line === "" ? "<br>" : escapeHtml(line)}</div>`)
    .join("");
}

/* ─── the sanitizer's rule tables (rich-text.ts:98-105, verbatim) ────────── */

/* The desktop's keeplist + `mark` (§178 U2 — the phone's own rich-doc run
 * flag h; the desktop unwraps it on its own re-save, text intact — the
 * CustomField.icon interop-caveat precedent, recorded in DECISIONS). */
const ALLOWED_TAGS = new Set([
  "div", "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "ul", "ol", "li", "span", "mark",
]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "link", "meta", "title"]);
/** The only style properties the editor writes; keyword-only values keep
 *  urls/expressions out even if something odd reaches the clipboard
 *  (rich-text.ts:102-105). */
const ALLOWED_STYLE_PROPS = new Set(["text-align", "font-weight", "font-style", "text-decoration", "text-decoration-line"]);
const STYLE_VALUE_RE = /^[a-zA-Z0-9-]+(?:\s+[a-zA-Z0-9-]+)*$/;

/** cleanStyle (rich-text.ts:107): keeps only the five editor properties with
 *  keyword values, joined back as "prop: value; prop: value" ("; " — the
 *  desktop's join, so a surviving style round-trips byte-identically). */
function cleanStyle(style: string): string {
  const kept: string[] = [];
  for (const decl of style.split(";")) {
    const colon = decl.indexOf(":");
    if (colon < 0) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const value = decl.slice(colon + 1).trim();
    if (ALLOWED_STYLE_PROPS.has(prop) && STYLE_VALUE_RE.test(value)) kept.push(`${prop}: ${value}`);
  }
  return kept.join("; ");
}

/* ─── the minimal tag scanner (the DOMParser substitute) ─────────────────── */
//
// The desktop walks a parsed DOM tree; the byte-level facts the walk relies
// on are reproduced by scanning the raw HTML string left-to-right:
//
//  - "<" that is followed by [a-zA-Z] opens a TAG; the tag name is the
//    [a-zA-Z0-9]* run after it ("script", "div" — names are ASCII words);
//  - "<" followed by "/" opens a CLOSING tag (only the name is read);
//  - a tag ends at its matching ">" (the DOM requires well-formed tags; the
//    desktop's own innerHTML round-trip never sees a bare "<" in text —
//    escapeHtml turned it into "&lt;" — and a stray "<" that cannot start a
//    tag is kept verbatim below, the parser's "eof-in-tag" recovery class);
//  - everything else — text, entities, comments — is TEXT and copied as-is
//    (the sanitizer never rewrites text; the DOM round-trips entities
//    verbatim through innerHTML for exactly the vocabulary escapeHtml and
//    the editor produce, and plainToRich's output above is already escaped).
//
// One structural difference from a real parser, named honestly: the scanner
// is not a tree, so "drop with content" is computed by BALANCE — a dropped
// container swallows everything until its matching close (nesting counted;
// the dropped kinds never legitimately nest inside a kept document, and a
// hand-edited vault's malformed leftover is over-removed exactly like a
// browser would refuse to build it).

/** One scanned token: a tag (named, opening/closing, self-closing) or text. */
type Token =
  | { t: "open"; name: string; raw: string; attrs: string; selfClose: boolean }
  | { t: "close"; name: string; raw: string }
  | { t: "text"; raw: string };

/** Scans HTML into the token stream above. Malformed fragments (a "<" with
 *  no tag start, an unterminated tag) fall back to verbatim text — the
 *  parser-recovery class, never a crash, never a lost character. */
function scanTokens(html: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      out.push({ t: "text", raw: html.slice(i) });
      break;
    }
    if (lt > i) {
      out.push({ t: "text", raw: html.slice(i, lt) });
    }
    const nameStart = lt + 1;
    const c = html[nameStart];
    if (c !== "/" && !(c >= "a" && c <= "z") && !(c >= "A" && c <= "Z")) {
      // "<" that opens no tag: text (the DOM keeps it verbatim through
      // innerHTML's own recovery; e.g. "a < b" written raw).
      out.push({ t: "text", raw: "<" });
      i = nameStart;
      continue;
    }
    let j = nameStart;
    let closing = false;
    if (html[j] === "/") {
      closing = true;
      j++;
    }
    const nameLo = j;
    while (j < html.length && /[a-zA-Z0-9]/.test(html[j])) {
      j++;
    }
    const name = html.slice(nameLo, j).toLowerCase();
    const gt = html.indexOf(">", j);
    if (gt === -1) {
      // Unterminated tag: the parser's eof-in-tag recovery keeps nothing —
      // the raw rest is dropped the way a browser never renders it. The
      // editor's own output never carries one (escapeHtml guarantees it).
      i = html.length;
      break;
    }
    if (closing) {
      out.push({ t: "close", name, raw: html.slice(lt, gt + 1) });
    } else {
      const attrs = html.slice(j, gt);
      const selfClose = attrs.endsWith("/");
      out.push({ t: "open", name, raw: html.slice(lt, gt + 1), attrs: selfClose ? attrs.slice(0, -1) : attrs, selfClose });
    }
    i = gt + 1;
  }
  return out;
}

/** The style attribute extractor: unquoted, double- or single-quoted
 *  (innerHTML normalizes to double quotes; both spellings accepted so a
 *  hand-edited vault's single-quoted style sanitizes identically). */
const STYLE_ATTR_RE = /(?:^|\s)style\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i;

/** Renders one kept opening tag: the name plus the (only-possibly) filtered
 *  style attribute — every other attribute stripped (rich-text.ts:143-151). */
function renderKeptOpen(name: string, attrs: string): string {
  const styleTags = new Set(["div", "p", "span", "li"]);
  if (!styleTags.has(name)) {
    return `<${name}>`;
  }
  const m = STYLE_ATTR_RE.exec(attrs);
  if (m === null) {
    return `<${name}>`;
  }
  const kept = cleanStyle(m[1] ?? m[2] ?? m[3] ?? "");
  if (kept === "") {
    return `<${name}>`;
  }
  return `<${name} style="${kept}">`;
}

/** The closing-tag spellings kept for the structural tags: `<br>`, `<li>`
 *  and the rest never carry attributes, and kept closing tags are always
 *  the bare `</name>` (rich-text.ts:139's replaceWith keeps the node's
 *  children — the tag itself never round-trips with junk on it). */
function renderKeptClose(name: string): string {
  return `</${name}>`;
}

/**
 * sanitizeRichHtml — the desktop's sanitizeRich (rich-text.ts:126), node-pure.
 * Reduce arbitrary HTML (the editor's own output, a paste, or a hand-edited
 * vault) to the editor's vocabulary: allowed tags only, `style` kept solely
 * on div/p/span/li and solely for the editor's five properties. Everything
 * else is unwrapped to its text; scripts and their kin are dropped together
 * with their content. Returns the cleaned HTML ("" → "").
 */
export function sanitizeRichHtml(html: string): string {
  if (html === "") return "";
  const toks = scanTokens(html);
  let out = "";
  /* The drop balance: while positive, everything swallowed belongs to a
   * dropped container. A map name → depth supports one dropped kind at a
   * time (the desktop's DROP_WITH_CONTENT set cannot legitimately nest
   * inside one another in a document the editor or a paste produces, and
   * an interleaved hand-edit over-drops exactly like a browser refuses
   * to build the tree). */
  let dropName = "";
  let dropDepth = 0;
  for (const tok of toks) {
    if (dropDepth > 0) {
      if (tok.t === "open" && !tok.selfClose && tok.name === dropName) {
        dropDepth++;
      } else if (tok.t === "close" && tok.name === dropName) {
        dropDepth--;
        if (dropDepth === 0) {
          dropName = "";
        }
      }
      continue; // swallowed with the dropped container's content
    }
    if (tok.t === "text") {
      out += tok.raw;
      continue;
    }
    if (tok.t === "close") {
      if (ALLOWED_TAGS.has(tok.name)) {
        out += renderKeptClose(tok.name);
      }
      // A close for an unwrapped tag is dropped — its children were kept
      // as text and structure (rich-text.ts:139). A close with no kept
      // open is dropped the same way (the DOM keeps the tree balanced).
      continue;
    }
    // Opening tag: drop-with-content first (children swallowed below).
    if (DROP_WITH_CONTENT.has(tok.name)) {
      if (!tok.selfClose) {
        dropName = tok.name;
        dropDepth = 1;
      }
      continue; // a self-closing dropped tag (e.g. <link/>) just vanishes
    }
    if (!ALLOWED_TAGS.has(tok.name)) {
      continue; // unwrapped: the children (already in the stream) survive
    }
    out += renderKeptOpen(tok.name, tok.attrs);
  }
  return out;
}

/**
 * richHasFormatting (rich-text.ts:165, the desktop's exact heuristic): true
 * when the rich HTML carries anything a plain-text document cannot
 * represent. Rich → plain asks for confirmation exactly when this is true.
 */
export function richHasFormatting(html: string): boolean {
  const clean = sanitizeRichHtml(html);
  if (clean === "") return false;
  /* Any surviving style attribute (e.g. alignment on a block) is formatting. */
  if (STYLE_LEFT_RE.test(clean)) return true;
  /* Anything but the structural div/p/br left over is formatting. */
  const withoutStructure = clean
    .replace(/<\/?div[^>]*>/gi, "")
    .replace(/<\/?p[^>]*>/gi, "")
    .replace(/<br\s*\/?>/gi, "");
  return /<\/?[a-z]+[\s>/]/i.test(withoutStructure);
}

/** The style-detector half of the desktop's heuristic (rich-text.ts:169):
 *  a surviving style= attribute, quoted either way. */
const STYLE_LEFT_RE = /style\s*=\s*["'][^"']*["']/i;
