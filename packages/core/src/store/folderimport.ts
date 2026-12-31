/**
 * CLAVIS — batch import of .md/.txt files into a folder
 * (docs/specs/markdown-import-and-preview.md §4, session M1 — the mobile
 * port of the desktop's internal/store/folderimport.go, v1.55.0).
 *
 * One picked file becomes one entry in the chosen folder: a plain .md or
 * any .txt becomes a document entry (a group with mode "document", named
 * after the file without its extension); a .md with a valid Clavis header
 * becomes that item or group, filed in the chosen folder (the header's
 * category is ignored here). Text is stored exactly as read — only a UTF-8
 * BOM is removed; CRLF, blank lines and trailing newlines are kept.
 *
 * Safety: one pre-import backup, then ONE save for the whole batch — all
 * or nothing (a failed save leaves the in-memory vault untouched). A
 * read-only vault cannot import. File contents are never logged.
 *
 * THE CONTRACT (this file's exported shape) is fixed by the lead before the
 * engine body is written; the sub-agents fill the classify/apply walk
 * against it, and the tests are written from it and the spec — not from the
 * engine's body (the desktop §213 pattern). The shape below is UNCHANGED
 * from the stub; everything after the two verbs is the engine body, ported
 * one-to-one from the desktop's internal/store/folderimport_apply.go (Go
 * line numbers cite every non-obvious parity choice).
 */

import { type Store, kindPreImport } from "./store";
import { type CustomField, type Group, GroupModeDocument, IsDocumentGroup, type Item, NowISO } from "./model";
import {
  BaseName,
  type Field,
  type Imported,
  KindGroup,
  KindItem,
  ModeDocument,
  ParseMarkdown,
  TextProblem,
} from "../exchange/markdown";

/* ── the limits (§4 rule 1) — the spec's own numbers, pinned by test ────── */

export const ImportFolderMaxFiles = 100;
/** 10 MB in total — UTF-8 BYTES, the same budget the desktop's Go len() counts. */
export const ImportFolderMaxBytes = 10 << 20;

/** One picked file: the name as picked and the decoded text. The engine
 *  never reads the filesystem. (FolderImportFile, folderimport.go:29.) */
export interface FolderImportFile {
  name: string;
  content: string;
}

/* ── row statuses of the review list (folderimport.go:34) ───────────────── */

export const FolderImportNew = "new";
export const FolderImportDuplicate = "duplicate";
export const FolderImportCantImport = "cantImport";

/* ── duplicate choices shown on a row (folderimport.go:41) ─────────────── */

export const FolderImportSkip = "skip";
export const FolderImportReplace = "replace";
export const FolderImportKeepBoth = "keepBoth";

/* ── what a file becomes (row and existing-entry kinds) ─────────────────── */

export const FolderImportKindDocument = "document";
export const FolderImportKindItem = "item";
export const FolderImportKindGroup = "group";

/* ── "Can't import" reasons — stable codes; the UI words them ───────────── */

export const FolderImportReasonEmpty = "empty"; // nothing after the BOM
export const FolderImportReasonNotText = "notText"; // contains NUL or U+FFFD
export const FolderImportReasonTooManyFiles = "tooManyFiles"; // past the 100-file cap
export const FolderImportReasonOverSizeLimit = "overSizeLimit"; // would push the batch past 10 MB
export const FolderImportReasonUnsupported = "unsupported"; // not a .md or .txt file
export const FolderImportReasonBrokenHeader = "brokenHeader"; // a Clavis header that does not parse

/* ── duplicate reasons — which row of the spec's table the pair is ──────── */

export const FolderImportDupIdentical = "identical"; // two documents, same text
export const FolderImportDupDifferent = "differentText"; // two documents, different text
/** Replace is not possible for this pair — the existing entry is not a
 *  document, or the incoming file is not one. */
export const FolderImportDupNotDocument = "existingNotDocument";

