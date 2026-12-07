/**
 * CLAVIS — Markdown / TXT import & export (SPEC §5.8B).
 *
 * Ported one-to-one from the desktop's internal/exchange/markdown.go (v1.16.0,
 * commit 194648b — the parity baseline of 01-ANALYSIS.md). Go line numbers
 * cite every non-obvious parity choice.
 *
 * Layouts are byte-exact:
 *
 * Item .md
 *   ---
 *   type: item
 *   name: GitHub token
 *   key: GITHUB_TOKEN
 *   category: Credentials
 *   tags: [github, ci]
 *   secret: true
 *   ---
 *   <the value, exactly as stored, multi-line allowed>
 *
 * Group .md
 *   ---
 *   type: group
 *   name: Sedanama credentials
 *   category: Credentials
 *   tags: [sedanama]
 *   ---
 *   GITHUB_TOKEN=<value>        (dotenv quoting rules apply)
 *
 * Empty header values emit "key:" with nothing after the colon.
 * The body is written verbatim after the closing fence line + its one
 * newline; no trailing newline is appended.
 */
import { DotenvEscape, FormatGroupBlock, LooksLikeDotenv, NeedsDotenvQuoting, ParseDotenvLine, ParseDotenvValue } from "./dotenv";
import type { Member } from "./dotenv";

/**
 * ErrNotClavisMarkdown is the sentinel for "not a Clavis markdown file".
 * (markdown.go:38 — the errors.New message, parity-pinned byte-for-byte.)
 */
export const ErrNotClavisMarkdown = "not a Clavis markdown file";

/**
 * Kind discriminates imported files. (markdown.go:41-44)
 */
export const KindItem = "item";
export const KindGroup = "group";

/**
 * Field is the markdown-exchange view of one custom field (desktop v1.17.0
 * §59): a name→value pair on an item. The store keeps its own CustomField
 * (the vault model); the two convert at the import/export call sites.
 * (markdown.go's exchange.Field.)
 */
export interface Field {
  name: string;
  value: string;
}

/**
 * Imported is the parse result of one .md/.txt file. (markdown.go:47)
 */
export interface Imported {
  kind: string;
  name: string;
  key: string; // items only
  value: string; // items only
  categoryName: string;
  tags: string[];
  isSecret: boolean;
  lines: Member[]; // groups only
  /**
   * Mode/Document (v1.5.0 §40): a group .md whose header carries
   * "mode: document" imports as a whole-document group and its body IS
   * the verbatim document (never parsed as KEY=value lines).
   */
  mode: string;
  document: string;
  /**
   * Fields are the item's custom fields parsed from `field.<name>:
   * <value>` header lines (desktop v1.17.0 §59, items only) — in file
   * order, name case preserved. Empty on old exports (tolerated).
   */
  fields: Field[];
}

/**
 * MdItem is the subset of store.Item needed for Markdown export.
 * (markdown.go:64)
 */
export interface MdItem {
  name: string;
  key: string;
  value: string;
  note: string;
  categoryId: string | null; // Go *string
  tags: string[];
  isSecret: boolean;
  /**
   * Fields ride the header as one `field.<name>: <value>` line each
   * (desktop v1.17.0 §59), after `secret:`, in order.
   */
  fields: Field[];
}

/**
 * MdGroup is the subset of store.Group needed for Markdown export.
 * (markdown.go:75)
 */
export interface MdGroup {
  name: string;
  categoryId: string | null; // Go *string
  tags: string[];
  /**
   * Mode/Document (v1.5.0 §40): when mode == ModeDocument the body is the
   * raw document itself and the header announces "mode: document" so the
   * import round-trips without trying to parse KEY=value lines.
   */
  mode: string;
  document: string;
}

/**
 * ModeDocument is the group-mode marker in Markdown headers (§40). The
 * store package re-exports the same value as GroupModeDocument.
 * (markdown.go:88)
 */
export const ModeDocument = "document";

// headerValue — markdown.go:90.
function headerValue(label: string, value: string): string {
  if (value === "") {
    return label + ":";
  }
  return label + ": " + value;
}

// tagsField — markdown.go:97.
function tagsField(tags: string[]): string {
  if (tags.length === 0) {
    return "[]";
  }
  return "[" + tags.join(", ") + "]";
}

/**
 * fieldHeaderValue renders one `field.<name>: <value>` header line (desktop
 * v1.17.0 §59). Values that contain a newline, double quote, backslash or
 * edge whitespace are written dotenv-quoted so they round-trip (the import
 * unquotes through the same rule). (markdown.go's fieldHeaderValue.)
 */
function fieldHeaderValue(f: Field): string {
  let v = f.value;
  if (NeedsDotenvQuoting(v)) {
    v = `"` + DotenvEscape(v) + `"`;
  }
  return "field." + f.name + ": " + v;
}

/**
 * ExportItemMarkdown renders an item as Clavis Markdown. (markdown.go:105)
 */