/** One line of the review list. (FolderImportRow, folderimport.go:76.) */
export interface FolderImportRow {
  index: number;
  /** The file name as picked. */
  name: string;
  /** Bytes as received — UTF-8 bytes, not UTF-16 code units. */
  size: number;
  /** new | duplicate | cantImport */
  status: string;
  /** cantImport / duplicate reason; "" otherwise. */
  reason: string;
  /** document | item | group ("" when can't import). */
  kind: string;
  /** The name the new entry would get. */
  entryName: string;
  /** document | item | group; "" when the row is new or can't import. */
  existingKind: string;
  existingName: string;
  /** The twin is an earlier picked file, not a live entry. */
  twinIsPicked: boolean;
  /** Offered on a duplicate row; else empty. */
  choices: string[];
  /** The default choice on a duplicate row; else "". */
  default: string;
}

/** The review list: one row per picked file, in picked order, plus the counts. */
export interface FolderImportPreview {
  rows: FolderImportRow[];
  new: number;
  duplicates: number;
  cantImport: number;
}

/** One per-row choice override (its index). */
export interface FolderImportChoice {
  index: number;
  choice: string;
}

/** The review sheet's answer: one choice for every duplicate (applyToAll),
 *  or per-row choices; a row without a choice takes its default. */
export interface FolderImportResolution {
  applyToAll: boolean;
  choice: string;
  perFile: FolderImportChoice[];
}

/** Counts what the apply did. */
export interface FolderImportSummary {
  added: number;
  replaced: number;
  skipped: number;
  cantImport: number;
}

/** The Go `(Preview, error)` pair of both verbs. */
export type FolderImportPreviewResult =
  | { readonly ok: true; readonly preview: FolderImportPreview }
  | { readonly ok: false; readonly error: string };
export type FolderImportApplyResult =
  | { readonly ok: true; readonly summary: FolderImportSummary }
  | { readonly ok: false; readonly error: string };

/** "folder not found" (no names, no file text). */
export const errFolderNotFound = "folder not found";

/**
 * ImportFolderPreview builds the review list for the files against the
 * folder as it is now. It changes nothing and works on a read-only vault.
 * An unknown folder is an error. (ImportFolderPreview, folderimport.go:129.)
 */
export function ImportFolderPreview(
  s: Store,
  folderID: string,
  files: FolderImportFile[],
): FolderImportPreviewResult {
  // Go's s.mu.Lock/defer s.mu.Unlock is a no-op in JS's single thread
  // (store.ts's module header).
  if (s.findCategoryLocked(folderID) === undefined) {
    return { ok: false, error: errFolderNotFound };
  }
  const classes = classifyFolderImportLocked(s, folderID, files);
  const preview: FolderImportPreview = { rows: new Array(classes.length), new: 0, duplicates: 0, cantImport: 0 };
  for (let i = 0; i < classes.length; i++) {
    const c = classes[i]!;
    preview.rows[i] = c.row;
    switch (c.row.status) {
      case FolderImportNew:
        preview.new++;
        break;
      case FolderImportDuplicate:
        preview.duplicates++;
        break;
      case FolderImportCantImport:
        preview.cantImport++;
        break;
    }
  }
  return { ok: true, preview };
}

/**
 * ImportFolderApply imports the files into the folder per the resolution:
 * one pre-import backup, one save, all or nothing. A batch that changes
 * nothing (every row skipped or can't-import) takes no backup and no save.
 * An unknown folder, or a read-only vault, is an error and changes nothing.
 * (ImportFolderApply, folderimport.go:156.)
 */
export function ImportFolderApply(
  s: Store,
  folderID: string,
  files: FolderImportFile[],
  res: FolderImportResolution,
): FolderImportApplyResult {
  // Both refusals come before any backup or write: a vault that cannot be
  // written answers first, then the folder. (folderimport.go:159-166.)
  const werr = s.assertWritable();
  if (werr !== null) {
    return { ok: false, error: werr };
  }
  if (s.findCategoryLocked(folderID) === undefined) {
    return { ok: false, error: errFolderNotFound };
  }
  const classes = classifyFolderImportLocked(s, folderID, files);

  // Pass 1 decides every row without touching anything, so a batch that
  // changes nothing (all skipped or can't-import) takes neither a backup
  // nor a save; it also counts the rows pass 2 never reaches. A duplicate
  // row's twin is either live already or an earlier picked file — which
  // pass 2 always creates (it was new) — so the verb is known here without
  // looking at the data. Pass 2 asks the same question again, file by
  // file, against the data as this batch changes it. (folderimport.go:169-191.)
  const summary: FolderImportSummary = { added: 0, replaced: 0, skipped: 0, cantImport: 0 };
  let changes = false;
  for (let i = 0; i < classes.length; i++) {
    const c = classes[i]!;
    switch (c.row.status) {
      case FolderImportCantImport:
        summary.cantImport++;
        break;
      case FolderImportDuplicate:
        if (folderImportVerb(c.row, c.row.existingKind, res) === FolderImportSkip) {
          summary.skipped++;
          continue;
        }
        changes = true;
        break;
      default:
        changes = true;
        break;
    }
  }
  if (!changes) {
    return { ok: true, summary };
  }
  // ONE pre-import backup for the whole batch (never saveLocked, which
  // writes as well), then everything in memory, then ONE save.
  // (folderimport.go:195-199.)
  const berr = s.backupLocked(kindPreImport);
  if (berr !== null) {
    return { ok: false, error: berr };
  }
  const nItems = s.data.items.length;
  const nGroups = s.data.groups.length;
  const replaced: FolderImportReplaced[] = [];
  const now = NowISO(s.now());
  for (let i = 0; i < classes.length; i++) {
    const c = classes[i]!;
    if (c.row.status === FolderImportCantImport) {
      continue;
    }
    const imp = c.imp!; // the row imported, so imp is the real parse result
    const [verb0, group] = folderImportVerbLocked(s, folderID, c, res);
    let verb = verb0;
    if (verb === FolderImportSkip) {
      continue; // counted in pass 1
    }
    if (verb === FolderImportReplace) {
      // Unreachable through the review rows (replace is offered only
      // against a document) — but this is the one place stored text is
      // overwritten, so it checks for itself. (folderimport.go:212-224.)
      if (group !== undefined && IsDocumentGroup(group) && c.row.kind === FolderImportKindDocument) {
        replaced.push({ id: group.id, document: group.document ?? "", updatedAt: group.updatedAt });
        // The omitempty discipline (import.ts's document branch — byte-compat
        // D3): Go always writes the field, the mobile model's optional key
        // stays absent when the text is empty.
        group.document = imp.document === "" ? undefined : imp.document;
        group.updatedAt = now;
        summary.replaced++;
        continue;
      }
      verb = FolderImportKeepBoth;
    }
    let name = c.row.entryName;
    if (verb === FolderImportKeepBoth) {
      name = freeFolderNameLocked(s, folderID, name);
    }
    createFolderImportLocked(s, folderID, name, imp, now);
    summary.added++;
  }
  const werr2 = s.writeAtomicLocked();
  if (werr2 !== null) {
    // All or nothing in memory too: drop what was appended, put back every
    // replaced document, and forget the write's version bump.
    // (folderimport.go:232-243.)
    s.data.items.length = nItems;
    s.data.groups.length = nGroups;
    for (const r of replaced) {
      const g = s.findGroup(r.id);
      if (g !== undefined) {
        // The omitempty discipline again: "" restores the ABSENT key (D3).
        g.document = r.document === "" ? undefined : r.document;
        g.updatedAt = r.updatedAt;
      }
    }
    s.version--; // writeAtomicLocked bumps it first; the desktop forgets the bump
    return { ok: false, error: werr2 };
  }
  return { ok: true, summary };
}

/* ════════════ The engine body (the desktop's folderimport_apply.go) ════════════ */

/**
 * folderImportClass is one picked file after classification: its review row
 * plus what it becomes. For an importable file imp is the parsed result — a
 * Clavis item or items-group as ParseMarkdown returned it, or a document
 * (any .md, any .txt) as a group in document mode whose text is imp.document.
 * Absent on a can't-import row (Go's zero exchange.Imported, never read
 * there). (folderimport_apply.go:26.)
 */