export function ExportItemMarkdown(item: MdItem, categoryName: string): string {
  const lines = [
    "---",
    "type: item",
    headerValue("name", item.name),
    headerValue("key", item.key),
    headerValue("category", categoryName),
    "tags: " + tagsField(item.tags),
    "secret: " + boolField(item.isSecret),
  ];
  // v1.17.0 §59: one header line per custom field, in order, after `secret:`.
  for (const f of item.fields) {
    lines.push(fieldHeaderValue(f));
  }
  lines.push("---");
  return lines.join("\n") + "\n" + item.value;
}

/**
 * ExportGroupMarkdown renders a group as Clavis Markdown. Document groups
 * (§40) carry "mode: document" in the header and store the pasted file
 * verbatim as the body — byte-exact, no KEY=value parsing in either
 * direction. (markdown.go:123)
 */
export function ExportGroupMarkdown(
  group: MdGroup,
  members: Member[],
  categoryName: string,
): string {
  const lines = [
    "---",
    "type: group",
    headerValue("name", group.name),
    headerValue("category", categoryName),
    "tags: " + tagsField(group.tags),
  ];
  if (group.mode === ModeDocument) {
    lines.push("mode: " + ModeDocument);
    return lines.join("\n") + "\n---\n" + group.document;
  }
  lines.push("---");
  return lines.join("\n") + "\n" + FormatGroupBlock(members);
}

// boolField — markdown.go:139.
function boolField(b: boolean): string {
  if (b) {
    return "true";
  }
  return "false";
}

/**
 * ExportItemText is the item .txt export: the value only. (markdown.go:147)
 */
export function ExportItemText(value: string): string {
  return value;
}

/**
 * ExportGroupText is the group .txt export: the KEY=value lines only — or,
 * for document groups (§40), the verbatim document itself. (markdown.go:151)
 */
export function ExportGroupText(members: Member[]): string {
  return FormatGroupBlock(members);
}

// baseName — markdown.go:153. The "/" and "." looked up are ASCII, so the
// JS code-unit indices slice the same substrings Go's byte indices do.
function baseName(fileName: string): string {
  let n = fileName.replaceAll("\\", "/");
  const slash = n.lastIndexOf("/");
  if (slash >= 0) {
    n = n.slice(slash + 1);
  }
  const dot = n.lastIndexOf(".");
  if (dot > 0) {
    n = n.slice(0, dot);
  }
  if (trimSpace(n) === "") {
    return "Imported";
  }
  return n;
}

/** The result of ParseMarkdown — Go's `(Imported, error)` pair. */
export type ParseMarkdownResult =
  | { ok: true; imported: Imported }
  | { ok: false; error: string };

/**
 * ParseMarkdown parses a Clavis .md file. Returns ErrNotClavisMarkdown when
 * the first line is not "---". BOM and CRLF are tolerated. (markdown.go:169)
 */