interface FolderImportClass {
  row: FolderImportRow;
  imp?: Imported;
}

/**
 * classifyFolderImportLocked runs §4's rule walk over every picked file, in
 * picked order, and answers one class per file. It reads the vault as it is
 * now and changes nothing. (folderimport_apply.go:34.)
 */
function classifyFolderImportLocked(
  s: Store,
  folderID: string,
  files: FolderImportFile[],
): FolderImportClass[] {
  const out: FolderImportClass[] = new Array(files.length);
  // The size budget (rule 1): only files that reach that step count. Go's
  // `total := 0` handed to parseFolderImportFile as &total — the box is the
  // pointer's twin.
  const total = { n: 0 };
  // Earlier picked importable rows by folded entry name — the second way a
  // file can be a duplicate.
  const picked = new Map<string, number>();
  for (let i = 0; i < files.length; i++) {
    const f = files[i]!;
    const row: FolderImportRow = {
      index: i,
      name: f.name,
      // folderimport_apply.go:41 — Go len() counts UTF-8 BYTES; JS .length
      // counts UTF-16 units, so the row's size is the encoder's byte count
      // (the lead's parity decision 1; store.ts:3411's textEncoder precedent).
      size: byteLength(f.content),
      status: "",
      reason: "",
      kind: "",
      entryName: "",
      existingKind: "",
      existingName: "",
      twinIsPicked: false,
      choices: [], // Go: Choices: []string{} — filled on a duplicate row
      default: "",
    };
    let imp: Imported | undefined;
    let reason = "";
    if (i >= ImportFolderMaxFiles) {
      reason = FolderImportReasonTooManyFiles;
    } else {
      [imp, reason] = parseFolderImportFile(f.name, f.content, total);
    }
    if (reason !== "") {
      row.status = FolderImportCantImport;
      row.reason = reason;
      out[i] = { row };
      continue;
    }
    // reason "" means the file parsed — imp is the real result (Go's
    // (Imported, reason) contract).
    const parsed: Imported = imp!;
    row.kind = folderImportKindOf(parsed);
    row.entryName = parsed.name;
    const folded = foldName(row.entryName);

    let twinKind = "";
    let twinName = "";
    let twinText = "";
    let twinIsPicked = false;
    const [item, group] = folderEntryLocked(s, folderID, row.entryName);
    if (item !== undefined) {
      twinKind = FolderImportKindItem;
      twinName = item.name;
    } else if (group !== undefined) {
      twinKind = folderImportGroupKind(group);
      twinName = group.name;
      twinText = group.document ?? ""; // Go's Document is a plain string
    } else {
      const j = picked.get(folded);
      if (j !== undefined) {
        twinKind = out[j]!.row.kind;
        twinName = out[j]!.row.entryName;
        twinText = out[j]!.imp!.document;
        twinIsPicked = true;
      }
    }
    if (twinKind === "") {
      row.status = FolderImportNew;
    } else {
      row.status = FolderImportDuplicate;
      row.existingKind = twinKind;
      row.existingName = twinName;
      row.twinIsPicked = twinIsPicked;
      const [dupReason, dupChoices, dupDefault] = folderImportDuplicate(
        row.kind === FolderImportKindDocument,
        parsed.document,
        twinKind,
        twinText,
      );
      row.reason = dupReason;
      row.choices = dupChoices;
      row.default = dupDefault;
    }
    if (!picked.has(folded)) {
      picked.set(folded, i);
    }
    out[i] = { row, imp: parsed };
  }
  return out;
}

/**
 * parseFolderImportFile is rule walk (b)–(e) for one file under the file cap:
 * what the file becomes, or the reason it can't import. total is the batch's
 * running size, which only a file that passes every earlier step adds itself
 * to. (folderimport_apply.go:87.)
 */
function parseFolderImportFile(
  name: string,
  content: string,
  total: { n: number }, // Go: *int
): [imp: Imported | undefined, reason: string] {
  const extLower = ext(name).toLowerCase();
  if (extLower !== ".md" && extLower !== ".txt") {
    return [undefined, FolderImportReasonUnsupported];
  }
  const problem = TextProblem(content);
  if (problem !== "") {
    return [undefined, problem]; // "empty" or "notText"
  }
  let imp: Imported;
  if (extLower === ".txt") {
    // Rule 6: a .txt is always a document — never KEY=value lines.
    // (folderimport_apply.go:98-101 — Go names Kind/Name/Tags/IsSecret/
    // Mode/Document; the rest are the TS interface's spelled-out zero values.)
    imp = {
      kind: KindGroup,
      name: trimSpace(BaseName(name)),
      key: "",
      value: "",
      categoryName: "",
      tags: [],
      isSecret: false,
      lines: [],
      mode: ModeDocument,
      document: trimPrefix(content, "\ufeff"),
      fields: [],
    };
  } else {
    const parsed = ParseMarkdown(name, content);
    if (!parsed.ok) {
      // A Clavis header that does not parse is reported, never turned into
      // a document (rule 7).
      return [undefined, FolderImportReasonBrokenHeader];
    }
    imp = parsed.imported;
  }
  // folderimport_apply.go:111-114 — Go len() counts UTF-8 BYTES; JS .length
  // counts UTF-16 units, so the budget uses the encoder's byte count (the
  // lead's parity decision 1; store.ts:3411's textEncoder precedent). A lone
  // surrogate encodes to 3 bytes (EF BF BD) in both Go's writer and
  // TextEncoder — the same answer on both sides.
  const size = byteLength(content);
  // Exactly 10 MB is allowed (">", not ">="): the file that would cross it
  // is overSizeLimit while smaller files after it still import (§4 rule 1,
  // the desktop §213 note).
  if (total.n + size > ImportFolderMaxBytes) {
    return [undefined, FolderImportReasonOverSizeLimit];
  }
  total.n += size;
  return [imp, ""];
}

/**
 * folderImportKindOf maps a parse result to the contract's row kinds.
 * (folderimport_apply.go:119.)
 */
function folderImportKindOf(imp: Imported): string {
  if (imp.mode === ModeDocument) {
    return FolderImportKindDocument;
  }
  if (imp.kind === KindItem) {
    return FolderImportKindItem;
  }
  return FolderImportKindGroup;
}

/**
 * folderImportGroupKind is the contract's kind of a live group: a document
 * only in document mode, an items group otherwise. (folderimport_apply.go:131.)
 */
function folderImportGroupKind(g: Group): string {
  if (IsDocumentGroup(g)) {
    return FolderImportKindDocument;
  }
  return FolderImportKindGroup;
}

/**
 * folderImportDuplicate is the spec's duplicate table: the reason, the
 * choices the row offers and the default one. Only two documents compare
 * their text; every other pairing is "the existing entry is not a document".
 * (folderimport_apply.go:142.)
 */
function folderImportDuplicate(
  incomingIsDoc: boolean,
  incomingText: string,
  existingKind: string,
  existingText: string,
): [reason: string, choices: string[], def: string] {
  if (incomingIsDoc && existingKind === FolderImportKindDocument) {
    if (incomingText === existingText) {
      return [FolderImportDupIdentical, [FolderImportSkip, FolderImportKeepBoth], FolderImportSkip];
    }
    return [FolderImportDupDifferent, [FolderImportSkip, FolderImportReplace, FolderImportKeepBoth], FolderImportKeepBoth];
  }
  return [FolderImportDupNotDocument, [FolderImportSkip, FolderImportKeepBoth], FolderImportKeepBoth];
}

/**
 * foldName is the case-insensitive form every name comparison in the folder
 * import goes through, so the live lookup and the picked-rows map agree.
 * (folderimport_apply.go:154.)
 *
 * Go strings.ToLower → JS toLowerCase: the established mobile shim
 * (markdown.ts's header note — simple mapping, behaviorally identical for
 * these lookups). Name folding also feeds Persian names: the desktop's
 * ToLower and JS toLowerCase agree there too — Persian letters are
 * case-closed, both leave them untouched.
 */
function foldName(name: string): string {
  return name.toLowerCase();
}