export function ParseMarkdown(
  fileName: string,
  content: string,
): ParseMarkdownResult {
  let text = content;
  text = trimPrefix(text, "\ufeff"); // BOM

  const firstNewline = text.indexOf("\n");
  let firstLine = text;
  if (firstNewline >= 0) {
    firstLine = text.slice(0, firstNewline);
  }
  firstLine = trimSuffix(firstLine, "\r");

  if (firstLine !== "---") {
    return { ok: false, error: ErrNotClavisMarkdown };
  }

  // Walk header lines until the closing "---". (markdown.go:184-221. Every
  // index below points at an ASCII "\n", so JS code-unit slicing selects the
  // same substrings Go's byte slicing does.)
  let pos = text.length;
  if (firstNewline >= 0) {
    pos = firstNewline + 1;
  }
  const header = new Map<string, string>();
  // v1.17.0 §59: `field.<name>: <value>` lines are collected IN ORDER with
  // the name's case preserved (the map lowercases keys, which would mangle
  // "City" → "city" and lose duplicate names). (Go's `var fields []Field`.)
  const fields: Field[] = [];
  let closed = false;
  while (pos <= text.length) {
    const nlAbs = text.indexOf("\n", pos);
    const rawLine = nlAbs === -1 ? text.slice(pos) : text.slice(pos, nlAbs);
    const line = trimSuffix(rawLine, "\r");
    if (line === "---") {
      closed = true;
      pos = nlAbs === -1 ? text.length : nlAbs + 1;
      break;
    }
    if (trimSpace(line) !== "") {
      const colon = line.indexOf(":");
      if (colon > 0) {
        // markdown.go:211 — Go strings.ToLower (simple mapping) on the key.
        // Native toLowerCase differs only on full-mapping expansions (İ →
        // i + combining dot) and final sigma; neither can make a key hit or
        // miss the all-ASCII lookups below ("type", "name", …), so native is
        // behaviorally identical for this use.
        const key = trimSpace(line.slice(0, colon).toLowerCase());
        const val = trimSpace(line.slice(colon + 1));
        header.set(key, val);
        // v1.17.0 §59: the field lines — the lowercase key carries the
        // prefix check, the raw left side preserves the name's case, and the
        // value round-trips through the dotenv unquoting rule.
        if (key.startsWith("field.") && key.length > "field.".length) {
          const name = trimSpace(line.slice(0, colon).slice("field.".length));
          fields.push({ name, value: ParseDotenvValue(val) });
        }
      }
    }
    if (nlAbs === -1) {
      pos = text.length;
      break;
    }
    pos = nlAbs + 1;
  }
  if (!closed) {
    return { ok: false, error: "missing closing fence" };
  }

  const typ = header.get("type") ?? "";
  if (typ !== KindItem && typ !== KindGroup) {
    return { ok: false, error: "unknown or missing type in header" };
  }

  // Go reads `name, hasName := header["name"]` and falls back when missing
  // OR blank — a missing entry reads as "" here, which takes the same path.
  let name = header.get("name") ?? "";
  if (trimSpace(name) === "") {
    name = baseName(fileName);
  }
  name = trimSpace(name);
  const categoryName = header.get("category") ?? "";
  const tags = parseTags(header.get("tags") ?? "");
  // markdown.go:238 — same toLowerCase note as the header keys: only the
  // exact ASCII word "false" can unmask, and no full-mapping expansion
  // produces it.
  const secretRaw = (header.get("secret") ?? "").toLowerCase();
  // Absent or unparseable "secret" defaults to TRUE (never under-mask).
  let isSecret = true;
  if (secretRaw !== "" && secretRaw === "false") {
    isSecret = false;
  }

  const body = text.slice(pos);

  if (typ === KindItem) {
    return {
      ok: true,
      imported: {
        kind: KindItem,
        name,
        key: header.get("key") ?? "",
        value: body,
        categoryName,
        tags,
        isSecret,
        lines: [],
        mode: "",
        document: "",
        fields, // v1.17.0 §59 (empty on old exports — tolerated)
      },
    };
  }

  // Whole-document groups (§40): the body is the pasted file, verbatim.
  // markdown.go:255 — same toLowerCase note; only the ASCII word "document"
  // is accepted.
  if ((header.get("mode") ?? "").toLowerCase() === ModeDocument) {
    return {
      ok: true,
      imported: {
        kind: KindGroup,
        name,
        key: "",
        value: "",
        categoryName,
        tags,
        isSecret,
        lines: [],
        mode: ModeDocument,
        document: body,
        fields: [],
      },
    };
  }

  const lines: Member[] = [];
  for (const line of splitLines(body)) {
    if (trimSpace(line) === "") {
      continue;
    }
    const parsed = ParseDotenvLine(line);
    if (parsed.ok) {
      lines.push({ key: parsed.key, value: parsed.value });
    }
  }
  return {
    ok: true,
    imported: {
      kind: KindGroup,
      name,
      key: "",
      value: "",
      categoryName,
      tags,
      isSecret,
      lines,
      mode: "",
      document: "",
      fields: [],
    },
  };
}

// parseTags — markdown.go:274.
function parseTags(raw: string): string[] {
  let s = trimSpace(raw);
  if (s.startsWith("[") && s.endsWith("]")) {
    s = s.slice(1, s.length - 1);
  }
  if (trimSpace(s) === "") {
    return [];
  }
  const out: string[] = [];
  for (const t of s.split(",")) {
    const trimmed = trimSpace(t);
    if (trimmed !== "") {
      out.push(trimmed);
    }
  }
  return out;
}

/**
 * ParseText parses a .txt import (§5.8B): all KEY=value lines → a group
 * named after the file; anything else → a single item with the whole text.
 * (markdown.go:294)
 */
export function ParseText(fileName: string, content: string): Imported {
  const name = baseName(fileName);
  if (LooksLikeDotenv(content)) {
    const lines: Member[] = [];
    for (const line of splitLines(content)) {
      if (trimSpace(line) === "") {
        continue;
      }
      const parsed = ParseDotenvLine(line);
      if (parsed.ok) {
        lines.push({ key: parsed.key, value: parsed.value });
      }
    }
    return {
      kind: KindGroup,
      name,
      key: "",
      value: "",
      categoryName: "",
      tags: [],
      isSecret: true,
      lines,
      mode: "",
      document: "",
      fields: [],
    };
  }
  return {
    kind: KindItem,
    name,
    key: "",
    value: content,
    categoryName: "",
    tags: [],
    isSecret: true,
    lines: [],
    mode: "",
    document: "",
    fields: [],
  };
}

/* ------------------------- Go strings-package shims ------------------------- */
// Private twins of the helpers in dotenv.ts (see the note there): Go shares
// these inside the package via its stdlib; exporting them from a TS module
// would widen the public API beyond the Go package's own exported surface.

// splitLines splits on \n, \r\n or lone \r. (dotenv.go:220 — the package
// helper markdown.go:263/298 relies on.)
function splitLines(text: string): string[] {
  return text.replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
}

// strings.TrimPrefix / strings.TrimSuffix — strip one occurrence.
function trimPrefix(s: string, prefix: string): string {
  return s.startsWith(prefix) ? s.slice(prefix.length) : s;
}

function trimSuffix(s: string, suffix: string): string {
  return s.endsWith(suffix) ? s.slice(0, s.length - suffix.length) : s;
}

// Go unicode.IsSpace (the White_Space set) — spelled out because JS `\s` and
// String#trim use a different set (see dotenv.ts for the class).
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