/**
 * folderEntryLocked finds the live entry filed in folderID whose name equals
 * name ignoring case: an item first, then a group. At most one of the two is
 * defined. The references are into s.data — use them before the next append.
 * (folderimport_apply.go:159.)
 */
function folderEntryLocked(s: Store, folderID: string, name: string): [item: Item | undefined, group: Group | undefined] {
  const folded = foldName(name);
  for (const it of s.data.items) {
    if (it.deletedAt === null && it.categoryId !== null && it.categoryId === folderID && foldName(it.name) === folded) {
      return [it, undefined];
    }
  }
  for (const g of s.data.groups) {
    if (g.deletedAt === null && g.categoryId !== null && g.categoryId === folderID && foldName(g.name) === folded) {
      return [undefined, g];
    }
  }
  return [undefined, undefined];
}

/**
 * freeFolderNameLocked returns the first of base, "base (2)", "base (3)"…
 * that no live entry in the folder wears, either kind, either case — the
 * spec's keep-both naming. (folderimport_apply.go:179.)
 */
function freeFolderNameLocked(s: Store, folderID: string, base: string): string {
  let name = base;
  for (let n = 2; ; n++) {
    const [item, group] = folderEntryLocked(s, folderID, name);
    if (item === undefined && group === undefined) {
      return name;
    }
    name = base + " (" + String(n) + ")"; // Go itoa (folderimport_apply.go:185)
  }
}

/** folderImportCreate is the apply's verb for a row whose name nothing in the
 *  folder wears yet. (folderimport_apply.go:191.) */
const folderImportCreate = "create";

/**
 * folderImportVerbLocked says what the apply does with one importable row:
 * create when no live entry in the folder wears its name, else the resolved
 * choice (skip | replace | keepBoth). The twin group rides along for the
 * caller's immediate use (replace writes through it).
 * (folderimport_apply.go:197.)
 */
function folderImportVerbLocked(
  s: Store,
  folderID: string,
  c: FolderImportClass,
  res: FolderImportResolution,
): [verb: string, group: Group | undefined] {
  const [item, group] = folderEntryLocked(s, folderID, c.row.entryName);
  if (item === undefined && group === undefined) {
    return [folderImportCreate, undefined];
  }
  let existingKind = FolderImportKindItem;
  if (group !== undefined) {
    existingKind = folderImportGroupKind(group);
  }
  return [folderImportVerb(c.row, existingKind, res), group];
}

/**
 * folderImportVerb resolves the choice for a row that meets a live entry:
 * the per-file choice for its index when there is one, else the apply-to-all
 * choice, else the row's default. A choice the row does not offer —
 * "replace" against an item, say — is the row's default again. A row that
 * offers nothing (the review called it new) yet meets an entry anyway — one
 * this very batch just created under a keep-both name — keeps both: the
 * owner was told the file imports. (folderimport_apply.go:216.)
 */
function folderImportVerb(row: FolderImportRow, _existingKind: string, res: FolderImportResolution): string {
  // Go's signature carries existingKind but never reads it (the callers
  // resolve it); the `_` prefix + void keep TS's noUnusedParameters and
  // eslint's no-unused-vars quiet (model.ts's StarterVault precedent).
  void _existingKind;
  let choice = row.default;
  if (res.applyToAll && res.choice !== "") {
    choice = res.choice;
  }
  for (const pf of res.perFile) {
    if (pf.index === row.index) {
      choice = pf.choice;
      break;
    }
  }
  if (!containsStr(row.choices, choice)) {
    choice = row.default;
  }
  if (choice === "") {
    choice = FolderImportKeepBoth;
  }
  return choice;
}

/**
 * createFolderImportLocked files what one importable file became in the
 * folder under name. The header's category is ignored: everything lands in
 * the chosen folder, each entry pointing at its own copy of the id (Go's
 * categoryID() closure makes a fresh pointer per entry; a TS string IS its
 * own copy). (folderimport_apply.go:239.)
 */
function createFolderImportLocked(s: Store, folderID: string, name: string, imp: Imported, now: string): void {
  if (imp.mode === ModeDocument) {
    // A document: the text as read. A plain .md or a .txt is never secret
    // and untagged; a Clavis "mode: document" header keeps the tags and
    // secret flag it parsed, like ImportFilesApply. The omitempty discipline
    // is import.ts's document branch's (byte-compat D3): Go always writes
    // document/isSecret, the mobile model's optional keys stay absent when
    // empty/false.
    s.data.groups.push({
      id: s.newID(),
      name,
      categoryId: folderID,
      tags: imp.tags,
      itemIds: [],
      mode: GroupModeDocument,
      document: imp.document === "" ? undefined : imp.document, // omitempty
      isSecret: imp.isSecret || undefined, // omitempty
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    return;
  }
  if (imp.kind === KindItem) {
    // Name is the parameter, not imp.name: a keep-both row hands in its
    // "Name (2)" here, and an item must wear it like a group does.
    // (folderimport_apply.go:254-261.)
    s.data.items.push({
      id: s.newID(),
      name,
      key: imp.key,
      value: imp.value,
      note: "",
      categoryId: folderID,
      tags: imp.tags,
      isSecret: imp.isSecret,
      fields: customFieldsOf(imp.fields), // v1.17.0 §59
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    return;
  }
  // A Clavis items-group: the group and its member items, exactly
  // ImportFilesApply's create branch (Name = Key = the line's key).
  // (folderimport_apply.go:262-279.)
  const group: Group = {
    id: s.newID(),
    name,
    categoryId: folderID,
    tags: imp.tags,
    itemIds: [],
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  for (const line of imp.lines) {
    const id = s.newID();
    s.data.items.push({
      id,
      name: line.key,
      key: line.key,
      value: line.value,
      note: "",
      categoryId: folderID,
      tags: imp.tags,
      isSecret: imp.isSecret,
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    group.itemIds.push(id);
  }
  s.data.groups.push(group);
}

/**
 * folderImportReplaced is one document as it was before the import — the
 * undo record a failed save puts back. (folderimport_apply.go:284.) The
 * document holds "" for Go's zero string; the undo writes it back as the
 * ABSENT key (the omitempty discipline, D3).
 */
interface FolderImportReplaced {
  id: string;
  document: string;
  updatedAt: string;
}

/* ────────────── Go package helpers (private twins) ────────────── */
// Go shares these across the store package's files via its stdlib; the
// mobile's private-twin pattern (markdown.ts's shims, import.ts's
// containsStr) keeps a copy here rather than widening any module's exports.

// store.ts:3411's precedent — the encoder every size in this engine counts
// UTF-8 BYTES with (the lead's parity decision 1).
const textEncoder = new TextEncoder();

function byteLength(text: string): number {
  return textEncoder.encode(text).length;
}

// path/filepath's Ext (the folderimport_apply.go:88 call): the suffix from
// the final dot of the final path element — the first dot found scanning
// back to the nearest separator. Go's os.IsPathSeparator is per-platform
// ('/' on Linux, '/' and '\\' on Windows); the desktop runs on Windows, so
// BOTH separators count here.
function ext(path: string): string {
  let i = path.length - 1;
  for (; i >= 0 && path.charAt(i) !== "/" && path.charAt(i) !== "\\"; i--) {
    if (path.charAt(i) === ".") {
      return path.slice(i);
    }
  }
  return "";
}

// containsStr (store.go:1270).
function containsStr(a: string[], x: string): boolean {
  for (const v of a) {
    if (v === x) {
      return true;
    }
  }
  return false;
}

// customFieldsOf (import.go:45) — Go shares it across the package's files;
// the mobile's private-twin pattern (containsStr's) keeps a copy here.
function customFieldsOf(imp: Field[]): CustomField[] | undefined {
  if (imp.length === 0) {
    return undefined;
  }
  return imp.map((f) => ({ name: f.name, value: f.value }));
}

// strings.TrimPrefix / strings.TrimSuffix — strip one occurrence.
function trimPrefix(s: string, prefix: string): string {
  return s.startsWith(prefix) ? s.slice(prefix.length) : s;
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
